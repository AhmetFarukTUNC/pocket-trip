import type { Expense, Stop, Trip } from "./tripStorage";
import { supabase } from "./supabaseClient";

type ParsedTrip = {
  trip: Trip;
  hasLegacyBudgetFields: boolean;
};

type CloudBudget = {
  trip_id: number;
  budget: number;
  currency: string;
  expenses: Expense[];
};

const SUPABASE_REQUEST_TIMEOUT_MS = 15_000;

async function withSupabaseTimeout<T>(request: PromiseLike<T>): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timeout = setTimeout(() => {
      reject(new Error("Supabase isteği zaman aşımına uğradı. İnternet bağlantını kontrol edip yeniden dene."));
    }, SUPABASE_REQUEST_TIMEOUT_MS);
  });

  try {
    return await Promise.race([Promise.resolve(request), timeoutPromise]);
  } finally {
    if (timeout !== null) clearTimeout(timeout);
  }
}

function isStop(value: unknown): value is Stop {
  if (typeof value !== "object" || value === null) return false;
  const stop = value as Record<string, unknown>;
  return typeof stop.id === "string"
    && typeof stop.date === "string"
    && typeof stop.time === "string"
    && typeof stop.title === "string"
    && typeof stop.detail === "string"
    && typeof stop.category === "string"
    && (stop.latitude === undefined || typeof stop.latitude === "number")
    && (stop.longitude === undefined || typeof stop.longitude === "number");
}

function isExpense(value: unknown): value is Expense {
  if (typeof value !== "object" || value === null) return false;
  const expense = value as Record<string, unknown>;
  return typeof expense.id === "string"
    && typeof expense.amount === "number"
    && Number.isFinite(expense.amount)
    && expense.amount > 0
    && typeof expense.description === "string"
    && typeof expense.category === "string"
    && typeof expense.date === "string";
}

function parseTrips(value: unknown): ParsedTrip[] {
  if (!Array.isArray(value)) {
    throw new Error("Buluttaki gezi verisi beklenen biçimde değil.");
  }

  return value.map((item: unknown) => {
    if (typeof item !== "object" || item === null) {
      throw new Error("Buluttaki bir gezi kaydı okunamadı.");
    }

    const trip = item as Record<string, unknown>;
    const stops = trip.stops;
    const budget = trip.budget ?? 0;
    const currency = trip.currency ?? "TRY";
    const expenses = trip.expenses ?? [];
    if (
      typeof trip.id !== "number"
      || !Number.isSafeInteger(trip.id)
      || typeof trip.city !== "string"
      || typeof trip.country !== "string"
      || typeof trip.startDate !== "string"
      || typeof trip.endDate !== "string"
      || typeof trip.emoji !== "string"
      || typeof trip.color !== "string"
      || !Array.isArray(stops)
      || !stops.every(isStop)
      || typeof budget !== "number"
      || !Number.isFinite(budget)
      || budget < 0
      || typeof currency !== "string"
      || !/^[A-Z]{3}$/.test(currency)
      || !Array.isArray(expenses)
      || !expenses.every(isExpense)
    ) {
      throw new Error("Buluttaki bir gezi kaydı eksik veya hatalı.");
    }

    return {
      trip: {
        id: trip.id,
        city: trip.city,
        country: trip.country,
        startDate: trip.startDate,
        endDate: trip.endDate,
        emoji: trip.emoji,
        color: trip.color,
        stops,
        budget,
        currency,
        expenses,
      },
      hasLegacyBudgetFields: "budget" in trip || "currency" in trip || "expenses" in trip,
    };
  });
}

function parseCloudBudgets(value: unknown): CloudBudget[] {
  if (!Array.isArray(value)) {
    throw new Error("Buluttaki gezi bütçeleri beklenen biçimde değil.");
  }

  return value.map((item: unknown) => {
    if (typeof item !== "object" || item === null) {
      throw new Error("Buluttaki bir gezi bütçesi okunamadı.");
    }

    const budget = item as Record<string, unknown>;
    if (
      typeof budget.trip_id !== "number"
      || !Number.isSafeInteger(budget.trip_id)
      || typeof budget.budget !== "number"
      || !Number.isFinite(budget.budget)
      || budget.budget < 0
      || typeof budget.currency !== "string"
      || !/^[A-Z]{3}$/.test(budget.currency)
      || !Array.isArray(budget.expenses)
      || !budget.expenses.every(isExpense)
    ) {
      throw new Error("Buluttaki bir gezi bütçesi eksik veya hatalı.");
    }

    return {
      trip_id: budget.trip_id,
      budget: budget.budget,
      currency: budget.currency,
      expenses: budget.expenses,
    };
  });
}

