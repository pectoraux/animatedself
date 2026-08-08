"use client";

/**
 * Signup dialog — join the waitlist (NOT a loginable account).
 *
 * POSTs { email, name? } to /api/auth/signup. The server creates a
 * WaitlistEntry (status=PENDING) — it does NOT create a User. The admin
 * reviews pending entries and creates real accounts via
 * /api/admin/create-account, which generates a one-time password the admin
 * shares out-of-band.
 *
 * This is intentional: signup is a request, not a self-serve account. The
 * architecture docs / studio panels are gated by login; you can't bootstrap
 * your own credentials.
 */
import * as React from "react";
import { UserPlus, Loader2, CheckCircle2, LogIn } from "lucide-react";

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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface SignupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Optional: switch to login dialog. */
  onSwitchToLogin?: () => void;
}

type SubmitState =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success" }
  | { kind: "error"; message: string };

export function SignupDialog({
  open,
  onOpenChange,
  onSwitchToLogin,
}: SignupDialogProps) {
  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");
  const [state, setState] = React.useState<SubmitState>({ kind: "idle" });

  // Reset form whenever the dialog is opened.
  React.useEffect(() => {
    if (open) {
      setEmail("");
      setName("");
      setState({ kind: "idle" });
    }
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (state.kind === "submitting") return;
    setState({ kind: "submitting" });
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name: name || undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        const msg =
          data.error ??
          (res.status === 409
            ? "This email is already on the waitlist or has an account."
            : "Could not add you to the waitlist. Please try again.");
        setState({ kind: "error", message: msg });
        return;
      }
      setState({ kind: "success" });
    } catch {
      setState({
        kind: "error",
        message: "Network error. Please try again.",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-neutral-800 bg-neutral-950 text-neutral-100 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-neutral-50">
            <UserPlus className="size-4 text-rose-400" />
            Join the waitlist
          </DialogTitle>
          <DialogDescription className="text-neutral-400">
            Sign-up does not create a loginable account — it adds you to the
            waitlist. The admin reviews requests and creates real accounts
            manually.
          </DialogDescription>
        </DialogHeader>

        {state.kind === "success" ? (
          <Alert className="border-emerald-500/40 bg-emerald-500/10 text-emerald-200">
            <CheckCircle2 className="size-4" />
            <AlertTitle>You&apos;re on the waitlist!</AlertTitle>
            <AlertDescription>
              We&apos;ll email you when your account is ready. The admin will
              review your request and share login credentials out-of-band if
              approved.
            </AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="signup-email" className="text-neutral-300">
                Email <span className="text-rose-400">*</span>
              </Label>
              <Input
                id="signup-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={state.kind === "submitting"}
                placeholder="you@example.com"
                className="border-neutral-800 bg-neutral-900 text-neutral-100 placeholder:text-neutral-600 focus-visible:border-rose-500/60 focus-visible:ring-rose-500/30"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-name" className="text-neutral-300">
                Name <span className="text-neutral-600">(optional)</span>
              </Label>
              <Input
                id="signup-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={state.kind === "submitting"}
                placeholder="Your name"
                className="border-neutral-800 bg-neutral-900 text-neutral-100 placeholder:text-neutral-600 focus-visible:border-rose-500/60 focus-visible:ring-rose-500/30"
              />
            </div>

            {state.kind === "error" ? (
              <Alert className="border-rose-500/40 bg-rose-500/10 text-rose-200">
                <AlertDescription>{state.message}</AlertDescription>
              </Alert>
            ) : null}

            <Button
              type="submit"
              disabled={state.kind === "submitting" || !email}
              className="w-full bg-rose-500 text-white hover:bg-rose-400"
            >
              {state.kind === "submitting" ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Adding to
                  waitlist…
                </>
              ) : (
                <>
                  <UserPlus className="size-4" /> Join the waitlist
                </>
              )}
            </Button>

            <p className="text-[11px] leading-relaxed text-neutral-500">
              By joining the waitlist you agree that the admin may review your
              email and create an account on your behalf. No marketing emails.
            </p>
          </form>
        )}

        {onSwitchToLogin ? (
          <DialogFooter className="sm:justify-center">
            <button
              type="button"
              onClick={() => onSwitchToLogin()}
              className="inline-flex items-center gap-1.5 text-xs text-neutral-400 transition-colors hover:text-rose-300"
            >
              <LogIn className="size-3.5" />
              Already have an account? Log in
            </button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
