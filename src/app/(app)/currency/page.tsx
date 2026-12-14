"use client";

import React, { useState, useEffect } from "react";
import { ArrowLeftRight, RefreshCw, Info } from "lucide-react";
import { SUPPORTED_CURRENCIES } from "@/lib/constants";
import { convertCurrency } from "@/lib/finance";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface ConversionRecord {
  id: string;
  from: string;
  to: string;
  amount: number;
  rate: number;
  result: number;
  source: string;
  timestamp: string;
}

export default function CurrencyPage() {
  const [fromCurr, setFromCurr] = useState("USD");
  const [toCurr, setToCurr] = useState("EUR");
  const [amount, setAmount] = useState("100");
  const [rate, setRate] = useState("1");
  const [rateSource, setRateSource] = useState("Manual Rate");
  const [isLive, setIsLive] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<ConversionRecord[]>([]);

  async function fetchRate(from: string, to: string) {
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch(
        `/api/currency?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
      );
      const data = await res.json();
      if (data.rate) {
        setRate(String(data.rate));
        setRateSource(data.source);
        setIsLive(Boolean(data.isLive));
        setUpdatedAt(data.updatedAt || null);
      } else {
        setIsLive(false);
        setRateSource("Manual Rate");
        setUpdatedAt(null);
        setStatusMsg(
          data.message ||
            "Live API key not configured. Enter your exchange rate manually."
        );
      }
    } catch {
      setIsLive(false);
      setStatusMsg("Could not reach rate service. Enter a manual rate.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchRate(fromCurr, toCurr);
  }, [fromCurr, toCurr]);

  const numAmt = parseFloat(amount) || 0;
  const numRate = parseFloat(rate) || 0;
  const converted =
    numRate > 0 ? convertCurrency(Math.max(0, numAmt), numRate) : 0;

  function swap() {
    setFromCurr(toCurr);
    setToCurr(fromCurr);
  }

  function saveToHistory() {
    if (numAmt <= 0 || numRate <= 0) return;
    setHistory((prev) => [
      {
        id: `${Date.now()}`,
        from: fromCurr,
        to: toCurr,
        amount: numAmt,
        rate: numRate,
        result: converted,
        source: rateSource,
        timestamp: new Date().toLocaleTimeString(),
      },
      ...prev.slice(0, 9),
    ]);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
          Currency Converter
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Convert travel currencies with live API integration or explicit manual rates.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Convert Currency</CardTitle>
                <CardDescription>
                  Source: {rateSource}
                  {updatedAt ? ` • Updated ${updatedAt}` : ""}
                </CardDescription>
              </div>
              <Badge variant={isLive ? "success" : "warning"}>
                {isLive ? "Live Rate" : "Manual Rate"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {statusMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-[#D39A4F]/40 bg-[#FBF4E7] p-3 text-xs text-text-primary">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D39A4F]" />
                <span>{statusMsg}</span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-11 items-end">
              <div className="sm:col-span-5">
                <Label>From</Label>
                <Select
                  value={fromCurr}
                  onChange={(e) => setFromCurr(e.target.value)}
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="sm:col-span-1 flex justify-center">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={swap}
                  title="Swap currencies"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </Button>
              </div>
              <div className="sm:col-span-5">
                <Label>To</Label>
                <Select
                  value={toCurr}
                  onChange={(e) => setToCurr(e.target.value)}
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Amount ({fromCurr})</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div>
                <Label>Exchange Rate (1 {fromCurr} = ? {toCurr})</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min="0.000001"
                    step="0.0001"
                    value={rate}
                    onChange={(e) => {
                      setRate(e.target.value);
                      setIsLive(false);
                      setRateSource("Manual Override");
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => fetchRate(fromCurr, toCurr)}
                    isLoading={loading}
                    title="Refresh rate"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-accent-soft p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-accent-primary">
                  Converted Amount
                </p>
                <p className="mt-1 text-3xl font-bold text-text-primary">
                  {formatCurrency(converted, toCurr)}
                </p>
              </div>
              <Button variant="secondary" onClick={saveToHistory}>
                Save to History
              </Button>
            </div>

            {numRate > 0 && (
              <div className="rounded-xl border border-border-subtle p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary mb-2">
                  Quick Reference ({fromCurr} → {toCurr})
                </p>
                <div className="grid grid-cols-5 gap-2 text-center text-xs">
                  {[10, 25, 50, 100, 500].map((v) => (
                    <div key={v} className="rounded-lg bg-bg-primary p-2">
                      <p className="text-text-secondary">{formatCurrency(v, fromCurr)}</p>
                      <p className="font-bold text-text-primary mt-0.5">
                        {formatCurrency(convertCurrency(v, numRate), toCurr)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Recent Conversions</CardTitle>
            <CardDescription>Session conversion log</CardDescription>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <p className="py-6 text-center text-xs text-text-secondary">
                Click &ldquo;Save to History&rdquo; to record a conversion.
              </p>
            ) : (
              <div className="divide-y divide-[#E7EAE8]">
                {history.map((h) => (
                  <div key={h.id} className="py-2.5 flex justify-between text-xs">
                    <div>
                      <p className="font-semibold text-text-primary">
                        {formatCurrency(h.amount, h.from)} →{" "}
                        {formatCurrency(h.result, h.to)}
                      </p>
                      <p className="text-text-secondary">
                        Rate: {h.rate} ({h.source})
                      </p>
                    </div>
                    <span className="text-[#9BA3AA]">{h.timestamp}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
