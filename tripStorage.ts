import * as SQLite from "expo-sqlite";

export type Stop = {
  id: string;
  date: string;
  time: string;
  title: string;
  detail: string;
  category: string;
  latitude?: number;
  longitude?: number;
};

export type Expense = {
  id: string;
  amount: number;
  description: string;
  category: string;
  date: string;
};

export type Trip = {
  id: number;
  city: string;
  country: string;
  startDate: string;
  endDate: string;
  emoji: string;
  color: string;
  stops: Stop[];
  budget: number;
  currency: string;
  expenses: Expense[];
};

type TripRow = {
  id: number;
  city: string;
  country: string;
  start_date: string;
  end_date: string;
  emoji: string;
  color: string;
  stops: string;
  budget: number;
  currency: string;
  expenses: string;
};

type StoredStop = Omit<Stop, "id" | "date"> & { id?: string; date?: string };

const databasePromises = new Map<string, Promise<SQLite.SQLiteDatabase>>();

function getDatabase(accountId?: string): Promise<SQLite.SQLiteDatabase> {
  const databaseName = accountId
    ? `pocket-trip-${accountId.replace(/[^a-zA-Z0-9_-]/g, "")}.db`
    : "pocket-trip.db";
  if (accountId && databaseName === "pocket-trip-.db") {
    throw new Error("Hesap için yerel veritabanı adı oluşturulamadı.");
  }

  let databasePromise = databasePromises.get(databaseName);
  if (!databasePromise) {
    databasePromise = initializeDatabase(databaseName).catch((error: unknown) => {
      databasePromises.delete(databaseName);
      throw error;
    });
    databasePromises.set(databaseName, databasePromise);
  }
  return databasePromise;
}

async function initializeDatabase(databaseName: string): Promise<SQLite.SQLiteDatabase> {
  const database = await SQLite.openDatabaseAsync(databaseName);
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS trips (
      id INTEGER PRIMARY KEY NOT NULL,
      city TEXT NOT NULL,
      country TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      emoji TEXT NOT NULL,
      color TEXT NOT NULL,
      stops TEXT NOT NULL,
      budget REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'TRY',
      expenses TEXT NOT NULL DEFAULT '[]'
    );
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  const tripColumns = await database.getAllAsync<{ name: string }>("PRAGMA table_info(trips)");
  if (!tripColumns.some((column) => column.name === "budget")) {
    await database.execAsync("ALTER TABLE trips ADD COLUMN budget REAL NOT NULL DEFAULT 0");
  }
  if (!tripColumns.some((column) => column.name === "currency")) {
    await database.execAsync("ALTER TABLE trips ADD COLUMN currency TEXT NOT NULL DEFAULT 'TRY'");
  }
  if (!tripColumns.some((column) => column.name === "expenses")) {
    await database.execAsync("ALTER TABLE trips ADD COLUMN expenses TEXT NOT NULL DEFAULT '[]'");
  }

  await database.runAsync(
    `DELETE FROM trips
     WHERE (id = 1 AND city = ? AND start_date = ? AND end_date = ?)
        OR (id = 2 AND city = ? AND start_date = ? AND end_date = ?)
        OR (id = 3 AND city = ? AND start_date = ? AND end_date = ?)`,
    "Kapadokya", "2027-06-12", "2027-06-15",
    "İstanbul", "2027-07-03", "2027-07-06",
    "Roma", "2027-08-20", "2027-08-24"
  );

  return database;
}

async function insertTrip(database: SQLite.SQLiteDatabase, trip: Trip): Promise<void> {
  await database.runAsync(
    `INSERT INTO trips (id, city, country, start_date, end_date, emoji, color, stops, budget, currency, expenses)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    trip.id,
    trip.city,
    trip.country,
    trip.startDate,
    trip.endDate,
    trip.emoji,
    trip.color,
    JSON.stringify(trip.stops),
    trip.budget,
    trip.currency,
    JSON.stringify(trip.expenses)
  );
}

export function getTripDuration(startDate: string, endDate: string): number {
  const [startYear, startMonth, startDay] = startDate.split("-").map(Number);
  const [endYear, endMonth, endDay] = endDate.split("-").map(Number);
  const start = Date.UTC(startYear, startMonth - 1, startDay);
  const end = Date.UTC(endYear, endMonth - 1, endDay);
  return Math.floor((end - start) / 86_400_000) + 1;
}

export async function loadTrips(accountId?: string): Promise<Trip[]> {
  const database = await getDatabase(accountId);
  const rows = await database.getAllAsync<TripRow>(
    "SELECT id, city, country, start_date, end_date, emoji, color, stops, budget, currency, expenses FROM trips ORDER BY id"
  );

  return rows.map((row) => {
    const storedStops: StoredStop[] = JSON.parse(row.stops);
    return {
      id: row.id,
      city: row.city,
      country: row.country,
      startDate: row.start_date,
      endDate: row.end_date,
      emoji: row.emoji,
      color: row.color,
      budget: row.budget,
      currency: row.currency,
      expenses: JSON.parse(row.expenses) as Expense[],
      stops: storedStops.map((stop, index) => ({
        ...stop,
        id: stop.id ?? `legacy-${row.id}-${index}`,
        date: stop.date ?? row.start_date,
      })),
    };
  });
}

export async function saveTrip(trip: Trip, accountId?: string): Promise<void> {
  const database = await getDatabase(accountId);
  await insertTrip(database, trip);
}

export async function replaceTrips(trips: Trip[], accountId: string): Promise<void> {
  const database = await getDatabase(accountId);
  await database.withTransactionAsync(async () => {
    await database.runAsync("DELETE FROM trips");
    for (const trip of trips) {
      await insertTrip(database, trip);
    }
  });
}

export async function updateTrip(trip: Trip, accountId?: string): Promise<void> {
  const database = await getDatabase(accountId);
  const result = await database.runAsync(
    `UPDATE trips
     SET city = ?, country = ?, start_date = ?, end_date = ?,
         emoji = ?, color = ?, stops = ?, budget = ?, currency = ?, expenses = ?
     WHERE id = ?`,
    trip.city,
    trip.country,
    trip.startDate,
    trip.endDate,
    trip.emoji,
    trip.color,
    JSON.stringify(trip.stops),
    trip.budget,
    trip.currency,
    JSON.stringify(trip.expenses),
    trip.id
  );
  if (result.changes === 0) {
    throw new Error("Düzenlenecek gezi artık veritabanında bulunamadı.");
  }
}

export async function deleteTrip(tripId: number, accountId?: string): Promise<void> {
  const database = await getDatabase(accountId);
  const result = await database.runAsync("DELETE FROM trips WHERE id = ?", tripId);
  if (result.changes === 0) {
    throw new Error("Silinecek gezi artık veritabanında bulunamadı.");
  }
}

export async function saveTripStops(tripId: number, stops: Stop[], accountId?: string): Promise<void> {
  const database = await getDatabase(accountId);
  const result = await database.runAsync(
    "UPDATE trips SET stops = ? WHERE id = ?",
    JSON.stringify(stops),
    tripId
  );
  if (result.changes === 0) {
    throw new Error("Bu gezi artık veritabanında bulunamadı.");
  }
}

export async function loadSetting(key: string, accountId?: string): Promise<string | null> {
  const database = await getDatabase(accountId);
  const row = await database.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = ?",
    key
  );
  return row?.value ?? null;
}

export async function saveSetting(key: string, value: string, accountId?: string): Promise<void> {
  const database = await getDatabase(accountId);
  await database.runAsync(
    "INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    key,
    value
  );
}
