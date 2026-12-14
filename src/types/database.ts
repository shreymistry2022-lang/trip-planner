export type TripType =
  | "solo"
  | "couple"
  | "family"
  | "friends"
  | "business"
  | "road_trip"
  | "weekend"
  | "international"
  | "other";

export type TripStatus =
  | "planning"
  | "upcoming"
  | "ongoing"
  | "completed"
  | "cancelled";

export type BookingCategory =
  | "flights"
  | "trains"
  | "buses"
  | "car_rentals"
  | "accommodation"
  | "tours_activities"
  | "restaurants"
  | "attractions"
  | "cruises_ferries"
  | "other";

export type BookingStatus =
  | "researching"
  | "planned"
  | "reserved"
  | "booked"
  | "partially_paid"
  | "paid"
  | "completed"
  | "cancelled";

export type ExpenseType =
  | "personal"
  | "shared"
  | "family"
  | "group"
  | "business";

export type SplitMethod =
  | "equal"
  | "custom"
  | "percentage"
  | "weighted"
  | "selected";

export type PaymentStatus =
  | "unpaid"
  | "partially_paid"
  | "paid"
  | "refunded"
  | "cancelled";

export type ItineraryCategory =
  | "transportation"
  | "hotel_checkin"
  | "sightseeing"
  | "food"
  | "shopping"
  | "tours"
  | "entertainment"
  | "relaxation"
  | "other";

export type GoalStatus =
  | "dreaming"
  | "interested"
  | "planning"
  | "saved"
  | "visited"
  | "archived";

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  country: string;
  default_currency: string;
  timezone: string;
  travel_preferences: string[];
  onboarding_completed: boolean;
  dashboard_layout: { hiddenWidgets?: string[] };
  created_at: string;
  updated_at: string;
}

export interface TravellerProfile {
  id: string;
  user_id: string;
  name: string;
  avatar_url: string | null;
  email: string | null;
  phone: string | null;
  relationship: string | null;
  group_label: string | null;
  notes: string | null;
  is_self: boolean;
  created_at: string;
  updated_at: string;
}

