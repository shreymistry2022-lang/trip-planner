import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, format } from "date-fns";

/**
 * Loads a clearly labelled Sample Demo Trip for onboarding exploration.
 * Marked with `is_demo = true` so users can easily distinguish or delete it.
 */
export async function loadSampleDemoTrip(
  supabase: SupabaseClient,
  userId: string,
  currency: string = "USD"
): Promise<string> {
  const start = addDays(new Date(), 35);
  const end = addDays(start, 6);
  const startStr = format(start, "yyyy-MM-dd");
  const endStr = format(end, "yyyy-MM-dd");

  const { data: trip, error: tripError } = await supabase
    .from("trips")
    .insert({
      user_id: userId,
      name: "Sample Demo: Amalfi & Rome Escape",
      trip_type: "couple",
      status: "upcoming",
      main_destination: "Italy",
      start_date: startStr,
      end_date: endStr,
      traveller_count: 2,
      currency,
      estimated_budget: 4500,
      description:
        "Sample demonstration trip showing destinations, bookings, split expenses, packing lists, and daily itinerary.",
      notes: "This is clearly labelled sample demo data. You can edit or delete it anytime.",
      is_demo: true,
    })
    .select("id")
    .single();

  if (tripError || !trip) {
    throw new Error(tripError?.message || "Failed to create sample trip");
  }

  // Destinations
  await supabase.from("trip_destinations").insert([
    {
      trip_id: trip.id,
      user_id: userId,
      country: "Italy",
      city: "Rome",
      place_name: "Historic Center",
      arrival_date: startStr,
      departure_date: format(addDays(start, 3), "yyyy-MM-dd"),
      sort_order: 0,
    },
    {
      trip_id: trip.id,
      user_id: userId,
      country: "Italy",
      city: "Positano",
      place_name: "Amalfi Coast",
      arrival_date: format(addDays(start, 3), "yyyy-MM-dd"),
      departure_date: endStr,
      sort_order: 1,
    },
  ]);

  // Travellers
  const { data: existingTravellers } = await supabase
    .from("traveller_profiles")
    .select("id, name")
    .eq("user_id", userId)
    .limit(2);

  let t1Id = existingTravellers?.[0]?.id;
  let t2Id = existingTravellers?.[1]?.id;

  if (!t1Id) {
    const { data: t1 } = await supabase
      .from("traveller_profiles")
      .insert({
        user_id: userId,
        name: "You (Demo)",
        relationship: "Self",
        is_self: true,
      })
      .select("id")
      .single();
    t1Id = t1?.id;
  }

  if (!t2Id) {
    const { data: t2 } = await supabase
      .from("traveller_profiles")
      .insert({
        user_id: userId,
        name: "Jordan (Demo)",
        relationship: "Partner",
        is_self: false,
      })
      .select("id")
      .single();
    t2Id = t2?.id;
  }

  if (t1Id && t2Id) {
    await supabase.from("trip_members").insert([
      { trip_id: trip.id, traveller_id: t1Id, user_id: userId, role: "organizer" },
      { trip_id: trip.id, traveller_id: t2Id, user_id: userId, role: "traveller" },
    ]);
  }

  // Sample Bookings
  await supabase.from("bookings").insert([
    {
      trip_id: trip.id,
      user_id: userId,
      category: "flights",
      status: "booked",
      title: "Roundtrip Flight JFK → FCO",
      provider: "ITA Airways",
      reference_code: "DEMO-AZ609",
      start_datetime: `${startStr}T17:30:00Z`,
      location_from: "JFK",
      location_to: "FCO",
      total_price: 1480,
      deposit_paid: 1480,
      currency,
    },
    {
      trip_id: trip.id,
      user_id: userId,
      category: "accommodation",
      status: "partially_paid",
      title: "Hotel Artemide Rome",
      provider: "Direct Booking",
      reference_code: "DEMO-HTL88",
      start_datetime: `${startStr}T15:00:00Z`,
      end_datetime: `${format(addDays(start, 3), "yyyy-MM-dd")}T11:00:00Z`,
      address: "Via Nazionale 22, Rome",
      total_price: 960,
      deposit_paid: 300,
      currency,
    },
  ]);

  // Sample Expense
  if (t1Id && t2Id) {
    const { data: exp } = await supabase
      .from("expenses")
      .insert({
        trip_id: trip.id,
        user_id: userId,
        title: "Roundtrip Airfare (Demo)",
        category_name: "Flights",
        expense_date: format(new Date(), "yyyy-MM-dd"),
        original_amount: 1480,
        original_currency: currency,
        exchange_rate: 1,
        rate_source: "base",
        base_amount: 1480,
        base_currency: currency,
        paid_by_traveller_id: t1Id,
        expense_type: "shared",
        split_method: "equal",
        payment_status: "paid",
      })
      .select("id")
      .single();

    if (exp) {
      await supabase.from("expense_shares").insert([
        {
          expense_id: exp.id,
          traveller_id: t1Id,
          share_amount: 740,
          share_percentage: 50,
          share_weight: 1,
          is_included: true,
        },
        {
          expense_id: exp.id,
          traveller_id: t2Id,
          share_amount: 740,
          share_percentage: 50,
          share_weight: 1,
          is_included: true,
        },
      ]);
    }
  }

  // Sample Itinerary
  await supabase.from("itineraries").insert([
    {
      trip_id: trip.id,
      user_id: userId,
      title: "Arrive in Rome & Evening Piazza Walk",
      activity_date: startStr,
      start_time: "16:00",
      end_time: "19:30",
      destination_name: "Rome",
      category: "sightseeing",
      estimated_cost: 65,
      currency,
      sort_order: 0,
    },
    {
      trip_id: trip.id,
      user_id: userId,
      title: "Colosseum & Roman Forum Morning Tour",
      activity_date: format(addDays(start, 1), "yyyy-MM-dd"),
      start_time: "09:00",
      end_time: "12:30",
      destination_name: "Rome",
      category: "tours",
      estimated_cost: 120,
      currency,
      sort_order: 0,
    },
  ]);

  // Sample Bag & Packing Items
  const { data: bag } = await supabase
    .from("travel_bags")
    .insert({
      trip_id: trip.id,
      traveller_id: t1Id || null,
      user_id: userId,
      name: "Carry-on Spinner",
      bag_type: "carry_on",
    })
    .select("id")
    .single();

  await supabase.from("packing_items").insert([
    {
      trip_id: trip.id,
      user_id: userId,
      traveller_id: t1Id || null,
      bag_id: bag?.id || null,
      category_name: "Travel Documents",
      item_name: "Passport",
      quantity: 1,
      is_packed: true,
      priority: "essential",
    },
    {
      trip_id: trip.id,
      user_id: userId,
      traveller_id: t1Id || null,
      bag_id: bag?.id || null,
      category_name: "Electronics",
      item_name: "EU Power Adapter",
      quantity: 2,
      is_packed: false,
      priority: "high",
    },
  ]);

  // Sample Checklist
  await supabase.from("checklist_tasks").insert([
    {
      trip_id: trip.id,
      user_id: userId,
      title: "Check passport validity (6+ months)",
      category: "When You Book",
      due_date: format(addDays(start, -30), "yyyy-MM-dd"),
      relative_days_before: 30,
      priority: "high",
      is_completed: true,
    },
    {
      trip_id: trip.id,
      user_id: userId,
      title: "Confirm airport transfer in Rome",
      category: "One Week Before Departure",
      due_date: format(addDays(start, -7), "yyyy-MM-dd"),
      relative_days_before: 7,
      priority: "medium",
      is_completed: false,
    },
  ]);

  return trip.id;
}
