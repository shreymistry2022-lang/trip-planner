"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Compass } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured in .env.local.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      toast({ title: "Password updated", type: "success" });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F8F7] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-2.5 text-[#202B35]">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#286E70] text-white">
              <Compass className="h-5 w-5" />
            </span>
            <span className="font-editorial text-2xl tracking-tight">
              Trip Planner
            </span>
          </div>
          <p className="mt-2 text-sm text-[#78828B]">Choose a new password</p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleUpdate} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-[#C46B67]/40 bg-[#FAECEB] px-3.5 py-2.5 text-sm text-[#C46B67]">
                  {error}
                </div>
              )}
              <div>
                <Label htmlFor="password">New Password</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="confirm">Confirm Password</Label>
                <Input
                  id="confirm"
                  type="password"
                  required
                  minLength={6}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" isLoading={loading}>
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