function stripBudgetFields(trip: Trip) {
  return {
    id: trip.id,
    city: trip.city,
    country: trip.country,
    startDate: trip.startDate,
    endDate: trip.endDate,
    emoji: trip.emoji,
    color: trip.color,
    stops: trip.stops,
  };
}

export async function loadCloudTrips(userId: string): Promise<Trip[] | null> {
  const client = supabase;
  if (!client) throw new Error("Bulut hesabı henüz yapılandırılmadı.");

  const { data, error } = await withSupabaseTimeout(
    client
      .from("user_trip_data")
      .select("trips")
      .eq("user_id", userId)
      .maybeSingle()
  );

  if (error) throw error;
  if (!data) return null;

  const parsedTrips = parseTrips(data.trips);
  const { data: budgetData, error: budgetError } = await withSupabaseTimeout(
    client
      .from("user_trip_budgets")
      .select("trip_id, budget, currency, expenses")
      .eq("user_id", userId)
  );

  if (budgetError) throw budgetError;

  const cloudBudgets = parseCloudBudgets(budgetData);
  const budgetsByTripId = new Map(cloudBudgets.map((budget) => [budget.trip_id, budget]));
  const tripIds = new Set(parsedTrips.map(({ trip }) => trip.id));
  let shouldMigrate = cloudBudgets.some((budget) => !tripIds.has(budget.trip_id));
  const trips = parsedTrips.map(({ trip, hasLegacyBudgetFields }) => {
    const cloudBudget = budgetsByTripId.get(trip.id);
    if (!cloudBudget) {
      shouldMigrate = true;
      return trip;
    }
    if (hasLegacyBudgetFields) shouldMigrate = true;
    return {
      ...trip,
      budget: cloudBudget.budget,
      currency: cloudBudget.currency,
      expenses: cloudBudget.expenses,
    };
  });

  if (shouldMigrate) await saveCloudTrips(userId, trips);
  return trips;
}

export async function saveCloudTrips(userId: string, trips: Trip[]): Promise<void> {
  const client = supabase;
  if (!client) throw new Error("Bulut hesabı henüz yapılandırılmadı.");

  const { error } = await withSupabaseTimeout(
    client
      .from("user_trip_data")
      .upsert(
        {
          user_id: userId,
          trips: trips.map(stripBudgetFields),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      )
  );

  if (error) throw error;

  if (trips.length > 0) {
    const budgetRows = trips.map((trip) => ({
      user_id: userId,
      trip_id: trip.id,
      budget: trip.budget,
      currency: trip.currency,
      expenses: trip.expenses,
      updated_at: new Date().toISOString(),
    }));
    const { error: budgetError } = await withSupabaseTimeout(
      client
        .from("user_trip_budgets")
        .upsert(budgetRows, { onConflict: "user_id,trip_id" })
    );
    if (budgetError) throw budgetError;
  }

  const { data: existingBudgets, error: readError } = await withSupabaseTimeout(
    client
      .from("user_trip_budgets")
      .select("trip_id")
      .eq("user_id", userId)
  );
  if (readError) throw readError;

  const currentTripIds = new Set(trips.map((trip) => trip.id));
  const staleTripIds = existingBudgets
    .map((budget) => budget.trip_id)
    .filter((tripId) => !currentTripIds.has(tripId));
  if (staleTripIds.length > 0) {
    const { error: deleteError } = await withSupabaseTimeout(
      client
        .from("user_trip_budgets")
        .delete()
        .eq("user_id", userId)
        .in("trip_id", staleTripIds)
    );
    if (deleteError) throw deleteError;
  }
}
