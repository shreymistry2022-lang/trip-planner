import { addDays, format } from "date-fns";
import { IS_DEMO_MODE, isDemoLimitReached, consumeDemoChange } from "@/lib/demo-mode";
import type {
  Profile,
  TravellerProfile,
  Trip,
  TripDestination,
  TripMember,
  MonthlyTravelBudget,
  TripBudget,
  Booking,
  Expense,
  ExpensePayment,
  ExpenseShare,
  Settlement,
  ItineraryItem,
  TravelBag,
  PackingItem,
  ChecklistTask,
  TravelGoal,
  TravelDocument,
  NotificationItem,
  ActivityLog,
} from "@/types/database";

export interface LocalStoreData {
  profile: Profile;
  travellers: TravellerProfile[];
  trips: Trip[];
  destinations: TripDestination[];
  tripMembers: TripMember[];
  monthlyBudgets: MonthlyTravelBudget[];
  tripBudgets: TripBudget[];
  bookings: Booking[];
  expenses: Expense[];
  expensePayments: ExpensePayment[];
  expenseShares: ExpenseShare[];
  settlements: Settlement[];
  itineraries: ItineraryItem[];
  bags: TravelBag[];
  packingItems: PackingItem[];
  checklistTasks: ChecklistTask[];
  goals: TravelGoal[];
  documents: TravelDocument[];
  notifications: NotificationItem[];
  activityLogs: ActivityLog[];
}

const STORAGE_KEY = "trip_planner_local_store_v1";
export const LOCAL_USER_ID = "local-user";

export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getDefaultStore(): LocalStoreData {
  const now = new Date().toISOString();
  return {
    profile: {
      id: LOCAL_USER_ID,
      full_name: "Traveller",
      avatar_url: null,
      country: "United States",
      default_currency: "USD",
      timezone: "America/New_York",
      travel_preferences: [],
      onboarding_completed: true,
      dashboard_layout: { hiddenWidgets: [] },
      created_at: now,
      updated_at: now,
    },
    travellers: [
      {
        id: "traveller-self",
        user_id: LOCAL_USER_ID,
        name: "Me",
        avatar_url: null,
        email: null,
        phone: null,
        relationship: "Self",
        group_label: null,
        notes: null,
        is_self: true,
        created_at: now,
        updated_at: now,
      },
    ],
    trips: [],
    destinations: [],
    tripMembers: [],
    monthlyBudgets: [],
    tripBudgets: [],
    bookings: [],
    expenses: [],
    expensePayments: [],
    expenseShares: [],
    settlements: [],
    itineraries: [],
    bags: [],
    packingItems: [],
    checklistTasks: [],
    goals: [],
    documents: [],
    notifications: [],
    activityLogs: [],
  };
}

export function loadStore(): LocalStoreData {
  if (typeof window === "undefined") return getDefaultStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const def = getDefaultStore();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(def));
      return def;
    }
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    return {
      ...getDefaultStore(),
      ...parsed,
      profile: {
        ...getDefaultStore().profile,
        ...(parsed.profile || {}),
      },
    };
  } catch {
    return getDefaultStore();
  }
}

export function saveStore(data: LocalStoreData): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function updateStore(
  updater: (prev: LocalStoreData) => LocalStoreData,
  options?: { skipDemoCount?: boolean }
): LocalStoreData {
  const current = loadStore();
  if (IS_DEMO_MODE && !options?.skipDemoCount) {
    if (isDemoLimitReached()) {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tp-demo-limit-modal"));
      }
      return current;
    }
    consumeDemoChange();
  }
  const next = updater(current);
  saveStore(next);
  return next;
}

export function clearStore(): LocalStoreData {
  const def = getDefaultStore();
  saveStore(def);
  return def;
}

export function appendActivity(
  store: LocalStoreData,
  summary: string,
  entityType: string,
  tripId: string | null = null,
  action: string = "updated"
): LocalStoreData {
  const log: ActivityLog = {
    id: createId(),
    user_id: LOCAL_USER_ID,
    trip_id: tripId,
    action,
    entity_type: entityType,
    entity_id: null,
    summary,
    created_at: new Date().toISOString(),
  };
  return {
    ...store,
    activityLogs: [log, ...store.activityLogs].slice(0, 50),
  };
}

