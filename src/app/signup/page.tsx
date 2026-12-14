"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Compass } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export default function SignupPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      setError(
        "Supabase is not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local."
      );
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      if (data.session) {
        toast({ title: "Account created!", description: "Let's personalize your Trip Planner." });
        router.push("/onboarding");
        router.refresh();
      } else {
        setNeedsConfirmation(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account");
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
            Create your account to start planning trips and travel budgets.
          </p>
        </div>

        <Card>
          <CardContent className="pt-6">
            {needsConfirmation ? (
              <div className="space-y-3 text-center py-4">
                <h2 className="text-lg font-semibold text-[#202B35]">
                  Check your email
                </h2>
                <p className="text-sm text-[#78828B]">
                  We sent a confirmation link to{" "}
                  <span className="font-medium text-[#202B35]">{email}</span>.
                  Click the link to verify your account and start onboarding.
                </p>
                <Link href="/login">
                  <Button variant="outline" className="mt-2">
                    Back to Sign In
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSignup} className="space-y-4">
                {error && (
                  <div className="rounded-xl border border-[#C46B67]/40 bg-[#FAECEB] px-3.5 py-2.5 text-sm text-[#C46B67]">
                    {error}
                  </div>
                )}

                <div>
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Morgan"
                  />
                </div>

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

                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                  />
                </div>

                <Button type="submit" className="w-full" isLoading={loading}>
                  Create Account
                </Button>
              </form>
            )}

            <p className="mt-5 text-center text-sm text-[#78828B]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#286E70] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
