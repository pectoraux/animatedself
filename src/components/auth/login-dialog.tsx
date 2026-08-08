"use client";

/**
 * Login dialog — credentials sign-in via NextAuth.
 *
 * Calls signIn("credentials", { email, password, redirect: false }). On success
 * the dialog closes and the page is reloaded so the server component can
 * re-render with the new session (the architecture docs are public, but the
 * studio panels + admin panel are session-gated in page.tsx via
 * getServerSession).
 *
 * Includes two quick-demo buttons (Demo User / Demo Admin) that call signIn
 * directly with the seeded demo credentials. The demo accounts are pre-seeded
 * in the database (see /api/seed) — they are real User rows with known
 * passwords, not bypassed auth.
 */
import * as React from "react";
import { signIn } from "next-auth/react";
import { LogIn, Loader2, User, Shield, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface LoginDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Optional: switch to signup dialog instead of closing. */
  onSwitchToSignup?: () => void;
}

export function LoginDialog({
  open,
  onOpenChange,
  onSwitchToSignup,
}: LoginDialogProps) {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [demoBusy, setDemoBusy] = React.useState<"user" | "admin" | null>(null);

  // Reset form whenever the dialog is opened.
  React.useEffect(() => {
    if (open) {
      setError(null);
      setBusy(false);
      setDemoBusy(null);
    }
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (!res || res.error) {
        setError("Invalid email or password. Try a demo account below.");
        setBusy(false);
        return;
      }
      // Success — close and refresh so server components re-render.
      onOpenChange(false);
      window.location.reload();
    } catch {
      setError("Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  async function quickDemo(kind: "user" | "admin") {
    if (demoBusy) return;
    setError(null);
    setDemoBusy(kind);
    const creds =
      kind === "user"
        ? { email: "demo@animatedself.app", password: "demo1234" }
        : { email: "demo-admin@animatedself.app", password: "demo1234" };
    try {
      const res = await signIn("credentials", {
        ...creds,
        redirect: false,
      });
      if (!res || res.error) {
        setError("Demo account unavailable. Try logging in manually.");
        setDemoBusy(null);
        return;
      }
      onOpenChange(false);
      window.location.reload();
    } catch {
      setError("Something went wrong. Please try again.");
      setDemoBusy(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-neutral-800 bg-neutral-950 text-neutral-100 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-neutral-50">
            <LogIn className="size-4 text-rose-400" />
            Log in to animated-self
          </DialogTitle>
          <DialogDescription className="text-neutral-400">
            Use your account credentials, or try a demo account below.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="login-email" className="text-neutral-300">
              Email
            </Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={busy}
              placeholder="you@example.com"
              className="border-neutral-800 bg-neutral-900 text-neutral-100 placeholder:text-neutral-600 focus-visible:border-rose-500/60 focus-visible:ring-rose-500/30"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="login-password" className="text-neutral-300">
              Password
            </Label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
              placeholder="••••••••"
              className="border-neutral-800 bg-neutral-900 text-neutral-100 placeholder:text-neutral-600 focus-visible:border-rose-500/60 focus-visible:ring-rose-500/30"
            />
          </div>

          {error ? (
            <Alert className="border-rose-500/40 bg-rose-500/10 text-rose-200">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <Button
            type="submit"
            disabled={busy || !email || !password}
            className="w-full bg-rose-500 text-white hover:bg-rose-400"
          >
            {busy ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Signing in…
              </>
            ) : (
              <>
                <LogIn className="size-4" /> Log in
              </>
            )}
          </Button>
        </form>

        <div className="relative">
          <Separator className="bg-neutral-800" />
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-neutral-950 px-2 text-[11px] font-mono uppercase tracking-wider text-neutral-500">
            or try a demo
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!!demoBusy}
            onClick={() => quickDemo("user")}
            className="border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800 hover:text-neutral-50"
          >
            {demoBusy === "user" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <User className="size-4 text-rose-400" />
            )}
            Demo User
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!!demoBusy}
            onClick={() => quickDemo("admin")}
            className="border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800 hover:text-neutral-50"
          >
            {demoBusy === "admin" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Shield className="size-4 text-amber-400" />
            )}
            Demo Admin
          </Button>
        </div>

        {onSwitchToSignup ? (
          <DialogFooter className="sm:justify-center">
            <button
              type="button"
              onClick={() => onSwitchToSignup()}
              className="inline-flex items-center gap-1.5 text-xs text-neutral-400 transition-colors hover:text-rose-300"
            >
              <Sparkles className="size-3.5" />
              No account yet? Join the waitlist
            </button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
