export const DEFAULT_EXPENSE_CATEGORIES = [
  "Flights",
  "Train & Bus",
  "Local Transportation",
  "Car Rentals",
  "Accommodation",
  "Food & Dining",
  "Groceries",
  "Tours & Activities",
  "Sightseeing & Tickets",
  "Entertainment",
  "Shopping & Souvenirs",
  "Travel Insurance",
  "Visa & Passport",
  "SIM & Communication",
  "Fuel, Tolls & Parking",
  "Tips & Gratuities",
  "Emergency",
  "Miscellaneous",
] as const;

export const DEFAULT_PACKING_CATEGORIES = [
  "Travel Documents",
  "Electronics",
  "Clothing",
  "Footwear",
  "Toiletries",
  "Medicines and Essentials",
  "Accessories",
] as const;

export const DEFAULT_CHECKLIST_SECTIONS = [
  "When You Book",
  "One Month Before Departure",
  "One Week Before Departure",
  "One Day Before Departure",
  "Departure Day",
  "During the Trip",
  "After Returning",
  "Custom",
] as const;

export const DEFAULT_CHECKLIST_SUGGESTIONS = [
  { title: "Check passport validity", category: "When You Book", relativeDays: 60 },
  { title: "Book flights", category: "When You Book", relativeDays: 45 },
  { title: "Confirm accommodation", category: "When You Book", relativeDays: 45 },
  { title: "Arrange travel insurance", category: "One Month Before Departure", relativeDays: 30 },
  { title: "Apply for visas", category: "One Month Before Departure", relativeDays: 30 },
  { title: "Arrange airport transfers", category: "One Week Before Departure", relativeDays: 7 },
  { title: "Prepare travel documents", category: "One Week Before Departure", relativeDays: 7 },
  { title: "Charge electronic devices", category: "One Day Before Departure", relativeDays: 1 },
  { title: "Check luggage", category: "One Day Before Departure", relativeDays: 1 },
  { title: "Complete online check-in", category: "Departure Day", relativeDays: 0 },
] as const;

export const TRIP_TYPES = [
  { value: "solo", label: "Solo" },
  { value: "couple", label: "Couple" },
  { value: "family", label: "Family" },
  { value: "friends", label: "Friends" },
  { value: "business", label: "Business" },
  { value: "road_trip", label: "Road trip" },
  { value: "weekend", label: "Weekend trip" },
  { value: "international", label: "International" },
  { value: "other", label: "Other" },
] as const;

export const TRIP_STATUSES = [
  { value: "planning", label: "Planning" },
  { value: "upcoming", label: "Upcoming" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
] as const;

export const BOOKING_CATEGORIES = [
  { value: "flights", label: "Flights" },
  { value: "trains", label: "Trains" },
  { value: "buses", label: "Buses" },
  { value: "car_rentals", label: "Car Rentals" },
  { value: "accommodation", label: "Accommodation" },
  { value: "tours_activities", label: "Tours & Activities" },
  { value: "restaurants", label: "Restaurants" },
  { value: "attractions", label: "Attractions" },
  { value: "cruises_ferries", label: "Cruises & Ferries" },
  { value: "other", label: "Other Reservations" },
] as const;

export const BOOKING_STATUSES = [
  { value: "researching", label: "Researching" },
  { value: "planned", label: "Planned" },
  { value: "reserved", label: "Reserved" },
  { value: "booked", label: "Booked" },
  { value: "partially_paid", label: "Partially Paid" },
  { value: "paid", label: "Paid" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
] as const;

export const SUPPORTED_CURRENCIES = [
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "CAD", name: "Canadian Dollar", symbol: "CA$" },
  { code: "AUD", name: "Australian Dollar", symbol: "A$" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥" },
  { code: "CHF", name: "Swiss Franc", symbol: "CHF" },
  { code: "MXN", name: "Mexican Peso", symbol: "MX$" },
  { code: "INR", name: "Indian Rupee", symbol: "₹" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$" },
  { code: "THB", name: "Thai Baht", symbol: "฿" },
  { code: "NZD", name: "New Zealand Dollar", symbol: "NZ$" },
  { code: "KRW", name: "South Korean Won", symbol: "₩" },
  { code: "AED", name: "UAE Dirham", symbol: "AED" },
] as const;

export const TRAVEL_PREFERENCES = [
  "Solo travel",
  "Couple travel",
  "Family travel",
  "Friends' trips",
  "Business travel",
  "Adventure travel",
  "International travel",
  "Weekend getaways",
] as const;