export function seedDemoTripInStore(): string {
  const store = loadStore();
  const currency = store.profile.default_currency || "USD";
  const now = new Date();
  const nowIso = now.toISOString();

  const existingNames = new Set(store.trips.map((t) => t.name));
  const hasAllThree =
    existingNames.has("Sample Demo: Amalfi & Rome Escape") &&
    existingNames.has("Sample Demo: Kyoto & Tokyo Spring") &&
    existingNames.has("Sample Demo: Swiss Alps Retreat");
  if (hasAllThree) {
    return store.trips.find((t) => t.is_demo)?.id || store.trips[0].id;
  }

  const start = addDays(now, 35);
  const end = addDays(start, 6);
  const startStr = format(start, "yyyy-MM-dd");
  const endStr = format(end, "yyyy-MM-dd");
  const tripId = createId();

  const trip2Id = createId();
  const t2Start = addDays(now, 95);
  const t2End = addDays(t2Start, 9);
  const t2StartStr = format(t2Start, "yyyy-MM-dd");
  const t2EndStr = format(t2End, "yyyy-MM-dd");

  const trip3Id = createId();
  const t3Start = addDays(now, -45);
  const t3End = addDays(t3Start, 5);
  const t3StartStr = format(t3Start, "yyyy-MM-dd");
  const t3EndStr = format(t3End, "yyyy-MM-dd");

  const selfTraveller =
    store.travellers.find((t) => t.is_self) || store.travellers[0];
  let partner = store.travellers.find((t) => t.name === "Jordan (Demo)");
  const extraTravellers: TravellerProfile[] = [];

  if (!partner) {
    partner = {
      id: createId(),
      user_id: LOCAL_USER_ID,
      name: "Jordan (Demo)",
      avatar_url: null,
      email: null,
      phone: null,
      relationship: "Partner",
      group_label: null,
      notes: null,
      is_self: false,
      created_at: nowIso,
      updated_at: nowIso,
    };
    extraTravellers.push(partner);
  }

  const trip: Trip = {
    id: tripId,
    user_id: LOCAL_USER_ID,
    name: "Sample Demo: Amalfi & Rome Escape",
    trip_type: "couple",
    status: "upcoming",
    main_destination: "Italy",
    start_date: startStr,
    end_date: endStr,
    traveller_count: 2,
    currency,
    estimated_budget: 4500,
    cover_image_url:
      "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1000&q=80",
    description:
      "Sample demonstration trip showing destinations, bookings, split expenses, packing lists, and daily itinerary.",
    notes: "Labelled sample demo data stored locally in your browser.",
    is_demo: true,
    archived_at: null,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const trip2: Trip = {
    id: trip2Id,
    user_id: LOCAL_USER_ID,
    name: "Sample Demo: Kyoto & Tokyo Spring",
    trip_type: "friends",
    status: "planning",
    main_destination: "Japan",
    start_date: t2StartStr,
    end_date: t2EndStr,
    traveller_count: 4,
    currency,
    estimated_budget: 6200,
    cover_image_url:
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=80",
    description:
      "Sample friends trip featuring cherry blossom spots, rail passes, and shared dining expenses.",
    notes: "Labelled sample demo data.",
    is_demo: true,
    archived_at: null,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const trip3: Trip = {
    id: trip3Id,
    user_id: LOCAL_USER_ID,
    name: "Sample Demo: Swiss Alps Retreat",
    trip_type: "family",
    status: "completed",
    main_destination: "Switzerland",
    start_date: t3StartStr,
    end_date: t3EndStr,
    traveller_count: 3,
    currency,
    estimated_budget: 3800,
    cover_image_url:
      "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1000&q=80",
    description:
      "Completed sample family trip to Zermatt & Zurich for Past Trips & Reports history.",
    notes: "Labelled sample demo data.",
    is_demo: true,
    archived_at: null,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const dests: TripDestination[] = [
    {
      id: createId(),
      trip_id: tripId,
      user_id: LOCAL_USER_ID,
      country: "Italy",
      city: "Rome",
      place_name: "Historic Center",
      arrival_date: startStr,
      departure_date: format(addDays(start, 3), "yyyy-MM-dd"),
      address: null,
      notes: null,
      image_url: null,
      sort_order: 0,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: createId(),
      trip_id: tripId,
      user_id: LOCAL_USER_ID,
      country: "Italy",
      city: "Positano",
      place_name: "Amalfi Coast",
      arrival_date: format(addDays(start, 3), "yyyy-MM-dd"),
      departure_date: endStr,
      address: null,
      notes: null,
      image_url: null,
      sort_order: 1,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: createId(),
      trip_id: trip2Id,
      user_id: LOCAL_USER_ID,
      country: "Japan",
      city: "Kyoto",
      place_name: "Gion & Arashiyama",
      arrival_date: t2StartStr,
      departure_date: t2EndStr,
      address: null,
      notes: null,
      image_url: null,
      sort_order: 0,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: createId(),
      trip_id: trip3Id,
      user_id: LOCAL_USER_ID,
      country: "Switzerland",
      city: "Zermatt",
      place_name: "Matterhorn Valley",
      arrival_date: t3StartStr,
      departure_date: t3EndStr,
      address: null,
      notes: null,
      image_url: null,
      sort_order: 0,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const newMembers: TripMember[] = [
    ...(selfTraveller
      ? [
          {
            id: createId(),
            trip_id: tripId,
            traveller_id: selfTraveller.id,
            user_id: LOCAL_USER_ID,
            role: "organizer",
            responsibility: "Flights & Itinerary",
            created_at: nowIso,
          },
        ]
      : []),
    {
      id: createId(),
      trip_id: tripId,
      traveller_id: partner.id,
      user_id: LOCAL_USER_ID,
      role: "traveller",
      responsibility: "Hotels & Dining",
      created_at: nowIso,
    },
  ];

  const newBookings: Booking[] = [
    {
      id: createId(),
      trip_id: tripId,
      user_id: LOCAL_USER_ID,
      category: "flights",
      status: "booked",
      title: "Roundtrip Flight JFK → FCO",
      provider: "ITA Airways",
      reference_code: "DEMO-AZ609",
      booking_url: null,
      start_datetime: `${startStr}T17:30:00Z`,
      end_datetime: null,
      location_from: "JFK",
      location_to: "FCO",
      address: null,
      total_price: 1480,
      deposit_paid: 1480,
      currency,
      travellers_text: null,
      details_json: {},
      notes: null,
      is_selected_option: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: createId(),
      trip_id: tripId,
      user_id: LOCAL_USER_ID,
      category: "accommodation",
      status: "partially_paid",
      title: "Hotel Artemide Rome",
      provider: "Direct Booking",
      reference_code: "DEMO-HTL88",
      booking_url: null,
      start_datetime: `${startStr}T15:00:00Z`,
      end_datetime: `${format(addDays(start, 3), "yyyy-MM-dd")}T11:00:00Z`,
      location_from: null,
      location_to: null,
      address: "Via Nazionale 22, Rome",
      total_price: 960,
      deposit_paid: 300,
      currency,
      travellers_text: null,
      details_json: {},
      notes: null,
      is_selected_option: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const expId = createId();
  const newExpense: Expense = {
    id: expId,
    trip_id: tripId,
    destination_id: null,
    booking_id: newBookings[0].id,
    user_id: LOCAL_USER_ID,
    title: "Roundtrip Airfare (Demo)",
    category_id: null,
    category_name: "Flights",
    expense_date: format(now, "yyyy-MM-dd"),
    original_amount: 1480,
    original_currency: currency,
    exchange_rate: 1,
    rate_source: "base",
    base_amount: 1480,
    base_currency: currency,
    description: null,
    paid_by_traveller_id: selfTraveller?.id || null,
    expense_type: "shared",
    split_method: "equal",
    payment_status: "paid",
    payment_method: "Card",
    receipt_url: null,
    notes: null,
    is_deleted: false,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const newShares: ExpenseShare[] = selfTraveller
    ? [
        {
          id: createId(),
          expense_id: expId,
          traveller_id: selfTraveller.id,
          share_amount: 740,
          share_percentage: 50,
          share_weight: 1,
          is_included: true,
        },
        {
          id: createId(),
          expense_id: expId,
          traveller_id: partner.id,
          share_amount: 740,
          share_percentage: 50,
          share_weight: 1,
          is_included: true,
        },
      ]
    : [];

  const newItineraries: ItineraryItem[] = [
    {
      id: createId(),
      trip_id: tripId,
      user_id: LOCAL_USER_ID,
      booking_id: null,
      title: "Arrive in Rome & Evening Piazza Walk",
      activity_date: startStr,
      start_time: "16:00",
      end_time: "19:30",
      destination_name: "Rome",
      address: null,
      category: "sightseeing",
      description: null,
      estimated_cost: 65,
      currency,
      participants_text: null,
      map_url: null,
      notes: null,
      image_url: null,
      is_completed: false,
      sort_order: 0,
    },
    {
      id: createId(),
      trip_id: tripId,
      user_id: LOCAL_USER_ID,
      booking_id: null,
      title: "Colosseum & Roman Forum Morning Tour",
      activity_date: format(addDays(start, 1), "yyyy-MM-dd"),
      start_time: "09:00",
      end_time: "12:30",
      destination_name: "Rome",
      address: null,
      category: "tours",
      description: null,
      estimated_cost: 120,
      currency,
      participants_text: null,
      map_url: null,
      notes: null,
      image_url: null,
      is_completed: false,
      sort_order: 0,
    },
  ];

  const bagId = createId();
  const newBag: TravelBag = {
    id: bagId,
    trip_id: tripId,
    traveller_id: selfTraveller?.id || null,
    user_id: LOCAL_USER_ID,
    name: "Carry-on Spinner",
    bag_type: "carry_on",
    color: null,
    notes: null,
  };

  const newPacking: PackingItem[] = [
    {
      id: createId(),
      trip_id: tripId,
      user_id: LOCAL_USER_ID,
      traveller_id: selfTraveller?.id || null,
      bag_id: bagId,
      category_name: "Travel Documents",
      item_name: "Passport",
      quantity: 1,
      is_packed: true,
      priority: "essential",
      notes: null,
    },
    {
      id: createId(),
      trip_id: tripId,
      user_id: LOCAL_USER_ID,
      traveller_id: selfTraveller?.id || null,
      bag_id: bagId,
      category_name: "Electronics",
      item_name: "EU Power Adapter",
      quantity: 2,
      is_packed: false,
      priority: "high",
      notes: null,
    },
  ];

  const newTasks: ChecklistTask[] = [
    {
      id: createId(),
      trip_id: tripId,
      group_id: null,
      user_id: LOCAL_USER_ID,
      assigned_traveller_id: selfTraveller?.id || null,
      booking_id: null,
      title: "Check passport validity (6+ months)",
      description: null,
      due_date: format(addDays(start, -30), "yyyy-MM-dd"),
      relative_days_before: 30,
      priority: "high",
      category: "When You Book",
      is_completed: true,
      notes: null,
    },
    {
      id: createId(),
      trip_id: tripId,
      group_id: null,
      user_id: LOCAL_USER_ID,
      assigned_traveller_id: partner.id,
      booking_id: null,
      title: "Confirm airport transfer in Rome",
      description: null,
      due_date: format(addDays(start, -7), "yyyy-MM-dd"),
      relative_days_before: 7,
      priority: "medium",
      category: "One Week Before Departure",
      is_completed: false,
      notes: null,
    },
  ];

  const nextMonthlyBudgets = [...store.monthlyBudgets];
  const curMonth = now.getMonth() + 1;
  const curYear = now.getFullYear();
  if (
    !nextMonthlyBudgets.some(
      (b) => b.budget_month === curMonth && b.budget_year === curYear
    )
  ) {
    nextMonthlyBudgets.push({
      id: createId(),
      user_id: LOCAL_USER_ID,
      budget_month: curMonth,
      budget_year: curYear,
      planned_amount: 2500,
      currency,
      is_recurring: true,
      notes: "Sample Demo Monthly Budget",
      created_at: nowIso,
      updated_at: nowIso,
    });
  }

  const nextGoals = [...store.goals];
  if (!nextGoals.some((g) => g.destination.includes("(Demo)"))) {
    nextGoals.unshift({
      id: createId(),
      user_id: LOCAL_USER_ID,
      country: "Japan",
      destination: "Kyoto & Tokyo (Demo)",
      experience: "Cherry blossoms & temples",
      description: "Sample demonstration travel goal.",
      best_time_to_visit: "March – April",
      target_year: curYear + 1,
      priority: "high",
      estimated_budget: 5000,
      saved_amount: 1850,
      currency,
      status: "saving" as unknown as TravelGoal["status"],
      inspiration_url: null,
      cover_image_url: null,
      notes: null,
      converted_trip_id: null,
      created_at: nowIso,
    });
    // Use valid status "planning"
    nextGoals[0].status = "planning";
  }

  const tripsToAdd = [trip, trip2, trip3].filter(
    (t) => !existingNames.has(t.name)
  );

  updateStore(
    (prev) =>
      appendActivity(
        {
          ...prev,
          travellers: [...prev.travellers, ...extraTravellers],
          trips: [...tripsToAdd, ...prev.trips],
          destinations: [...prev.destinations, ...dests],
          tripMembers: [...prev.tripMembers, ...newMembers],
          monthlyBudgets: nextMonthlyBudgets,
          bookings: [...prev.bookings, ...newBookings],
          expenses: [newExpense, ...prev.expenses],
          expenseShares: [...prev.expenseShares, ...newShares],
          itineraries: [...prev.itineraries, ...newItineraries],
          bags: [...prev.bags, newBag],
          packingItems: [...prev.packingItems, ...newPacking],
          checklistTasks: [...prev.checklistTasks, ...newTasks],
          goals: nextGoals,
        },
        `Loaded sample demo trip "${trip.name}"`,
        "trip",
        tripId,
        "created"
      ),
    { skipDemoCount: true }
  );

  return tripId;
}
