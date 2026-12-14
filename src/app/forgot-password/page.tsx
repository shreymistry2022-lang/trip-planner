"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Compass } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured in .env.local.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );
      if (resetError) {
        setError(resetError.message);
        return;
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reset link");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F8F7] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-[#202B35]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#286E70] text-white">
              <Compass className="h-5 w-5" />
            </span>
            <span className="font-editorial text-2xl tracking-tight">
              Trip Planner
            </span>
          </Link>
          <p className="mt-2 text-sm text-[#78828B]">
            Reset your account password
          </p>
        </div>

        <Card>
          <CardContent className="pt-6">
            {sent ? (
              <div className="space-y-3 text-center py-2">
                <h2 className="text-base font-semibold text-[#202B35]">
                  Password reset email sent
                </h2>
                <p className="text-sm text-[#78828B]">
                  If an account exists for {email}, you will receive a password
                  reset link shortly.
                </p>
                <Link href="/login">
                  <Button variant="outline" className="mt-2">
                    Return to Sign In
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-xl border border-[#C46B67]/40 bg-[#FAECEB] px-3.5 py-2.5 text-sm text-[#C46B67]">
                    {error}
                  </div>
                )}
                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <Button type="submit" className="w-full" isLoading={loading}>
                  Send Reset Link
                </Button>
                <div className="text-center">
                  <Link
                    href="/login"
                    className="text-xs font-medium text-[#286E70] hover:underline"
                  >
                    Back to Sign In
                  </Link>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
