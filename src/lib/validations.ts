import { z } from "zod";

export const tripSchema = z
  .object({
    name: z.string().min(1, "Trip name is required").max(120),
    trip_type: z.enum([
      "solo",
      "couple",
      "family",
      "friends",
      "business",
      "road_trip",
      "weekend",
      "international",
      "other",
    ]),
    status: z.enum([
      "planning",
      "upcoming",
      "ongoing",
      "completed",
      "cancelled",
    ]),
    main_destination: z.string().min(1, "Main destination is required").max(120),
    start_date: z.string().min(1, "Start date is required"),
    end_date: z.string().min(1, "End date is required"),
    traveller_count: z.coerce.number().int().min(1, "At least 1 traveller"),
    currency: z.string().min(3).max(5).default("USD"),
    estimated_budget: z.coerce.number().min(0, "Budget cannot be negative"),
    cover_image_url: z.string().optional().nullable(),
    description: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
  })
  .refine((data) => data.end_date >= data.start_date, {
    message: "End date must be on or after start date",
    path: ["end_date"],
  });

export const destinationSchema = z.object({
  country: z.string().min(1, "Country is required"),
  city: z.string().optional().default(""),
  place_name: z.string().optional().nullable(),
  arrival_date: z.string().optional().nullable(),
  departure_date: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  image_url: z.string().optional().nullable(),
});

export const travellerSchema = z.object({
  name: z.string().min(1, "Traveller name is required").max(100),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().optional().nullable(),
  relationship: z.string().optional().nullable(),
  group_label: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const monthlyBudgetSchema = z.object({
  budget_month: z.coerce.number().int().min(1).max(12),
  budget_year: z.coerce.number().int().min(2000).max(2100),
  planned_amount: z.coerce.number().min(0, "Amount must be 0 or greater"),
  currency: z.string().min(3).max(5).default("USD"),
  is_recurring: z.boolean().default(false),
  notes: z.string().optional().nullable(),
});

export const expenseSchema = z.object({
  title: z.string().min(1, "Expense title is required").max(150),
  trip_id: z.string().uuid("Select a trip"),
  destination_id: z.string().uuid().optional().nullable(),
  booking_id: z.string().uuid().optional().nullable(),
  category_name: z.string().min(1, "Category is required"),
  expense_date: z.string().min(1, "Date is required"),
  original_amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  original_currency: z.string().min(3).max(5).default("USD"),
  exchange_rate: z.coerce.number().positive("Exchange rate must be positive").default(1),
  rate_source: z.string().default("base"),
  base_currency: z.string().min(3).max(5).default("USD"),
  description: z.string().optional().nullable(),
  paid_by_traveller_id: z.string().uuid().optional().nullable(),
  expense_type: z.enum(["personal", "shared", "family", "group", "business"]),
  split_method: z.enum(["equal", "custom", "percentage", "weighted", "selected"]),
  payment_status: z.enum([
    "unpaid",
    "partially_paid",
    "paid",
    "refunded",
    "cancelled",
  ]),
  payment_method: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const bookingSchema = z.object({
  trip_id: z.string().uuid("Select a trip"),
  category: z.enum([
    "flights",
    "trains",
    "buses",
    "car_rentals",
    "accommodation",
    "tours_activities",
    "restaurants",
    "attractions",
    "cruises_ferries",
    "other",
  ]),
  status: z.enum([
    "researching",
    "planned",
    "reserved",
    "booked",
    "partially_paid",
    "paid",
    "completed",
    "cancelled",
  ]),
  title: z.string().min(1, "Booking title is required"),
  provider: z.string().optional().nullable(),
  reference_code: z.string().optional().nullable(),
  booking_url: z.string().optional().nullable(),
  start_datetime: z.string().optional().nullable(),
  end_datetime: z.string().optional().nullable(),
  location_from: z.string().optional().nullable(),
  location_to: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  total_price: z.coerce.number().min(0).default(0),
  deposit_paid: z.coerce.number().min(0).default(0),
  currency: z.string().min(3).max(5).default("USD"),
  travellers_text: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const travelGoalSchema = z.object({
  country: z.string().min(1, "Country is required"),
  destination: z.string().min(1, "Destination is required"),
  experience: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  best_time_to_visit: z.string().optional().nullable(),
  target_year: z.coerce.number().int().min(2024).max(2100).optional().nullable(),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  estimated_budget: z.coerce.number().min(0).default(0),
  saved_amount: z.coerce.number().min(0).default(0),
  currency: z.string().min(3).max(5).default("USD"),
  status: z
    .enum(["dreaming", "interested", "planning", "saved", "visited", "archived"])
    .default("dreaming"),
  inspiration_url: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});
