import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const from = (searchParams.get("from") || "USD").toUpperCase();
  const to = (searchParams.get("to") || "EUR").toUpperCase();

  if (from === to) {
    return NextResponse.json({
      from,
      to,
      rate: 1,
      source: "Identity (1:1)",
      isLive: true,
      updatedAt: new Date().toISOString(),
    });
  }

  const apiKey = process.env.EXCHANGE_RATE_API_KEY;
  const apiUrl =
    process.env.EXCHANGE_RATE_API_URL || "https://v6.exchangerate-api.com/v6";

  try {
    if (apiKey) {
      const res = await fetch(`${apiUrl}/${apiKey}/pair/${from}/${to}`, {
        next: { revalidate: 3600 },
      });
      if (!res.ok) throw new Error(`Provider returned ${res.status}`);
      const data = await res.json();
      if (typeof data.conversion_rate !== "number") {
        throw new Error("Unexpected response from exchange rate provider");
      }

      return NextResponse.json({
        from,
        to,
        rate: data.conversion_rate,
        source: "ExchangeRate-API",
        isLive: true,
        updatedAt: data.time_last_update_utc || new Date().toISOString(),
      });
    }

    // Free, keyless live provider fallback (Open ExchangeRate-API -> Frankfurter ECB)
    try {
      const openRes = await fetch(
        `https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`,
        { next: { revalidate: 3600 } }
      );
      if (openRes.ok) {
        const openData = await openRes.json();
        const rate = openData?.rates?.[to];
        if (typeof rate === "number") {
          return NextResponse.json({
            from,
            to,
            rate,
            source: "Open ExchangeRate-API (Live)",
            isLive: true,
            updatedAt:
              openData.time_last_update_utc || new Date().toISOString(),
          });
        }
      }
    } catch {
      // Fall through to Frankfurter ECB API
    }

    const frankRes = await fetch(
      `https://api.frankfurter.app/latest?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      { next: { revalidate: 3600 } }
    );
    if (!frankRes.ok) throw new Error(`Provider returned ${frankRes.status}`);
    const frankData = await frankRes.json();
    const frankRate = frankData?.rates?.[to];
    if (typeof frankRate !== "number") {
      throw new Error(`Currency pair ${from}/${to} not available`);
    }

    return NextResponse.json({
      from,
      to,
      rate: frankRate,
      source: "Frankfurter ECB (Live)",
      isLive: true,
      updatedAt: frankData.date
        ? `${frankData.date}T00:00:00Z`
        : new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        from,
        to,
        rate: null,
        source: "manual_fallback",
        isLive: false,
        message:
          err instanceof Error
            ? `Live rate unavailable (${err.message}). Use manual rate entry.`
            : "Live rate unavailable. Use manual rate entry.",
        updatedAt: null,
      },
      { status: 200 }
    );
  }
}
