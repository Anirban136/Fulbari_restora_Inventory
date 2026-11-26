"use client";

import { useState, useEffect } from "react";
import { signIn, useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lock, Boxes } from "lucide-react";

export default function LoginPage() {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { status } = useSession();

  // If already authenticated with verified PIN in this tab, proceed directly to dashboard
  useEffect(() => {
    if (status === "authenticated" && typeof window !== "undefined" && sessionStorage.getItem("pin_verified") === "true") {
      window.location.href = "/dashboard";
    }
  }, [status]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    const res = await signIn("credentials", {
      pin,
      redirect: false,
      callbackUrl: "/dashboard",
    });

    if (res?.error) {
      setError(
        res.error === "CredentialsSignin"
          ? "Invalid PIN code."
          : res.error
      );
      setIsLoading(false);
    } else {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("pin_verified", "true");
        // Ensure we NEVER redirect back to /login
        const destination = (res?.url && !res.url.includes("/login")) ? res.url : "/dashboard";
        window.location.href = destination;
      }
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-[400px]">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary text-primary-foreground mb-4">
            <Boxes className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">
            Fulbari Inventory &amp; POS
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Enter your 4-digit staff PIN to continue
          </p>
        </div>

        <div className="bg-card border border-border p-7 rounded-2xl shadow-sm">
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-primary" /> Secure PIN
              </label>

              <Input
                type="password"
                pattern="[0-9]*"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                disabled={isLoading}
                autoFocus
                className="w-full text-center text-3xl tracking-wider px-4 py-6 bg-muted/40 border-border rounded-xl text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/30 font-mono"
                placeholder="••••"
                required
              />
            </div>

            {error && (
              <div className="text-rose-600 dark:text-rose-400 text-sm font-medium text-center bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 py-2.5 rounded-lg">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={isLoading || pin.length !== 4}
              className="w-full h-11 text-sm font-semibold bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg shadow-sm"
            >
              {isLoading ? "Authenticating..." : "Sign In"}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-muted-foreground text-xs">
          Authorized personnel only. Activities are logged.
        </p>
      </div>
    </div>
  );
}
