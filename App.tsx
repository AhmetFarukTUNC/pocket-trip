import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import DateTimePicker, {
  DateTimePickerAndroid,
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar as NativeStatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import {
  fetchCityCoordinates,
  fetchPlaceSuggestions,
  type Coordinates,
  type PlaceSuggestion,
} from "./placeSuggestions";
import {
  getTripDuration,
  loadTrips,
  loadSetting,
  saveSetting,
  type Stop,
  type Expense,
  type Trip,
  replaceTrips,
} from "./tripStorage";
import { loadCloudTrips, saveCloudTrips } from "./cloudTripSync";
import { isSupabaseConfigured, supabase } from "./supabaseClient";

type DatePickerTarget = "start" | "end" | "activityDate" | "activityTime" | "expenseDate";
type Language = "tr" | "en";
type ExpenseCategory = "food" | "transport" | "stay" | "activity" | "shopping" | "other";

function hasCoordinates(stop: Stop): stop is Stop & Coordinates {
  return typeof stop.latitude === "number"
    && Number.isFinite(stop.latitude)
    && stop.latitude >= -90
    && stop.latitude <= 90
    && typeof stop.longitude === "number"
    && Number.isFinite(stop.longitude)
    && stop.longitude >= -180
    && stop.longitude <= 180;
}

const expenseCategories: ExpenseCategory[] = ["food", "transport", "stay", "activity", "shopping", "other"];

const translations = {
  tr: {
    greeting: "MERHABA, SEYYAH 👋",
    hero: "Bir sonraki\nmacera nerede?",
    trips: "Yolculukların",
    tripCount: "gezi",
    newTrip: "Yeni gezi",
    tripsLoadFailed: "Geziler yüklenemedi",
    loadingTrips: "Geziler yükleniyor...",
    firstTripTitle: "İlk gezini oluşturmaya hazır mısın?",
    firstTripCopy: "Yeni gezi ekle ve seyahat tarihlerini kaydet.",
    emptyPlanTitle: "Planın hazır olduğunda burada",
    emptyPlanCopy: "Gezindeki durakları ve günlük programını burada görebilirsin.",
    tipTitle: "Küçük bir hatırlatma",
    tipCopy: "Planında biraz boşluk bırak. En güzel keşifler bazen plansız olanlar!",
    footer: "GÜZEL YOLCULUKLAR ✦",
    tripPlan: "GEZİ PROGRAMI",
    dailyPlan: "Günlük plan",
    findPlaces: "✦ Öneri bul",
    addManually: "＋ Elle ekle",
    map: "🗺 Harita",
    edit: "Düzenle",
    delete: "Sil",
    budget: "GEZİ BÜTÇESİ",
    back: "Geri",
    mapStops: "durak haritada işaretli",
    mapLoading: "Harita konumu yükleniyor...",
    mapLocationError: "Şehir konumu alınamadı. İnternet bağlantını kontrol edip tekrar dene.",
    mapNoCoordinates: "Bu gezide henüz konum koordinatı olan durak yok.",
    mapPartialCoordinates: "Elle eklenen bazı durakların konumu henüz haritada gösterilemiyor.",
    viewBudget: "Bütçe sayfasını aç",
    categoryBreakdown: "KATEGORİLERE GÖRE",
    setBudget: "Bütçe belirle",
    editBudget: "Düzenle",
    addExpense: "＋ Harcama ekle",
    totalBudget: "Toplam bütçe",
    spent: "Harcanan",
    remaining: "Kalan",
    noBudget: "Henüz bütçe belirlenmedi",
    noExpenses: "Henüz harcama eklenmedi.",
    expenses: "Harcamalar",
    expenseCount: "harcama",
    saveBudget: "Bütçeyi kaydet",
    expenseTitle: "Harcama ekle",
    expenseDescription: "Açıklama (ör. Akşam yemeği)",
    expenseAmount: "Tutar",
    expenseCategory: "KATEGORİ",
    expenseDate: "TARİH",
    budgetAmount: "Gezi bütçesi",
    currency: "PARA BİRİMİ",
    currencyLocked: "Harcama eklendikten sonra para birimi değiştirilemez.",
    saveExpense: "Harcamayı kaydet",
    invalidAmount: "Lütfen sıfırdan büyük geçerli bir tutar gir.",
    descriptionRequired: "Lütfen harcama açıklamasını gir.",
    overBudget: "Bütçe aşıldı",
    categoryFood: "Yeme-içme",
    categoryTransport: "Ulaşım",
    categoryStay: "Konaklama",
    categoryActivity: "Etkinlik",
    categoryShopping: "Alışveriş",
    categoryOther: "Diğer",
    signIn: "Giriş yap",
    signUp: "Hesap oluştur",
    signOut: "Çıkış yap",
    email: "E-posta",
    username: "Kullanıcı adı",
    password: "Şifre",
    createAccount: "Kayıt ol",
    haveAccount: "Zaten hesabın var mı? Giriş yap",
    needAccount: "Hesabın yok mu? Kayıt ol",
    authGreeting: "Yolculuklarına devam et",
    authSubtitle: "Gezilerini hesabında sakla ve cihazların arasında eşitle.",
    authConfigMissing: "Giriş servisi henüz ayarlanmadı. Supabase proje ayarlarını .env dosyasına ekle.",
    checkEmail: "Hesabını doğrulamak için e-postanı kontrol et.",
    forgotPassword: "Şifremi unuttum",
    retry: "Yeniden dene",
    syncError: "Geziler hesaptan yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.",
  },
  en: {
    greeting: "HELLO, TRAVELER 👋",
    hero: "Where is your\nnext adventure?",
    trips: "Your trips",
    tripCount: "trips",
    newTrip: "New trip",
    tripsLoadFailed: "Could not load trips",
    loadingTrips: "Loading trips...",
    firstTripTitle: "Ready to create your first trip?",
    firstTripCopy: "Add a new trip and save your travel dates.",
    emptyPlanTitle: "Your plan will appear here",
    emptyPlanCopy: "See your trip stops and daily itinerary here.",
    tipTitle: "A little reminder",
    tipCopy: "Leave some room in your plan. The best discoveries are sometimes unplanned!",
    footer: "HAPPY TRAVELS ✦",
    tripPlan: "TRIP PLAN",
    dailyPlan: "Daily plan",
    findPlaces: "✦ Find places",
    addManually: "＋ Add manually",
    map: "🗺 Map",
    edit: "Edit",
    delete: "Delete",
    budget: "TRIP BUDGET",
    back: "Back",
    mapStops: "stops shown on the map",
    mapLoading: "Loading map location...",
    mapLocationError: "Could not load the city location. Check your connection and try again.",
    mapNoCoordinates: "This trip has no stops with location coordinates yet.",
    mapPartialCoordinates: "Some manually added stops do not have a map location yet.",
    viewBudget: "Open budget page",
    categoryBreakdown: "BY CATEGORY",
    setBudget: "Set budget",
    editBudget: "Edit",
    addExpense: "＋ Add expense",
    totalBudget: "Total budget",
    spent: "Spent",
    remaining: "Remaining",
    noBudget: "No budget set yet",
    noExpenses: "No expenses added yet.",
    expenses: "Expenses",
    expenseCount: "expenses",
    saveBudget: "Save budget",
    expenseTitle: "Add expense",
    expenseDescription: "Description (e.g. Dinner)",
    expenseAmount: "Amount",
    expenseCategory: "CATEGORY",
    expenseDate: "DATE",
    budgetAmount: "Trip budget",
    currency: "CURRENCY",
    currencyLocked: "Currency cannot be changed after adding expenses.",
    saveExpense: "Save expense",
    invalidAmount: "Enter a valid amount greater than zero.",
    descriptionRequired: "Enter a description for the expense.",
    overBudget: "Over budget",
    categoryFood: "Food",
    categoryTransport: "Transport",
    categoryStay: "Accommodation",
    categoryActivity: "Activities",
    categoryShopping: "Shopping",
    categoryOther: "Other",
    signIn: "Sign in",
    signUp: "Create account",
    signOut: "Sign out",
    email: "Email",
    username: "Username",
    password: "Password",
    createAccount: "Register",
    haveAccount: "Already have an account? Sign in",
    needAccount: "No account yet? Sign up",
    authGreeting: "Welcome back to your trips",
    authSubtitle: "Save your trips to your account and sync across devices.",
    authConfigMissing: "Sign-in is not configured yet. Add your Supabase project settings to the .env file.",
    checkEmail: "Check your email to confirm your account.",
    forgotPassword: "Forgot password?",
    retry: "Try again",
    syncError: "Could not load trips for this account. Check your connection and try again.",
  },
} as const;

const expenseCategoryTranslationKeys: Partial<Record<string, keyof typeof translations.tr>> = {
  food: "categoryFood",
  transport: "categoryTransport",
  stay: "categoryStay",
  activity: "categoryActivity",
  shopping: "categoryShopping",
  other: "categoryOther",
};

function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function fromISODate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatPickerDate(date: Date, language: Language): string {
  return new Intl.DateTimeFormat(language === "tr" ? "tr-TR" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function formatMoney(amount: number, currency: string, language: Language): string {
  return new Intl.NumberFormat(language === "tr" ? "tr-TR" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatTripDates(trip: Trip, language: Language): string {
  const start = fromISODate(trip.startDate);
  const end = fromISODate(trip.endDate);
  const locale = language === "tr" ? "tr-TR" : "en-US";
  const monthAndYear = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  });

  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    return `${start.getDate()} – ${end.getDate()} ${monthAndYear.format(start)}`;
  }

  const fullDate = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `${fullDate.format(start)} – ${fullDate.format(end)}`;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function getExpenseCategoryLabel(category: string, language: Language): string {
  const translationKey = expenseCategoryTranslationKeys[category];
  return translationKey ? translations[language][translationKey] : translations[language].categoryOther;
}

function getNextScheduleSlot(trip: Trip, stops: Stop[]): { date: string; time: string } | null {
  const defaultTimes = ["09:00", "11:00", "13:00", "15:00", "17:00", "19:00"];
  const firstDay = fromISODate(trip.startDate);
  const duration = getTripDuration(trip.startDate, trip.endDate);

  for (let day = 0; day < duration; day += 1) {
    const date = new Date(firstDay);
    date.setDate(date.getDate() + day);
    const dateValue = toISODate(date);
    const busyTimes = new Set(stops.filter((stop) => stop.date === dateValue).map((stop) => stop.time));
    const time = defaultTimes.find((candidate) => !busyTimes.has(candidate));
    if (time) return { date: dateValue, time };
  }

  return null;
}

export default function App() {
  const [language, setLanguage] = useState<Language>("tr");
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAccountDataReady, setIsAccountDataReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authMode, setAuthMode] = useState<"signIn" | "signUp">("signIn");
  const [authEmail, setAuthEmail] = useState("");
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [activeTripId, setActiveTripId] = useState<number | null>(null);
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showNewTrip, setShowNewTrip] = useState(false);
  const [isSavingTrip, setIsSavingTrip] = useState(false);
  const [editingTripId, setEditingTripId] = useState<number | null>(null);
  const [deletingTripId, setDeletingTripId] = useState<number | null>(null);
  const [deletingActivityId, setDeletingActivityId] = useState<string | null>(null);
  const [showNewActivity, setShowNewActivity] = useState(false);
  const [isSavingActivity, setIsSavingActivity] = useState(false);
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [activityTitle, setActivityTitle] = useState("");
  const [activityDetail, setActivityDetail] = useState("");
  const [activityCategory, setActivityCategory] = useState("Gezi");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [suggestionError, setSuggestionError] = useState<string | null>(null);
  const [addingSuggestionId, setAddingSuggestionId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(() => new Date());
  const [endDate, setEndDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
  });
  const [activityDate, setActivityDate] = useState(() => new Date());
  const [activityTime, setActivityTime] = useState("09:00");
  const [datePickerTarget, setDatePickerTarget] = useState<DatePickerTarget | null>(null);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showBudgetPage, setShowBudgetPage] = useState(false);
  const [showMapPage, setShowMapPage] = useState(false);
  const [mapCenter, setMapCenter] = useState<Coordinates | null>(null);
  const [mapFocusStop, setMapFocusStop] = useState<Stop | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isLoadingMap, setIsLoadingMap] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [isSavingBudget, setIsSavingBudget] = useState(false);
  const [isSavingExpense, setIsSavingExpense] = useState(false);
  const [budgetAmount, setBudgetAmount] = useState("");
  const [budgetCurrency, setBudgetCurrency] = useState("TRY");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>("food");
  const [expenseDate, setExpenseDate] = useState(() => new Date());
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(null);
  const authHydrationIdRef = useRef<string | null>(null);
  const mapRef = useRef<MapView | null>(null);
  const t = (key: keyof typeof translations.tr) => translations[language][key];

  async function loadTripsForUser(user: User) {
    if (authHydrationIdRef.current === user.id) return;
    authHydrationIdRef.current = user.id;
    setAuthUser(user);
    setAuthReady(true);
    setIsAccountDataReady(false);
    setIsLoadingTrips(true);
    setAuthError(null);
    setLoadError(null);

    try {
      try {
        const savedLanguage = await loadSetting("language", user.id);
        if (authHydrationIdRef.current !== user.id) return;
        setLanguage(savedLanguage === "en" ? "en" : "tr");
      } catch (error) {
        if (authHydrationIdRef.current !== user.id) return;
        console.error("Could not load the signed-in account language.", error);
        setLanguage("tr");
      }

      const cloudTrips = await loadCloudTrips(user.id);
      let accountTrips: Trip[];
      if (cloudTrips !== null) {
        accountTrips = cloudTrips;
        await replaceTrips(accountTrips, user.id);
      } else {
        accountTrips = await loadTrips(user.id);
        if (accountTrips.length > 0) {
          await saveCloudTrips(user.id, accountTrips);
        } else {
          accountTrips = [];
          await saveCloudTrips(user.id, accountTrips);
        }
      }

      if (authHydrationIdRef.current !== user.id) return;
      setTrips(accountTrips);
      setActiveTripId(accountTrips[0]?.id ?? null);
      setAuthUser(user);
      setIsAccountDataReady(true);
    } catch (error) {
      if (authHydrationIdRef.current !== user.id) return;
      console.error("Could not load or sync trips for the signed-in account.", error);
      setAuthUser(user);
      setLoadError(errorMessage(error));
      setIsAccountDataReady(false);
    } finally {
      if (authHydrationIdRef.current === user.id) {
        setIsLoadingTrips(false);
        setAuthReady(true);
      }
    }
  }

  useEffect(() => {
    let isMounted = true;
    let authEventVersion = 0;

    const loadLanguagePreference = (accountId?: string) => {
      void loadSetting("language", accountId)
        .then((savedLanguage) => {
          if (
            isMounted
            && authHydrationIdRef.current === (accountId ?? null)
            && (savedLanguage === "tr" || savedLanguage === "en")
          ) {
            setLanguage(savedLanguage);
          }
        })
        .catch((error: unknown) => {
          console.error("Could not load the app language.", error);
        });
    };

    if (!supabase) {
      loadLanguagePreference();
      setAuthReady(true);
      setIsLoadingTrips(false);
      return () => { isMounted = false; };
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const currentEventVersion = ++authEventVersion;
      if (session?.user) {
        setTimeout(() => {
          if (isMounted && currentEventVersion === authEventVersion) {
            void loadTripsForUser(session.user);
          }
        }, 0);
      } else if (event === "SIGNED_OUT") {
        authHydrationIdRef.current = null;
        setAuthUser(null);
        setIsAccountDataReady(false);
        setTrips([]);
        setActiveTripId(null);
        loadLanguagePreference();
      }
    });

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        if (data.session?.user) {
          void loadTripsForUser(data.session.user);
        } else {
          loadLanguagePreference();
          setAuthReady(true);
          setIsLoadingTrips(false);
        }
      })
      .catch((error: unknown) => {
        console.error("Could not restore the signed-in account.", error);
        if (isMounted) {
          setAuthError(errorMessage(error));
          setAuthReady(true);
          setIsLoadingTrips(false);
        }
      });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const activeTrip = trips.find((trip) => trip.id === activeTripId) ?? trips[0];
  const editingTrip = trips.find((trip) => trip.id === editingTripId);
  const hasValidDates = toISODate(endDate) >= toISODate(startDate);
  const hasValidTripSchedule = !editingTrip || editingTrip.stops.every((stop) =>
    stop.date >= toISODate(startDate) && stop.date <= toISODate(endDate));
  const activityDateValue = toISODate(activityDate);
  const hasValidActivityDate = activeTrip !== undefined
    && activityDateValue >= activeTrip.startDate
    && activityDateValue <= activeTrip.endDate;
  const sortedStops = activeTrip
    ? [...activeTrip.stops].sort((first, second) =>
        first.date.localeCompare(second.date) || first.time.localeCompare(second.time))
    : [];
  const mapStops = sortedStops.filter(hasCoordinates);
  const unmappedStopCount = sortedStops.length - mapStops.length;
  const totalExpenses = activeTrip?.expenses.reduce((total, expense) => total + expense.amount, 0) ?? 0;
  const budgetProgress = activeTrip && activeTrip.budget > 0
    ? Math.min((totalExpenses / activeTrip.budget) * 100, 100)
    : 0;
  const categoryTotals = activeTrip?.expenses.reduce<Record<string, number>>((totals, expense) => {
    totals[expense.category] = (totals[expense.category] ?? 0) + expense.amount;
    return totals;
  }, {}) ?? {};

  function getActivityTimePickerValue(): Date {
    const [hours, minutes] = activityTime.split(":").map(Number);
    const value = new Date(activityDate);
    value.setHours(hours, minutes, 0, 0);
    return value;
  }

  function updateDate(target: DatePickerTarget, selectedDate: Date) {
    if (target === "start") {
      setStartDate(selectedDate);
      if (toISODate(selectedDate) > toISODate(endDate)) setEndDate(selectedDate);
      return;
    }

    if (target === "end") {
      setEndDate(selectedDate);
    } else if (target === "activityDate") {
      setActivityDate(selectedDate);
    } else if (target === "expenseDate") {
      setExpenseDate(selectedDate);
    } else {
      setActivityTime(formatTime(selectedDate));
    }
  }

  function openDatePicker(target: DatePickerTarget) {
    if (Platform.OS === "android") {
      const selectedValue = target === "start"
        ? startDate
        : target === "end"
          ? endDate
          : target === "activityDate"
            ? activityDate
            : target === "expenseDate"
              ? expenseDate
              : getActivityTimePickerValue();
      DateTimePickerAndroid.open({
        value: selectedValue,
        mode: target === "activityTime" ? "time" : "date",
        minimumDate: target === "end" ? startDate : undefined,
        ...(target === "activityDate" && activeTrip
          ? { minimumDate: fromISODate(activeTrip.startDate), maximumDate: fromISODate(activeTrip.endDate) }
          : {}),
        is24Hour: true,
        onValueChange: (_event, selectedDate) => updateDate(target, selectedDate),
      });
      return;
    }

    setDatePickerTarget(target);
  }

  function openNewTripForm() {
    setEditingTripId(null);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    setCity("");
    setCountry("");
    setStartDate(today);
    setEndDate(tomorrow);
    setShowNewTrip(true);
  }

  function openEditTripForm(trip: Trip) {
    setEditingTripId(trip.id);
    setCity(trip.city);
    setCountry(trip.country);
    setStartDate(fromISODate(trip.startDate));
    setEndDate(fromISODate(trip.endDate));
    setShowNewTrip(true);
  }

  function openBudgetForm() {
    if (!activeTrip) return;
    setBudgetAmount(activeTrip.budget > 0 ? String(activeTrip.budget) : "");
    setBudgetCurrency(activeTrip.currency || "TRY");
    setShowBudgetModal(true);
  }

  function openExpenseForm() {
    if (!activeTrip) return;
    setExpenseAmount("");
    setExpenseDescription("");
    setExpenseCategory("food");
    setExpenseDate(new Date());
    setShowExpenseModal(true);
  }

  async function saveBudget() {
    if (!activeTrip || isSavingBudget) return;
    const amount = Number(budgetAmount.replace(",", "."));
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert(t("budgetAmount"), t("invalidAmount"));
      return;
    }

    setIsSavingBudget(true);
    try {
      const updatedTrip = { ...activeTrip, budget: amount, currency: budgetCurrency };
      await persistAccountTrips(trips.map((trip) =>
        trip.id === updatedTrip.id ? updatedTrip : trip));
      setShowBudgetModal(false);
    } catch (error) {
      console.error("Could not save the trip budget.", error);
      Alert.alert(t("budgetAmount"), errorMessage(error));
    } finally {
      setIsSavingBudget(false);
    }
  }

  async function saveExpense() {
    if (!activeTrip || isSavingExpense) return;
    const amount = Number(expenseAmount.replace(",", "."));
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert(t("expenseAmount"), t("invalidAmount"));
      return;
    }
    if (!expenseDescription.trim()) {
      Alert.alert(t("expenseTitle"), t("descriptionRequired"));
      return;
    }

    const expense: Expense = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      amount,
      description: expenseDescription.trim(),
      category: expenseCategory,
      date: toISODate(expenseDate),
    };
    const updatedTrip = { ...activeTrip, expenses: [...activeTrip.expenses, expense] };

    setIsSavingExpense(true);
    try {
      await persistAccountTrips(trips.map((trip) =>
        trip.id === updatedTrip.id ? updatedTrip : trip));
      setShowExpenseModal(false);
    } catch (error) {
      console.error("Could not save the trip expense.", error);
      Alert.alert(t("expenseTitle"), errorMessage(error));
    } finally {
      setIsSavingExpense(false);
    }
  }

  async function removeExpense(expenseId: string) {
    if (!activeTrip || deletingExpenseId !== null) return;
    const updatedTrip = {
      ...activeTrip,
      expenses: activeTrip.expenses.filter((expense) => expense.id !== expenseId),
    };
    if (updatedTrip.expenses.length === activeTrip.expenses.length) return;

    setDeletingExpenseId(expenseId);
    try {
      await persistAccountTrips(trips.map((trip) =>
        trip.id === updatedTrip.id ? updatedTrip : trip));
    } catch (error) {
      console.error("Could not delete the trip expense.", error);
      Alert.alert(t("expenses"), errorMessage(error));
    } finally {
      setDeletingExpenseId(null);
    }
  }

  function confirmDeleteExpense(expense: Expense) {
    Alert.alert(
      `${expense.description} ${language === "tr" ? "silinsin mi?" : "— delete?"}`,
      language === "tr" ? "Bu harcama kaydı silinecek." : "This expense will be deleted.",
      [
        { text: language === "tr" ? "Vazgeç" : "Cancel", style: "cancel" },
        {
          text: language === "tr" ? "Sil" : "Delete",
          style: "destructive",
          onPress: () => { void removeExpense(expense.id); },
        },
      ]
    );
  }

  async function persistAccountTrips(nextTrips: Trip[]) {
    if (!authUser) throw new Error("Oturum açmış bir hesap bulunamadı.");
    const userId = authUser.id;
    await saveCloudTrips(userId, nextTrips);
    await replaceTrips(nextTrips, userId);
    if (authHydrationIdRef.current !== userId) return;
    setTrips(nextTrips);
  }

  async function submitAuthentication() {
    if (!supabase || authBusy) return;
    const email = authEmail.trim().toLowerCase();
    const username = authUsername.trim();
    if (!email || (authMode === "signUp" && !username) || authPassword.length < 8) {
      setAuthError(language === "tr"
        ? "E-posta, kullanıcı adı ve en az 8 karakterli şifre gir."
        : "Enter an email, username, and a password of at least 8 characters.");
      return;
    }

    setAuthBusy(true);
    setAuthError(null);
    try {
      if (authMode === "signUp") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: authPassword,
          options: { data: { username } },
        });
        if (error) throw error;
        if (data.session && data.user) {
          await loadTripsForUser(data.user);
        } else {
          Alert.alert(t("signUp"), t("checkEmail"));
          setAuthMode("signIn");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password: authPassword });
        if (error) throw error;
        if (data.user) await loadTripsForUser(data.user);
      }
    } catch (error) {
      console.error("Authentication request failed.", error);
      setAuthError(errorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  }

  async function sendPasswordReset() {
    if (!supabase) return;
    const email = authEmail.trim().toLowerCase();
    if (!email) {
      setAuthError(language === "tr" ? "Önce e-posta adresini gir." : "Enter your email address first.");
      return;
    }

    setAuthBusy(true);
    setAuthError(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
      Alert.alert(t("forgotPassword"), language === "tr"
        ? "Şifre yenileme bağlantısı e-posta adresine gönderildi."
        : "A password reset link has been sent to your email.");
    } catch (error) {
      console.error("Could not send the password reset email.", error);
      setAuthError(errorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Could not sign out.", error);
      Alert.alert(t("signOut"), errorMessage(error));
    }
  }

  function retryAccountLoad() {
    if (!authUser) return;
    authHydrationIdRef.current = null;
    void loadTripsForUser(authUser);
  }

  async function changeLanguage(nextLanguage: Language) {
    setLanguage(nextLanguage);
    try {
      await saveSetting("language", nextLanguage, authUser?.id);
    } catch (error) {
      console.error("Could not save the app language.", error);
    }
  }

  async function openTripMap(focusedStop?: Stop) {
    if (!activeTrip) return;
    setShowMapPage(true);
    setIsLoadingMap(true);
    setMapError(null);
    setMapCenter(null);
    setMapFocusStop(focusedStop ?? null);

    try {
      const center = focusedStop && hasCoordinates(focusedStop)
        ? focusedStop
        : !focusedStop && mapStops.length > 0
          ? mapStops[0]
          : await fetchCityCoordinates(activeTrip.city, activeTrip.country);
      setMapCenter(center);
    } catch (error) {
      console.error("Could not load the trip map location.", error);
      setMapError(errorMessage(error));
    } finally {
      setIsLoadingMap(false);
    }
  }

  async function openStopMap(stop: Stop) {
    await openTripMap(stop);
  }

  function openNewActivityForm() {
    if (!activeTrip) return;
    setEditingActivityId(null);
    setActivityTitle("");
    setActivityDetail("");
    setActivityCategory("Gezi");
    setActivityDate(fromISODate(activeTrip.startDate));
    setActivityTime("09:00");
    setShowNewActivity(true);
  }

  function openEditActivityForm(stop: Stop) {
    setEditingActivityId(stop.id);
    setActivityTitle(stop.title);
    setActivityDetail(stop.detail);
    setActivityCategory(stop.category);
    setActivityDate(fromISODate(stop.date));
    setActivityTime(stop.time);
    setShowNewActivity(true);
  }

  async function addActivity() {
    if (!activeTrip || !activityTitle.trim() || !hasValidActivityDate || isSavingActivity) return;

    const existingStop = editingActivityId
      ? activeTrip.stops.find((stop) => stop.id === editingActivityId)
      : undefined;
    const newStop: Stop = {
      id: editingActivityId ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date: activityDateValue,
      time: activityTime,
      title: activityTitle.trim(),
      detail: activityDetail.trim(),
      category: activityCategory.trim() || "Gezi",
      latitude: existingStop?.latitude,
      longitude: existingStop?.longitude,
    };
    const updatedStops = (editingActivityId
      ? activeTrip.stops.map((stop) => stop.id === editingActivityId ? newStop : stop)
      : [...activeTrip.stops, newStop]
    ).sort((first, second) =>
      first.date.localeCompare(second.date) || first.time.localeCompare(second.time));

    setIsSavingActivity(true);
    try {
      const updatedTrip = { ...activeTrip, stops: updatedStops };
      await persistAccountTrips(trips.map((trip) =>
        trip.id === activeTrip.id ? updatedTrip : trip));
      setShowNewActivity(false);
      setEditingActivityId(null);
    } catch (error) {
      console.error("Could not save the activity to the local database.", error);
      Alert.alert("Program kaydedilemedi", errorMessage(error));
    } finally {
      setIsSavingActivity(false);
    }
  }

  async function openPlaceSuggestions() {
    if (!activeTrip) return;

    setShowSuggestions(true);
    setIsLoadingSuggestions(true);
    setSuggestionError(null);
    setSuggestions([]);
    try {
      const results = await fetchPlaceSuggestions(activeTrip.city, activeTrip.country);
      setSuggestions(results);
    } catch (error) {
      console.error("Could not load OpenStreetMap suggestions.", error);
      setSuggestionError(errorMessage(error));
    } finally {
      setIsLoadingSuggestions(false);
    }
  }

  async function addSuggestionToProgram(suggestion: PlaceSuggestion) {
    if (!activeTrip || addingSuggestionId) return;
    if (activeTrip.stops.some((stop) => stop.title.toLocaleLowerCase("tr-TR") === suggestion.name.toLocaleLowerCase("tr-TR"))) {
      return;
    }

    const slot = getNextScheduleSlot(activeTrip, activeTrip.stops);
    if (!slot) {
      Alert.alert("Program dolu", "Bu gezi için boş bir varsayılan saat kalmadı.");
      return;
    }

    const newStop: Stop = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date: slot.date,
      time: slot.time,
      title: suggestion.name,
      detail: suggestion.detail,
      category: suggestion.category,
      latitude: suggestion.latitude,
      longitude: suggestion.longitude,
    };
    const updatedStops = [...activeTrip.stops, newStop].sort((first, second) =>
      first.date.localeCompare(second.date) || first.time.localeCompare(second.time));

    setAddingSuggestionId(suggestion.id);
    try {
      const updatedTrip = { ...activeTrip, stops: updatedStops };
      await persistAccountTrips(trips.map((trip) =>
        trip.id === activeTrip.id ? updatedTrip : trip));
    } catch (error) {
      console.error("Could not save the suggested place to the local database.", error);
      Alert.alert("Öneri kaydedilemedi", errorMessage(error));
    } finally {
      setAddingSuggestionId(null);
    }
  }

  async function saveTripForm() {
    if (editingTripId !== null && !editingTrip) {
      Alert.alert("Gezi bulunamadı", "Düzenlemek istediğin gezi artık mevcut değil.");
      return;
    }

    const trimmedCity = city.trim();
    const trimmedCountry = country.trim();
    if (!trimmedCity || !trimmedCountry || !hasValidDates || !hasValidTripSchedule || isSavingTrip) return;

    const updatedTrip: Trip = {
      id: editingTripId ?? Date.now(),
      city: trimmedCity,
      country: trimmedCountry,
      startDate: toISODate(startDate),
      endDate: toISODate(endDate),
      emoji: editingTrip?.emoji ?? "🧳",
      color: editingTrip?.color ?? "#DCE6F2",
      stops: editingTrip?.stops ?? [],
      budget: editingTrip?.budget ?? 0,
      currency: editingTrip?.currency ?? "TRY",
      expenses: editingTrip?.expenses ?? [],
    };

    setIsSavingTrip(true);
    try {
      let updatedTrips: Trip[];
      if (editingTrip) {
        updatedTrips = trips.map((trip) =>
          trip.id === updatedTrip.id ? updatedTrip : trip);
      } else {
        updatedTrips = [...trips, updatedTrip];
        setActiveTripId(updatedTrip.id);
      }
      await persistAccountTrips(updatedTrips);
      setShowNewTrip(false);
      setEditingTripId(null);
    } catch (error) {
      console.error("Could not save trip changes to the local database.", error);
      Alert.alert(editingTrip ? "Gezi güncellenemedi" : "Gezi kaydedilemedi", errorMessage(error));
    } finally {
      setIsSavingTrip(false);
    }
  }

  async function removeTrip(tripId: number) {
    if (deletingTripId !== null) return;
    setDeletingTripId(tripId);
    try {
      const remainingTrips = trips.filter((trip) => trip.id !== tripId);
      await persistAccountTrips(remainingTrips);
      setActiveTripId((currentId) => currentId === tripId ? remainingTrips[0]?.id ?? null : currentId);
    } catch (error) {
      console.error("Could not delete the trip from the local database.", error);
      Alert.alert("Gezi silinemedi", errorMessage(error));
    } finally {
      setDeletingTripId(null);
    }
  }

  function confirmDeleteTrip(trip: Trip) {
    Alert.alert(
      `${trip.city} gezisi silinsin mi?`,
      "Bu gezi ve kayıtlı programı kalıcı olarak silinecek.",
      [
        { text: "Vazgeç", style: "cancel" },
        { text: "Sil", style: "destructive", onPress: () => { void removeTrip(trip.id); } },
      ]
    );
  }

  async function removeActivity(tripId: number, activityId: string) {
    if (deletingActivityId !== null) return;
    const trip = trips.find((item) => item.id === tripId);
    if (!trip) return;

    const updatedStops = trip.stops.filter((stop) => stop.id !== activityId);
    if (updatedStops.length === trip.stops.length) return;

    setDeletingActivityId(activityId);
    try {
      const updatedTrips = trips.map((item) =>
        item.id === tripId ? { ...item, stops: updatedStops } : item);
      await persistAccountTrips(updatedTrips);
    } catch (error) {
      console.error("Could not delete the activity from the local database.", error);
      Alert.alert("Program silinemedi", errorMessage(error));
    } finally {
      setDeletingActivityId(null);
    }
  }

  function confirmDeleteActivity(trip: Trip, stop: Stop) {
    Alert.alert(
      `"${stop.title}" silinsin mi?`,
      "Bu program maddesi kalıcı olarak silinecek.",
      [
        { text: "Vazgeç", style: "cancel" },
        { text: "Sil", style: "destructive", onPress: () => { void removeActivity(trip.id, stop.id); } },
      ]
    );
  }

  function handleIOSDateChange(event: DateTimePickerEvent, selectedDate?: Date) {
    if (event.type === "dismissed") {
      setDatePickerTarget(null);
      return;
    }

    if (selectedDate && datePickerTarget) updateDate(datePickerTarget, selectedDate);
  }

  if (!authReady) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <View style={styles.authCentered}>
          <ActivityIndicator color="#586C50" />
        </View>
      </SafeAreaView>
    );
  }

  if (!isSupabaseConfigured || !supabase) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <View style={styles.authScreen}>
          <Text style={styles.authTitle}>Pocket Trip</Text>
          <Text style={styles.authSubtitle}>{t("authConfigMissing")}</Text>
          <Text style={styles.authConfigText}>EXPO_PUBLIC_SUPABASE_URL{"\n"}EXPO_PUBLIC_SUPABASE_ANON_KEY</Text>
          <TouchableOpacity
            style={styles.languageButton}
            onPress={() => changeLanguage(language === "tr" ? "en" : "tr")}
          >
            <Text style={styles.languageText}>{language === "tr" ? "EN" : "TR"}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!authUser) {
    const isSignUp = authMode === "signUp";
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <ScrollView contentContainerStyle={styles.authScreen} keyboardShouldPersistTaps="handled">
          <View style={styles.authTopRow}>
            <Text style={styles.authBrand}>Pocket Trip ✦</Text>
            <TouchableOpacity
              style={styles.languageButton}
              onPress={() => changeLanguage(language === "tr" ? "en" : "tr")}
            >
              <Text style={styles.languageText}>{language === "tr" ? "EN" : "TR"}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.authFormCard}>
            <View style={styles.authUserBadge}>
              <Text style={styles.authUserIcon}>👤</Text>
            </View>
            <Text style={styles.authTitle}>{t("authGreeting")}</Text>
            <Text style={styles.authSubtitle}>{t("authSubtitle")}</Text>
            {isSignUp && (
              <TextInput
                style={styles.input}
                placeholder={t("username")}
                placeholderTextColor="#A6A39E"
                value={authUsername}
                onChangeText={setAuthUsername}
                autoCapitalize="none"
                textContentType="username"
              />
            )}
            <TextInput
              style={styles.input}
              placeholder={t("email")}
              placeholderTextColor="#A6A39E"
              value={authEmail}
              onChangeText={setAuthEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              textContentType="emailAddress"
            />
            <TextInput
              style={styles.input}
              placeholder={t("password")}
              placeholderTextColor="#A6A39E"
              value={authPassword}
              onChangeText={setAuthPassword}
              autoCapitalize="none"
              secureTextEntry
              textContentType={isSignUp ? "newPassword" : "password"}
            />
            {authError && <Text style={styles.authError}>{authError}</Text>}
            <TouchableOpacity
              style={[styles.createButton, authBusy && styles.disabledButton]}
              onPress={() => { void submitAuthentication(); }}
              disabled={authBusy}
              activeOpacity={0.8}
            >
              {authBusy
                ? <ActivityIndicator color="#FFFFFF" />
                : <Text style={styles.createButtonText}>{isSignUp ? t("createAccount") : t("signIn")}</Text>}
            </TouchableOpacity>
            {!isSignUp && (
              <TouchableOpacity style={styles.authForgotButton} onPress={() => { void sendPasswordReset(); }}>
                <Text style={styles.authSwitchText}>{t("forgotPassword")}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.authSwitchButton}
              onPress={() => {
                setAuthError(null);
                setAuthMode(isSignUp ? "signIn" : "signUp");
              }}
            >
              <Text style={styles.authSwitchText}>{isSignUp ? t("haveAccount") : t("needAccount")}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!isAccountDataReady) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <View style={styles.authScreen}>
          {isLoadingTrips ? (
            <View style={styles.authCentered}>
              <ActivityIndicator color="#586C50" />
              <Text style={styles.authSubtitle}>{t("loadingTrips")}</Text>
            </View>
          ) : (
            <>
              <Text style={styles.authTitle}>{t("syncError")}</Text>
              {loadError && <Text style={styles.authError}>{loadError}</Text>}
              <TouchableOpacity style={styles.createButton} onPress={retryAccountLoad}>
                <Text style={styles.createButtonText}>{t("retry")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelButton} onPress={() => { void signOut(); }}>
                <Text style={styles.cancelButtonText}>{t("signOut")}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }

  if (showMapPage && activeTrip) {
    return (
      <SafeAreaView style={styles.mapScreen}>
        <StatusBar style="dark" />
        <NativeStatusBar barStyle="dark-content" />
        <View style={styles.mapPageHeader}>
          <TouchableOpacity
            style={styles.mapBackButton}
            onPress={() => setShowMapPage(false)}
            activeOpacity={0.75}
          >
            <Text style={styles.budgetBackText}>‹  {t("back")}</Text>
          </TouchableOpacity>
          <Text style={styles.mapPageTitle}>{activeTrip.city}, {activeTrip.country}</Text>
          <Text style={styles.mapPageSubtitle}>{mapStops.length} {t("mapStops")}</Text>
        </View>
        {mapError ? (
          <View style={styles.mapFeedback}>
            <Text style={styles.mapErrorText}>{mapError}</Text>
            <TouchableOpacity
              style={styles.mapRetryButton}
              onPress={() => { void openTripMap(mapFocusStop ?? undefined); }}
            >
              <Text style={styles.mapRetryText}>{t("retry")}</Text>
            </TouchableOpacity>
          </View>
        ) : isLoadingMap || !mapCenter ? (
          <View style={styles.mapFeedback}>
            <ActivityIndicator color="#586C50" />
            <Text style={styles.mapLoadingText}>{t("mapLoading")}</Text>
          </View>
        ) : (
          <MapView
            ref={mapRef}
            style={styles.mapCanvas}
            initialRegion={{
              ...mapCenter,
              latitudeDelta: 0.08,
              longitudeDelta: 0.08,
            }}
            onMapReady={() => {
              if (!mapFocusStop && mapStops.length > 1) {
                mapRef.current?.fitToCoordinates(
                  mapStops.map(({ latitude, longitude }) => ({ latitude, longitude })),
                  { edgePadding: { top: 72, right: 48, bottom: 72, left: 48 }, animated: true }
                );
              }
            }}
          >
            {mapStops.map((stop, index) => (
              <Marker
                key={stop.id}
                coordinate={{ latitude: stop.latitude, longitude: stop.longitude }}
                title={`${index + 1}. ${stop.title}`}
                description={`${stop.date} · ${stop.time}${stop.detail ? ` · ${stop.detail}` : ""}`}
                pinColor="#586C50"
              />
            ))}
            {mapStops.length > 1 && (
              <Polyline
                coordinates={mapStops.map(({ latitude, longitude }) => ({ latitude, longitude }))}
                strokeColor="#586C50"
                strokeWidth={4}
              />
            )}
          </MapView>
        )}
        <View style={styles.mapCaption}>
          {mapStops.length === 0 ? (
            <Text style={styles.mapCaptionText}>{t("mapNoCoordinates")}</Text>
          ) : unmappedStopCount > 0 ? (
            <Text style={styles.mapCaptionText}>{t("mapPartialCoordinates")}</Text>
          ) : null}
          <Text style={styles.openStreetMapAttribution}>© OpenStreetMap contributors</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <NativeStatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {showBudgetPage && activeTrip ? (
          <View style={styles.budgetPage}>
            <TouchableOpacity
              style={styles.budgetBackButton}
              onPress={() => setShowBudgetPage(false)}
              activeOpacity={0.75}
            >
              <Text style={styles.budgetBackText}>‹  {t("back")}</Text>
            </TouchableOpacity>
            <View style={styles.budgetPageHeading}>
              <Text style={styles.eyebrow}>{t("budget")}</Text>
              <Text style={styles.budgetPageTitle}>{activeTrip.city}</Text>
            </View>
            <View style={styles.budgetCard}>
              <View style={styles.budgetHeader}>
                <View>
                  <Text style={styles.budgetStatLabel}>{t("totalBudget")}</Text>
                  <Text style={styles.budgetTotal}>
                    {activeTrip.budget > 0
                      ? formatMoney(activeTrip.budget, activeTrip.currency, language)
                      : t("noBudget")}
                  </Text>
                </View>
                <TouchableOpacity onPress={openBudgetForm} activeOpacity={0.75}>
                  <Text style={styles.budgetEditText}>
                    {activeTrip.budget > 0 ? t("editBudget") : t("setBudget")}
                  </Text>
                </TouchableOpacity>
              </View>
              <View style={styles.budgetStats}>
                <View style={styles.budgetStat}>
                  <Text style={styles.budgetStatLabel}>{t("spent")}</Text>
                  <Text style={styles.budgetStatValue}>
                    {formatMoney(totalExpenses, activeTrip.currency, language)}
                  </Text>
                </View>
                <View style={styles.budgetStat}>
                  <Text style={styles.budgetStatLabel}>{t("remaining")}</Text>
                  <Text style={[
                    styles.budgetStatValue,
                    activeTrip.budget > 0 && totalExpenses > activeTrip.budget && styles.overBudgetText,
                  ]}>
                    {activeTrip.budget > 0
                      ? formatMoney(activeTrip.budget - totalExpenses, activeTrip.currency, language)
                      : "—"}
                  </Text>
                </View>
              </View>
              {activeTrip.budget > 0 && (
                <View style={styles.budgetProgressTrack}>
                  <View style={[
                    styles.budgetProgressFill,
                    { width: `${budgetProgress}%` },
                    totalExpenses > activeTrip.budget && styles.budgetProgressOver,
                  ]} />
                </View>
              )}
              {Object.keys(categoryTotals).length > 0 && (
                <View style={styles.categorySummary}>
                  <Text style={styles.expenseListTitle}>{t("categoryBreakdown")}</Text>
                  {Object.entries(categoryTotals).map(([category, amount]) => (
                    <View key={category} style={styles.categorySummaryRow}>
                      <Text style={styles.categorySummaryLabel}>{getExpenseCategoryLabel(category, language)}</Text>
                      <Text style={styles.categorySummaryAmount}>
                        {formatMoney(amount, activeTrip.currency, language)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
              <View style={styles.expenseListHeader}>
                <Text style={styles.expenseListTitle}>{t("expenses")}</Text>
                <Text style={styles.expenseCount}>{activeTrip.expenses.length} {t("expenseCount")}</Text>
              </View>
              {activeTrip.expenses.length === 0 ? (
                <Text style={styles.noExpensesText}>{t("noExpenses")}</Text>
              ) : (
                [...activeTrip.expenses].reverse().map((expense) => (
                  <View key={expense.id} style={styles.expenseRow}>
                    <View style={styles.expenseInfo}>
                      <Text style={styles.expenseDescription}>{expense.description}</Text>
                      <Text style={styles.expenseMeta}>
                        {getExpenseCategoryLabel(expense.category, language)} · {formatPickerDate(fromISODate(expense.date), language)}
                      </Text>
                    </View>
                    <Text style={styles.expenseAmount}>
                      {formatMoney(expense.amount, activeTrip.currency, language)}
                    </Text>
                    <TouchableOpacity
                      style={styles.expenseDelete}
                      onPress={() => confirmDeleteExpense(expense)}
                      disabled={deletingExpenseId === expense.id}
                      accessibilityLabel={language === "tr" ? "Harcamayı sil" : "Delete expense"}
                    >
                      <Text style={styles.deleteActionText}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
              <TouchableOpacity style={styles.budgetAddButton} onPress={openExpenseForm} activeOpacity={0.8}>
                <Text style={styles.budgetAddButtonText}>{t("addExpense")}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>{t("greeting")}</Text>
            <Text style={styles.heading}>{t("hero")}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.languageButton, styles.homeLanguageButton]}
              onPress={() => changeLanguage(language === "tr" ? "en" : "tr")}
              activeOpacity={0.8}
            >
              <Text style={styles.languageText}>{language === "tr" ? "EN" : "TR"}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.accountBar}>
          <View style={styles.accountMenuAnchor}>
            <TouchableOpacity
              style={styles.avatar}
              onPress={() => setShowAccountMenu((isOpen) => !isOpen)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={language === "tr" ? "Kullanıcı menüsünü aç" : "Open user menu"}
              accessibilityState={{ expanded: showAccountMenu }}
            >
              <Text style={styles.avatarText}>👤</Text>
            </TouchableOpacity>
            {showAccountMenu && (
              <View style={styles.accountMenuPopover}>
                <Text style={styles.accountMenuName} numberOfLines={1}>
                  {String(authUser.user_metadata.username ?? authUser.email ?? "")}
                </Text>
                <TouchableOpacity
                  style={styles.accountMenuSignOut}
                  onPress={() => {
                    setShowAccountMenu(false);
                    void signOut();
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.accountMenuSignOutText}>{t("signOut")}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>{t("trips")}</Text>
          <Text style={styles.tripCount}>{trips.length} {t("tripCount")}</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tripList}>
          {trips.map((trip) => {
            const selected = trip.id === activeTripId;
            return (
              <View
                key={trip.id}
                style={[styles.tripCard, { backgroundColor: trip.color }, selected && styles.selectedTripCard]}
              >
                <TouchableOpacity
                  style={styles.tripCardBody}
                  activeOpacity={0.85}
                  onPress={() => setActiveTripId(trip.id)}
                >
                  <View style={styles.tripCardTop}>
                    <Text style={styles.tripEmoji}>{trip.emoji}</Text>
                    {selected && <View style={styles.selectedDot} />}
                  </View>
                  <Text style={styles.tripCity}>{trip.city}</Text>
                  <Text style={styles.tripCountry}>{trip.country}  ·  {getTripDuration(trip.startDate, trip.endDate)} gün</Text>
                  <Text style={styles.tripDates}>{formatTripDates(trip, language)}</Text>
                </TouchableOpacity>
                <View style={styles.tripCardActions}>
                  <TouchableOpacity onPress={() => openEditTripForm(trip)} activeOpacity={0.7}>
                    <Text style={styles.editActivityText}>{t("edit")}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => confirmDeleteTrip(trip)}
                    disabled={deletingTripId === trip.id}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.deleteActionText}>{t("delete")}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
          <TouchableOpacity style={styles.addTripCard} onPress={openNewTripForm} activeOpacity={0.75}>
            <Text style={styles.addTripIcon}>＋</Text>
            <Text style={styles.addTripText}>{t("newTrip")}</Text>
          </TouchableOpacity>
        </ScrollView>

        {isLoadingTrips && (
          <View style={styles.loadingMessage}>
            <ActivityIndicator color="#586C50" />
            <Text style={styles.messageText}>{t("loadingTrips")}</Text>
          </View>
        )}
        {loadError && (
          <View style={styles.errorMessage}>
            <Text style={styles.errorTitle}>{t("tripsLoadFailed")}</Text>
            <Text style={styles.errorCopy}>{loadError}</Text>
          </View>
        )}

        {activeTrip && (
          <TouchableOpacity
            style={styles.budgetPreviewCard}
            onPress={() => setShowBudgetPage(true)}
            activeOpacity={0.8}
          >
            <View style={styles.budgetPreviewInfo}>
              <Text style={styles.eyebrow}>{t("budget")}</Text>
              <Text style={styles.budgetPreviewTotal}>
                {activeTrip.budget > 0
                  ? formatMoney(activeTrip.budget, activeTrip.currency, language)
                  : t("noBudget")}
              </Text>
              <Text style={styles.budgetPreviewSpent}>
                {t("spent")}: {formatMoney(totalExpenses, activeTrip.currency, language)}
              </Text>
            </View>
            <View style={styles.budgetPreviewLink}>
              <Text style={styles.budgetEditText}>{t("viewBudget")}  ›</Text>
            </View>
          </TouchableOpacity>
        )}

        <View style={styles.planHeader}>
          <View>
            <Text style={styles.eyebrow}>{t("tripPlan")}</Text>
            <Text style={styles.sectionTitle}>{activeTrip ? `${activeTrip.city} ${language === "tr" ? "programı" : "plan"}` : t("dailyPlan")}</Text>
          </View>
          {activeTrip && (
            <View style={styles.planActions}>
              <TouchableOpacity style={styles.mapButton} onPress={() => { void openTripMap(); }} activeOpacity={0.8}>
                <Text style={styles.mapButtonText}>{t("map")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.suggestionButton} onPress={openPlaceSuggestions} activeOpacity={0.8}>
                <Text style={styles.suggestionButtonText}>{t("findPlaces")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.addScheduleButton} onPress={openNewActivityForm} activeOpacity={0.8}>
                <Text style={styles.addScheduleText}>{t("addManually")}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {sortedStops.length ? (
          <View style={styles.timeline}>
            {sortedStops.map((stop, index) => (
              <View key={`${stop.date}-${stop.time}-${stop.title}`} style={styles.timelineRow}>
                <View style={styles.timeColumn}>
                  <Text style={styles.stopDate}>{formatPickerDate(fromISODate(stop.date), language)}</Text>
                  <Text style={styles.stopTime}>{stop.time}</Text>
                  <View style={styles.timelineLine}>
                    <View style={[styles.timelineDot, index === 0 && styles.firstDot]} />
                  </View>
                </View>
                <View style={styles.stopCard}>
                  <View style={styles.stopCardTop}>
                    <Text style={styles.stopCategory}>{stop.category.toUpperCase()}</Text>
                    <View style={styles.activityActions}>
                      <TouchableOpacity onPress={() => { void openStopMap(stop); }} activeOpacity={0.7}>
                        <Text style={styles.mapActionText}>Harita</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => openEditActivityForm(stop)} activeOpacity={0.7}>
                        <Text style={styles.editActivityText}>{t("edit")}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => { if (activeTrip) confirmDeleteActivity(activeTrip, stop); }}
                        disabled={deletingActivityId === stop.id}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.deleteActionText}>{t("delete")}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <Text style={styles.stopTitle}>{stop.title}</Text>
                  {stop.detail.length > 0 && <Text style={styles.stopDetail}>⌖  {stop.detail}</Text>}
                </View>
              </View>
            ))}
          </View>
        ) : !isLoadingTrips && !loadError ? (
          <View style={styles.emptyPlan}>
            <Text style={styles.emptyEmoji}>🗺️</Text>
            <Text style={styles.emptyTitle}>
              {activeTrip ? t("emptyPlanTitle") : t("firstTripTitle")}
            </Text>
            <Text style={styles.emptyCopy}>
              {activeTrip ? t("emptyPlanCopy") : t("firstTripCopy")}
            </Text>
          </View>
        ) : null}

        <View style={styles.tipCard}>
          <Text style={styles.tipIcon}>✦</Text>
          <View style={styles.tipCopy}>
            <Text style={styles.tipTitle}>{t("tipTitle")}</Text>
            <Text style={styles.tipText}>{t("tipCopy")}</Text>
          </View>
        </View>
        <Text style={styles.footer}>{t("footer")}</Text>
          </>
        )}
      </ScrollView>

      <Modal transparent animationType="slide" visible={showNewTrip} onRequestClose={() => setShowNewTrip(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalCard} keyboardShouldPersistTaps="handled">
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{editingTrip ? "Gezini düzenle" : "Yeni bir gezi ✈️"}</Text>
            <Text style={styles.modalSubtitle}>
              {editingTrip ? "Gezi bilgilerini güncelle." : "Aklındaki rotayla başlayalım."}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Şehir (ör. İzmir)"
              placeholderTextColor="#A6A39E"
              value={city}
              onChangeText={setCity}
              autoCapitalize="words"
            />
            <TextInput
              style={styles.input}
              placeholder="Ülke (ör. Türkiye)"
              placeholderTextColor="#A6A39E"
              value={country}
              onChangeText={setCountry}
              autoCapitalize="words"
            />
            <Text style={styles.fieldLabel}>SEYAHAT TARİHLERİ</Text>
            <View style={styles.dateFields}>
              <TouchableOpacity style={styles.dateField} onPress={() => openDatePicker("start")}>
                <Text style={styles.dateFieldLabel}>BAŞLANGIÇ</Text>
                <Text style={styles.dateFieldValue}>{formatPickerDate(startDate, language)}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.dateField} onPress={() => openDatePicker("end")}>
                <Text style={styles.dateFieldLabel}>BİTİŞ</Text>
                <Text style={styles.dateFieldValue}>{formatPickerDate(endDate, language)}</Text>
              </TouchableOpacity>
            </View>
            {!hasValidDates && <Text style={styles.validationMessage}>Bitiş tarihi başlangıç tarihinden önce olamaz.</Text>}
            {!hasValidTripSchedule && (
              <Text style={styles.validationMessage}>
                Gezi tarihlerini değiştirmek için önce gezi programındaki tarihleri güncelle.
              </Text>
            )}
            <TouchableOpacity
              style={[styles.createButton, (!city.trim() || !country.trim() || !hasValidDates || !hasValidTripSchedule || isSavingTrip) && styles.disabledButton]}
              onPress={saveTripForm}
              disabled={!city.trim() || !country.trim() || !hasValidDates || !hasValidTripSchedule || isSavingTrip}
              activeOpacity={0.8}
            >
              {isSavingTrip
                ? <ActivityIndicator color="#FFFFFF" />
                : <Text style={styles.createButtonText}>{editingTrip ? "Değişiklikleri kaydet" : "Geziyi oluştur"}</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setShowNewTrip(false)}>
              <Text style={styles.cancelButtonText}>Vazgeç</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      <Modal transparent animationType="slide" visible={showBudgetModal} onRequestClose={() => setShowBudgetModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{t("budgetAmount")}</Text>
            <Text style={styles.modalSubtitle}>{activeTrip?.city}</Text>
            <TextInput
              style={styles.input}
              placeholder={t("budgetAmount")}
              placeholderTextColor="#A6A39E"
              value={budgetAmount}
              onChangeText={setBudgetAmount}
              keyboardType="decimal-pad"
              accessibilityLabel={t("budgetAmount")}
            />
            <Text style={styles.fieldLabel}>{t("currency")}</Text>
            <View style={styles.currencyOptions}>
              {["TRY", "EUR", "USD", "GBP"].map((currency) => (
                <TouchableOpacity
                  key={currency}
                  style={[
                    styles.currencyOption,
                    budgetCurrency === currency && styles.selectedCurrencyOption,
                    activeTrip && activeTrip.expenses.length > 0 && activeTrip.currency !== currency && styles.disabledCurrencyOption,
                  ]}
                  onPress={() => setBudgetCurrency(currency)}
                  disabled={Boolean(activeTrip && activeTrip.expenses.length > 0 && activeTrip.currency !== currency)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.currencyOptionText, budgetCurrency === currency && styles.selectedCurrencyOptionText]}>
                    {currency}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {activeTrip && activeTrip.expenses.length > 0 && (
              <Text style={styles.currencyLockedText}>{t("currencyLocked")}</Text>
            )}
            <TouchableOpacity
              style={[styles.createButton, isSavingBudget && styles.disabledButton]}
              onPress={() => { void saveBudget(); }}
              disabled={isSavingBudget}
              activeOpacity={0.8}
            >
              {isSavingBudget
                ? <ActivityIndicator color="#FFFFFF" />
                : <Text style={styles.createButtonText}>{t("saveBudget")}</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setShowBudgetModal(false)}>
              <Text style={styles.cancelButtonText}>{language === "tr" ? "Vazgeç" : "Cancel"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal transparent animationType="slide" visible={showExpenseModal} onRequestClose={() => setShowExpenseModal(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalCard} keyboardShouldPersistTaps="handled">
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{t("expenseTitle")}</Text>
            <Text style={styles.modalSubtitle}>{activeTrip?.city}</Text>
            <TextInput
              style={styles.input}
              placeholder={t("expenseAmount")}
              placeholderTextColor="#A6A39E"
              value={expenseAmount}
              onChangeText={setExpenseAmount}
              keyboardType="decimal-pad"
              accessibilityLabel={t("expenseAmount")}
            />
            <TextInput
              style={styles.input}
              placeholder={t("expenseDescription")}
              placeholderTextColor="#A6A39E"
              value={expenseDescription}
              onChangeText={setExpenseDescription}
              autoCapitalize="sentences"
              accessibilityLabel={t("expenseDescription")}
            />
            <Text style={styles.fieldLabel}>{t("expenseCategory")}</Text>
            <View style={styles.categoryOptions}>
              {expenseCategories.map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[styles.categoryOption, expenseCategory === category && styles.selectedCategoryOption]}
                  onPress={() => setExpenseCategory(category)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.categoryOptionText, expenseCategory === category && styles.selectedCategoryOptionText]}>
                    {getExpenseCategoryLabel(category, language)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.fieldLabel}>{t("expenseDate")}</Text>
            <TouchableOpacity style={styles.dateField} onPress={() => openDatePicker("expenseDate")}>
              <Text style={styles.dateFieldValue}>{formatPickerDate(expenseDate, language)}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.createButton, isSavingExpense && styles.disabledButton]}
              onPress={() => { void saveExpense(); }}
              disabled={isSavingExpense}
              activeOpacity={0.8}
            >
              {isSavingExpense
                ? <ActivityIndicator color="#FFFFFF" />
                : <Text style={styles.createButtonText}>{t("saveExpense")}</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setShowExpenseModal(false)}>
              <Text style={styles.cancelButtonText}>{language === "tr" ? "Vazgeç" : "Cancel"}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

        <Modal transparent animationType="slide" visible={showNewActivity} onRequestClose={() => setShowNewActivity(false)}>
          <View style={styles.modalBackdrop}>
            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalCard} keyboardShouldPersistTaps="handled">
              <View style={styles.modalHandle} />
              <Text style={styles.modalTitle}>{editingActivityId ? "Programı düzenle" : "Gezi programına ekle"}</Text>
              <Text style={styles.modalSubtitle}>{activeTrip?.city} için tarih, saat ve etkinlik bilgilerini gir.</Text>
              <TextInput
                style={styles.input}
                placeholder="Program (ör. Müze ziyareti)"
                placeholderTextColor="#A6A39E"
                value={activityTitle}
                onChangeText={setActivityTitle}
                autoCapitalize="sentences"
              />
              <TextInput
                style={styles.input}
                placeholder="Yer veya açıklama (isteğe bağlı)"
                placeholderTextColor="#A6A39E"
                value={activityDetail}
                onChangeText={setActivityDetail}
                autoCapitalize="sentences"
              />
              <TextInput
                style={styles.input}
                placeholder="Kategori (ör. Kültür, yemek)"
                placeholderTextColor="#A6A39E"
                value={activityCategory}
                onChangeText={setActivityCategory}
                autoCapitalize="words"
              />
              <Text style={styles.fieldLabel}>TARİH VE SAAT</Text>
              <View style={styles.dateFields}>
                <TouchableOpacity style={styles.dateField} onPress={() => openDatePicker("activityDate")}>
                  <Text style={styles.dateFieldLabel}>TARİH</Text>
                  <Text style={styles.dateFieldValue}>{formatPickerDate(activityDate, language)}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.dateField} onPress={() => openDatePicker("activityTime")}>
                  <Text style={styles.dateFieldLabel}>SAAT</Text>
                  <Text style={styles.dateFieldValue}>{activityTime}</Text>
                </TouchableOpacity>
              </View>
              {!hasValidActivityDate && (
                <Text style={styles.validationMessage}>Program tarihi gezi tarihleri içinde olmalı.</Text>
              )}
              <TouchableOpacity
                style={[styles.createButton, (!activityTitle.trim() || !hasValidActivityDate || isSavingActivity) && styles.disabledButton]}
                onPress={addActivity}
                disabled={!activityTitle.trim() || !hasValidActivityDate || isSavingActivity}
                activeOpacity={0.8}
              >
                {isSavingActivity
                  ? <ActivityIndicator color="#FFFFFF" />
                  : <Text style={styles.createButtonText}>
                      {editingActivityId ? "Değişiklikleri kaydet" : "Programa kaydet"}
                    </Text>}
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setShowNewActivity(false)}>
                <Text style={styles.cancelButtonText}>Vazgeç</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </Modal>

        <Modal transparent animationType="slide" visible={showSuggestions} onRequestClose={() => setShowSuggestions(false)}>
          <View style={styles.modalBackdrop}>
            <View style={styles.suggestionModalCard}>
              <View style={styles.modalHandle} />
              <Text style={styles.modalTitle}>{activeTrip?.city} için yer önerileri</Text>
              <Text style={styles.modalSubtitle}>Öneriler OpenStreetMap’ten alınır; tarihler ve saatler taslaktır.</Text>
              {isLoadingSuggestions && (
                <View style={styles.suggestionLoading}>
                  <ActivityIndicator color="#586C50" />
                  <Text style={styles.messageText}>Yakındaki yerler aranıyor...</Text>
                </View>
              )}
              {suggestionError && <Text style={styles.suggestionError}>{suggestionError}</Text>}
              <ScrollView style={styles.suggestionList} showsVerticalScrollIndicator={false}>
                {suggestions.map((suggestion) => {
                  const alreadyAdded = activeTrip?.stops.some((stop) =>
                    stop.title.toLocaleLowerCase("tr-TR") === suggestion.name.toLocaleLowerCase("tr-TR")) ?? false;
                  const isAdding = addingSuggestionId === suggestion.id;
                  return (
                    <View key={suggestion.id} style={styles.suggestionCard}>
                      <View style={styles.suggestionInfo}>
                        <Text style={styles.suggestionName}>{suggestion.name}</Text>
                        <Text style={styles.suggestionDetail}>{suggestion.detail}</Text>
                      </View>
                      <TouchableOpacity
                        style={[styles.suggestionAddButton, alreadyAdded && styles.suggestionAddedButton]}
                        onPress={() => addSuggestionToProgram(suggestion)}
                        disabled={alreadyAdded || addingSuggestionId !== null}
                        activeOpacity={0.8}
                      >
                        {isAdding
                          ? <ActivityIndicator size="small" color="#FFFFFF" />
                          : <Text style={styles.suggestionAddText}>{alreadyAdded ? "Eklendi" : "Ekle"}</Text>}
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </ScrollView>
              <Text style={styles.openStreetMapAttribution}>© OpenStreetMap katkıda bulunanlar</Text>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setShowSuggestions(false)}>
                <Text style={styles.cancelButtonText}>Kapat</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

      <Modal
        transparent
        animationType="fade"
        visible={datePickerTarget !== null}
        onRequestClose={() => setDatePickerTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.datePickerCard}>
            <Text style={styles.modalTitle}>
              {datePickerTarget === "start" ? "Başlangıç tarihi"
                : datePickerTarget === "end" ? "Bitiş tarihi"
                  : datePickerTarget === "activityDate" ? "Program tarihi"
                    : datePickerTarget === "expenseDate" ? t("expenseDate") : "Program saati"}
            </Text>
            {datePickerTarget && (
              <DateTimePicker
                value={datePickerTarget === "start" ? startDate
                  : datePickerTarget === "end" ? endDate
                    : datePickerTarget === "activityDate" ? activityDate
                      : datePickerTarget === "expenseDate" ? expenseDate : getActivityTimePickerValue()}
                mode={datePickerTarget === "activityTime" ? "time" : "date"}
                display="spinner"
                minimumDate={datePickerTarget === "end" ? startDate
                  : datePickerTarget === "activityDate" && activeTrip
                    ? fromISODate(activeTrip.startDate) : undefined}
                maximumDate={datePickerTarget === "activityDate" && activeTrip
                  ? fromISODate(activeTrip.endDate) : undefined}
                onChange={handleIOSDateChange}
                style={styles.iosDatePicker}
              />
            )}
            <TouchableOpacity style={styles.createButton} onPress={() => setDatePickerTarget(null)}>
              <Text style={styles.createButtonText}>Tamam</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8F7F4" },
  mapScreen: { flex: 1, backgroundColor: "#F8F7F4" },
  mapPageHeader: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 13 },
  mapBackButton: { alignSelf: "flex-start", paddingVertical: 6, paddingRight: 12, marginTop: 40, marginBottom: 7 },
  mapPageTitle: { color: "#232923", fontSize: 21, fontWeight: "700" },
  mapPageSubtitle: { color: "#74766F", fontSize: 11, marginTop: 4 },
  mapCanvas: { flex: 1 },
  mapFeedback: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  mapLoadingText: { color: "#74766F", fontSize: 12, marginTop: 11, textAlign: "center" },
  mapErrorText: { color: "#A54036", fontSize: 12, lineHeight: 18, textAlign: "center" },
  mapRetryButton: { backgroundColor: "#586C50", borderRadius: 11, paddingHorizontal: 20, paddingVertical: 11, marginTop: 15 },
  mapRetryText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  mapCaption: { backgroundColor: "#F8F7F4", paddingHorizontal: 18, paddingTop: 10, paddingBottom: 8 },
  mapCaptionText: { color: "#777970", fontSize: 10, textAlign: "center", lineHeight: 15 },
  container: { paddingHorizontal: 22, paddingTop: 16, paddingBottom: 34 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 },
  eyebrow: { color: "#8B887F", fontSize: 10, letterSpacing: 1.8, fontWeight: "700" },
  heading: { color: "#232923", fontSize: 31, lineHeight: 37, fontWeight: "700", marginTop: 9, letterSpacing: -0.8 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 7 },
  accountBar: { alignItems: "flex-end", marginTop: 2, marginBottom: 16, zIndex: 10 },
  accountMenuAnchor: { position: "relative", zIndex: 20 },
  languageButton: { height: 34, minWidth: 42, borderRadius: 17, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E1E1DA", alignItems: "center", justifyContent: "center" },
  languageText: { color: "#627558", fontSize: 11, fontWeight: "800" },
  avatar: { height: 42, width: 42, borderRadius: 21, backgroundColor: "#E3EBDD", alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#637A5A", fontSize: 22 },
  accountMenuPopover: { position: "absolute", top: 49, right: 0, width: 190, backgroundColor: "#FFFFFF", borderRadius: 14, padding: 11, borderWidth: 1, borderColor: "#EFEEE9", elevation: 8, zIndex: 30 },
  accountMenuName: { color: "#343830", fontSize: 12, fontWeight: "700", paddingHorizontal: 3, paddingVertical: 7 },
  accountMenuSignOut: { backgroundColor: "#A54036", borderRadius: 9, alignItems: "center", paddingVertical: 10, marginTop: 4 },
  accountMenuSignOutText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  sectionHeading: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  sectionTitle: { color: "#232923", fontSize: 19, fontWeight: "700", letterSpacing: -0.3 },
  tripCount: { color: "#8B887F", fontSize: 12, marginLeft: 9, marginTop: 3 },
  tripList: { paddingBottom: 8, paddingRight: 22 },
  tripCard: { width: 158, height: 180, borderRadius: 18, padding: 13, marginRight: 11, borderWidth: 1.5, borderColor: "transparent" },
  selectedTripCard: { borderColor: "#56694E" },
  tripCardBody: { flex: 1 },
  tripCardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  tripEmoji: { fontSize: 27 },
  selectedDot: { height: 8, width: 8, borderRadius: 4, backgroundColor: "#56694E" },
  tripCity: { color: "#232923", fontSize: 18, fontWeight: "700" },
  tripCountry: { color: "#696C64", fontSize: 11, marginTop: 4 },
  tripDates: { color: "#696C64", fontSize: 10, marginTop: 11 },
  tripCardActions: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "rgba(80, 90, 75, 0.12)", paddingTop: 7, marginTop: 3 },
  addTripCard: { width: 96, height: 180, borderRadius: 18, borderWidth: 1, borderColor: "#DEDCD5", borderStyle: "dashed", justifyContent: "center", alignItems: "center", backgroundColor: "#FBFAF7" },
  addTripIcon: { color: "#627558", fontSize: 27, marginBottom: 7 },
  addTripText: { color: "#6E7069", fontSize: 11, fontWeight: "600" },
  loadingMessage: { flexDirection: "row", alignItems: "center", marginTop: 12 },
  messageText: { color: "#74766F", fontSize: 12, marginLeft: 9 },
  errorMessage: { backgroundColor: "#FCE8E6", padding: 13, borderRadius: 12, marginTop: 12 },
  errorTitle: { color: "#8C352D", fontSize: 12, fontWeight: "700" },
  errorCopy: { color: "#8C352D", fontSize: 11, marginTop: 5 },
  budgetPage: { flex: 1 },
  budgetBackButton: { alignSelf: "flex-start", paddingVertical: 6, paddingRight: 12, marginTop: 40, marginBottom: 22 },
  budgetBackText: { color: "#627558", fontSize: 14, fontWeight: "700" },
  budgetPageHeading: { marginBottom: 15 },
  budgetPageTitle: { color: "#232923", fontSize: 28, fontWeight: "700", marginTop: 7 },
  budgetPreviewCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#FFFFFF", borderRadius: 17, padding: 16, marginTop: 20, borderWidth: 1, borderColor: "#EFEEE9" },
  budgetPreviewInfo: { flex: 1, paddingRight: 8 },
  budgetPreviewTotal: { color: "#292D28", fontSize: 17, fontWeight: "700", marginTop: 5 },
  budgetPreviewSpent: { color: "#74766F", fontSize: 10, marginTop: 5 },
  budgetPreviewLink: { alignItems: "flex-end", maxWidth: 120 },
  budgetCard: { backgroundColor: "#FFFFFF", borderRadius: 17, padding: 16, marginTop: 20, borderWidth: 1, borderColor: "#EFEEE9" },
  budgetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  budgetTotal: { color: "#292D28", fontSize: 21, fontWeight: "700", marginTop: 5 },
  budgetEditText: { color: "#627558", fontSize: 11, fontWeight: "700" },
  budgetStats: { flexDirection: "row", marginTop: 16 },
  budgetStat: { flex: 1 },
  budgetStatLabel: { color: "#888982", fontSize: 10 },
  budgetStatValue: { color: "#343830", fontSize: 13, fontWeight: "700", marginTop: 4 },
  overBudgetText: { color: "#A54036" },
  budgetProgressTrack: { height: 7, borderRadius: 4, backgroundColor: "#E9EDE4", marginTop: 13, overflow: "hidden" },
  budgetProgressFill: { height: "100%", borderRadius: 4, backgroundColor: "#718568" },
  budgetProgressOver: { backgroundColor: "#B44D42" },
  categorySummary: { borderTopWidth: 1, borderTopColor: "#F0EFEA", marginTop: 13, paddingTop: 8 },
  categorySummaryRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  categorySummaryLabel: { color: "#74766F", fontSize: 10 },
  categorySummaryAmount: { color: "#50534C", fontSize: 10, fontWeight: "600" },
  expenseListHeader: { flexDirection: "row", alignItems: "center", marginTop: 15, marginBottom: 5 },
  expenseListTitle: { color: "#343830", fontSize: 12, fontWeight: "700" },
  expenseCount: { color: "#888982", fontSize: 10, marginLeft: 7 },
  noExpensesText: { color: "#888982", fontSize: 10, paddingVertical: 8 },
  expenseRow: { flexDirection: "row", alignItems: "center", paddingVertical: 9, borderTopWidth: 1, borderTopColor: "#F2F1ED" },
  expenseInfo: { flex: 1, paddingRight: 8 },
  expenseDescription: { color: "#343830", fontSize: 11, fontWeight: "600" },
  expenseMeta: { color: "#888982", fontSize: 9, marginTop: 3 },
  expenseAmount: { color: "#343830", fontSize: 11, fontWeight: "700" },
  expenseDelete: { paddingHorizontal: 8, paddingVertical: 3, marginLeft: 4 },
  budgetActions: { flexDirection: "row", marginTop: 10 },
  budgetAddButton: { backgroundColor: "#586C50", borderRadius: 11, paddingHorizontal: 13, paddingVertical: 10 },
  budgetAddButtonText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  planHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 29, marginBottom: 17 },
  planActions: { flexDirection: "row", alignItems: "center" },
  mapButton: { backgroundColor: "#DDE6D8", paddingHorizontal: 9, paddingVertical: 9, borderRadius: 18, marginRight: 6 },
  mapButtonText: { color: "#52664B", fontSize: 9, fontWeight: "700" },
  suggestionButton: { backgroundColor: "#E8EAE2", paddingHorizontal: 10, paddingVertical: 9, borderRadius: 18, marginRight: 6 },
  suggestionButtonText: { color: "#5B6A53", fontSize: 9, fontWeight: "700" },
  addScheduleButton: { backgroundColor: "#586C50", paddingHorizontal: 12, paddingVertical: 9, borderRadius: 18 },
  addScheduleText: { color: "#FFFFFF", fontSize: 9, fontWeight: "700" },
  timeline: { marginBottom: 10 },
  timelineRow: { flexDirection: "row", minHeight: 100 },
  timeColumn: { width: 78, alignItems: "flex-start" },
  stopDate: { color: "#74766F", fontSize: 9, fontWeight: "600", marginBottom: 3 },
  stopTime: { color: "#74766F", fontSize: 11, fontWeight: "600", marginTop: 3 },
  timelineLine: { position: "absolute", top: 39, bottom: 0, left: 4, width: 1, backgroundColor: "#DDDCD5" },
  timelineDot: { position: "absolute", top: 0, left: -3, width: 7, height: 7, borderRadius: 4, backgroundColor: "#B8B9AE" },
  firstDot: { backgroundColor: "#667B5D", width: 9, height: 9, borderRadius: 5, left: -4 },
  stopCard: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 12, borderWidth: 1, borderColor: "#EFEEE9" },
  stopCardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 5 },
  activityActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  stopCategory: { color: "#8A907F", fontSize: 8, fontWeight: "700", letterSpacing: 1.1 },
  editActivityText: { color: "#627558", fontSize: 10, fontWeight: "600" },
  mapActionText: { color: "#52664B", fontSize: 10, fontWeight: "600" },
  deleteActionText: { color: "#A54036", fontSize: 10, fontWeight: "600" },
  stopTitle: { color: "#292D28", fontSize: 14, fontWeight: "700" },
  stopDetail: { color: "#888982", fontSize: 10, marginTop: 6 },
  emptyPlan: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 21, alignItems: "center", borderWidth: 1, borderColor: "#EFEEE9", marginBottom: 12 },
  emptyEmoji: { fontSize: 28, marginBottom: 10 },
  emptyTitle: { color: "#343830", fontSize: 14, fontWeight: "700", textAlign: "center" },
  emptyCopy: { color: "#888982", fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 6 },
  tipCard: { flexDirection: "row", alignItems: "flex-start", backgroundColor: "#E9EDE4", padding: 15, borderRadius: 15, marginTop: 4 },
  tipIcon: { color: "#64795A", fontSize: 16, marginRight: 11, marginTop: 1 },
  tipCopy: { flex: 1 },
  tipTitle: { color: "#45513F", fontSize: 12, fontWeight: "700", marginBottom: 4 },
  tipText: { color: "#687063", fontSize: 10, lineHeight: 15 },
  footer: { color: "#A09F97", fontSize: 8, textAlign: "center", letterSpacing: 2, marginTop: 27 },
  modalBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(27, 31, 26, 0.38)" },
  modalScroll: { flexGrow: 0, maxHeight: "92%" },
  modalCard: { backgroundColor: "#F8F7F4", borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },
  modalHandle: { width: 38, height: 4, borderRadius: 2, backgroundColor: "#D7D5CE", alignSelf: "center", marginBottom: 21 },
  modalTitle: { color: "#232923", fontSize: 23, fontWeight: "700" },
  modalSubtitle: { color: "#85857E", fontSize: 13, marginTop: 6, marginBottom: 20 },
  input: { height: 49, borderRadius: 12, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E8E6DF", paddingHorizontal: 14, color: "#292D28", fontSize: 14, marginBottom: 11 },
  fieldLabel: { color: "#8B887F", fontSize: 9, letterSpacing: 1.2, fontWeight: "700", marginTop: 5, marginBottom: 8 },
  dateFields: { flexDirection: "row", marginBottom: 13 },
  dateField: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 12, borderWidth: 1, borderColor: "#E8E6DF", padding: 11, marginRight: 8 },
  dateFieldLabel: { color: "#8B887F", fontSize: 8, letterSpacing: 0.9, fontWeight: "700", marginBottom: 5 },
  dateFieldValue: { color: "#343830", fontSize: 12, fontWeight: "600" },
  currencyOptions: { flexDirection: "row", gap: 8, marginBottom: 12 },
  currencyOption: { flex: 1, borderRadius: 10, borderWidth: 1, borderColor: "#E8E6DF", backgroundColor: "#FFFFFF", paddingVertical: 10, alignItems: "center" },
  selectedCurrencyOption: { borderColor: "#586C50", backgroundColor: "#E9EDE4" },
  disabledCurrencyOption: { opacity: 0.4 },
  currencyOptionText: { color: "#777970", fontSize: 11, fontWeight: "600" },
  selectedCurrencyOptionText: { color: "#52664B" },
  currencyLockedText: { color: "#888982", fontSize: 10, lineHeight: 15, marginBottom: 8 },
  categoryOptions: { flexDirection: "row", flexWrap: "wrap", marginBottom: 11 },
  categoryOption: { borderRadius: 14, borderWidth: 1, borderColor: "#E8E6DF", backgroundColor: "#FFFFFF", paddingHorizontal: 10, paddingVertical: 8, marginRight: 7, marginBottom: 7 },
  selectedCategoryOption: { borderColor: "#586C50", backgroundColor: "#E9EDE4" },
  categoryOptionText: { color: "#777970", fontSize: 10, fontWeight: "600" },
  selectedCategoryOptionText: { color: "#52664B" },
  validationMessage: { color: "#A54036", fontSize: 11, marginBottom: 9 },
  createButton: { backgroundColor: "#586C50", borderRadius: 13, height: 50, alignItems: "center", justifyContent: "center", marginTop: 5 },
  disabledButton: { backgroundColor: "#A8B1A2" },
  createButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  cancelButton: { alignItems: "center", paddingVertical: 13 },
  cancelButtonText: { color: "#777970", fontSize: 13, fontWeight: "600" },
  datePickerCard: { backgroundColor: "#F8F7F4", borderRadius: 24, paddingHorizontal: 22, paddingTop: 20, paddingBottom: 24, margin: 20 },
  iosDatePicker: { height: 190, marginVertical: 8 },
  suggestionModalCard: { backgroundColor: "#F8F7F4", borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 22, paddingTop: 12, paddingBottom: 18, maxHeight: "88%" },
  suggestionLoading: { flexDirection: "row", alignItems: "center", paddingVertical: 20 },
  suggestionError: { color: "#A54036", fontSize: 12, lineHeight: 18, marginVertical: 12 },
  suggestionList: { flexGrow: 0, maxHeight: 380, marginTop: 8 },
  suggestionCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#EFEEE9", borderRadius: 13, padding: 12, marginBottom: 9 },
  suggestionInfo: { flex: 1, paddingRight: 10 },
  suggestionName: { color: "#292D28", fontSize: 13, fontWeight: "700" },
  suggestionDetail: { color: "#888982", fontSize: 10, marginTop: 4 },
  suggestionAddButton: { backgroundColor: "#586C50", borderRadius: 12, minWidth: 56, height: 34, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  suggestionAddedButton: { backgroundColor: "#A8B1A2" },
  suggestionAddText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  openStreetMapAttribution: { color: "#898A83", fontSize: 9, textAlign: "center", marginTop: 7 },
  authCentered: { flex: 1, alignItems: "center", justifyContent: "center" },
  authScreen: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 26, paddingVertical: 28 },
  authTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 36 },
  homeLanguageButton: { transform: [{ translateY: 40 }] },
  authBrand: { color: "#52664B", fontSize: 14, fontWeight: "800" },
  authFormCard: { backgroundColor: "#FFFFFF", borderRadius: 24, padding: 22, borderWidth: 1, borderColor: "#EFEEE9", elevation: 3 },
  authUserBadge: { height: 78, width: 78, borderRadius: 39, backgroundColor: "#E3EBDD", alignItems: "center", justifyContent: "center", alignSelf: "center", marginBottom: 17 },
  authUserIcon: { fontSize: 39 },
  authTitle: { color: "#232923", fontSize: 26, lineHeight: 32, fontWeight: "700", textAlign: "center", marginBottom: 8 },
  authSubtitle: { color: "#777970", fontSize: 13, lineHeight: 19, textAlign: "center", marginBottom: 24 },
  authError: { color: "#A54036", fontSize: 12, lineHeight: 18, marginBottom: 10 },
  authSwitchButton: { alignItems: "center", paddingVertical: 17 },
  authForgotButton: { alignItems: "center", paddingVertical: 10 },
  authSwitchText: { color: "#627558", fontSize: 12, fontWeight: "600", textAlign: "center" },
  authConfigText: { color: "#586C50", fontSize: 12, lineHeight: 20, fontWeight: "600", marginVertical: 20 },
});
