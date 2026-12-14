"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Compass, AlertTriangle } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!configured) {
      setError(
        "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      if (data.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", data.user.id)
          .single();

        toast({ title: "Welcome back!", type: "success" });
        if (profile && !profile.onboarding_completed) {
          router.push("/onboarding");
        } else {
          router.push("/dashboard");
        }
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in");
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
            Sign in to manage your trips, budgets, and adventures.
          </p>
        </div>

        {!configured && (
          <div className="flex items-start gap-3 rounded-xl border border-[#D39A4F]/40 bg-[#FBF4E7] p-4 text-xs text-[#202B35]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D39A4F]" />
            <div>
              <p className="font-semibold">Supabase Setup Required</p>
              <p className="mt-0.5 text-[#78828B]">
                Copy <code className="font-mono">.env.example</code> to{" "}
                <code className="font-mono">.env.local</code> and add your{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
              </p>
            </div>
          </div>
        )}

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleLogin} className="space-y-4">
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

              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-[#286E70] hover:underline mb-1.5"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <Button type="submit" className="w-full" isLoading={loading}>
                Sign In
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-[#78828B]">
              New to Trip Planner?{" "}
              <Link
                href="/signup"
                className="font-semibold text-[#286E70] hover:underline"
              >
                Create an account
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