export interface Trip {
  id: string;
  user_id: string;
  name: string;
  trip_type: TripType;
  status: TripStatus;
  main_destination: string;
  start_date: string;
  end_date: string;
  traveller_count: number;
  currency: string;
  estimated_budget: number;
  cover_image_url: string | null;
  description: string | null;
  notes: string | null;
  is_demo: boolean;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TripDestination {
  id: string;
  trip_id: string;
  user_id: string;
  country: string;
  city: string;
  place_name: string | null;
  arrival_date: string | null;
  departure_date: string | null;
  address: string | null;
  notes: string | null;
  image_url: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TripMember {
  id: string;
  trip_id: string;
  traveller_id: string;
  user_id: string;
  role: string;
  responsibility: string | null;
  created_at: string;
  traveller?: TravellerProfile;
}

export interface MonthlyTravelBudget {
  id: string;
  user_id: string;
  budget_month: number;
  budget_year: number;
  planned_amount: number;
  currency: string;
  is_recurring: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BudgetCategory {
  id: string;
  user_id: string;
  name: string;
  icon: string | null;
  color: string | null;
  is_default: boolean;
  sort_order: number;
}

export interface TripBudget {
  id: string;
  trip_id: string;
  user_id: string;
  category_id: string | null;
  category_name: string;
  planned_amount: number;
  notes: string | null;
}

export interface Booking {
  id: string;
  trip_id: string;
  user_id: string;
  category: BookingCategory;
  status: BookingStatus;
  title: string;
  provider: string | null;
  reference_code: string | null;
  booking_url: string | null;
  start_datetime: string | null;
  end_datetime: string | null;
  location_from: string | null;
  location_to: string | null;
  address: string | null;
  total_price: number;
  deposit_paid: number;
  currency: string;
  travellers_text: string | null;
  details_json: Record<string, string | number | boolean | null>;
  notes: string | null;
  is_selected_option: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookingPayment {
  id: string;
  booking_id: string;
  user_id: string;
  amount: number;
  currency: string;
  payment_date: string;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
}

export interface Expense {
  id: string;
  trip_id: string;
  destination_id: string | null;
  booking_id: string | null;
  user_id: string;
  title: string;
  category_id: string | null;
  category_name: string;
  expense_date: string;
  original_amount: number;
  original_currency: string;
  exchange_rate: number;
  rate_source: string;
  base_amount: number;
  base_currency: string;
  description: string | null;
  paid_by_traveller_id: string | null;
  expense_type: ExpenseType;
  split_method: SplitMethod;
  payment_status: PaymentStatus;
  payment_method: string | null;
  receipt_url: string | null;
  notes: string | null;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface ExpensePayment {
  id: string;
  expense_id: string;
  user_id: string;
  amount: number;
  currency: string;
  payment_date: string;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
}

export interface ExpenseShare {
  id: string;
  expense_id: string;
  traveller_id: string;
  share_amount: number;
  share_percentage: number;
  share_weight: number;
  is_included: boolean;
}

export interface Settlement {
  id: string;
  trip_id: string;
  user_id: string;
  from_traveller_id: string;
  to_traveller_id: string;
  amount: number;
  currency: string;
  settlement_date: string;
  status: "pending" | "paid";
  notes: string | null;
  created_at: string;
}

export interface ItineraryItem {
  id: string;
  trip_id: string;
  user_id: string;
  booking_id: string | null;
  title: string;
  activity_date: string;
  start_time: string | null;
  end_time: string | null;
  destination_name: string | null;
  address: string | null;
  category: ItineraryCategory;
  description: string | null;
  estimated_cost: number;
  currency: string;
  participants_text: string | null;
  map_url: string | null;
  notes: string | null;
  image_url: string | null;
  is_completed: boolean;
  sort_order: number;
}

export interface TravelBag {
  id: string;
  trip_id: string;
  traveller_id: string | null;
  user_id: string;
  name: string;
  bag_type: string;
  color: string | null;
  notes: string | null;
}

export interface PackingItem {
  id: string;
  trip_id: string;
  user_id: string;
  traveller_id: string | null;
  bag_id: string | null;
  category_name: string;
  item_name: string;
  quantity: number;
  is_packed: boolean;
  priority: "low" | "medium" | "high" | "essential";
  notes: string | null;
}

export interface ChecklistTask {
  id: string;
  trip_id: string;
  group_id: string | null;
  user_id: string;
  assigned_traveller_id: string | null;
  booking_id: string | null;
  title: string;
  description: string | null;
  due_date: string | null;
  relative_days_before: number | null;
  priority: "low" | "medium" | "high";
  category: string;
  is_completed: boolean;
  notes: string | null;
}

export interface TravelGoal {
  id: string;
  user_id: string;
  country: string;
  destination: string;
  experience: string | null;
  description: string | null;
  best_time_to_visit: string | null;
  target_year: number | null;
  priority: "low" | "medium" | "high";
  estimated_budget: number;
  saved_amount: number;
  currency: string;
  status: GoalStatus;
  inspiration_url: string | null;
  cover_image_url: string | null;
  notes: string | null;
  converted_trip_id: string | null;
  created_at: string;
}

export interface TravelDocument {
  id: string;
  user_id: string;
  trip_id: string | null;
  booking_id: string | null;
  expense_id: string | null;
  title: string;
  category:
    | "flight"
    | "hotel"
    | "train"
    | "insurance"
    | "itinerary"
    | "voucher"
    | "receipt"
    | "guide"
    | "other";
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string | null;
  notes: string | null;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  trip_id: string | null;
  type: string;
  title: string;
  message: string;
  link_url: string | null;
  is_read: boolean;
  due_at: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  trip_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  created_at: string;
}
