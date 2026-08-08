"use client";

/**
 * Auth bar — top-of-page auth controls.
 *
 * Mounted inside the sticky site-header. Uses useSession() from next-auth/react.
 *
 * Logged out:
 *   - "Log in" button → opens LoginDialog
 *   - "Sign up" button → opens SignupDialog
 *   - "Quick demo login" dropdown → two options (Demo User / Demo Admin),
 *     each calls signIn("credentials", {...}) directly with seeded creds.
 *
 * Logged in:
 *   - Email (truncated on small screens) + role badge (USER / ADMIN)
 *   - "Log out" button → calls signOut({ redirect: false }) then reloads.
 *
 * The dialogs (LoginDialog / SignupDialog) are rendered locally and toggled
 * by open state. They offer a switch-to-other link so a user can hop between
 * login and signup without closing.
 */
import * as React from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import {
  LogIn,
  LogOut,
  UserPlus,
  Shield,
  User,
  ChevronDown,
  Loader2,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LoginDialog } from "./login-dialog";
import { SignupDialog } from "./signup-dialog";

type DialogKind = "login" | "signup" | null;

export function AuthBar() {
  const { data: session, status } = useSession();
  const [dialog, setDialog] = React.useState<DialogKind>(null);
  const [demoBusy, setDemoBusy] = React.useState<"user" | "admin" | null>(null);
  const [loggingOut, setLoggingOut] = React.useState(false);

  async function quickDemo(kind: "user" | "admin") {
    if (demoBusy) return;
    setDemoBusy(kind);
    const creds =
      kind === "user"
        ? { email: "demo@animatedself.app", password: "demo1234" }
        : { email: "demo-admin@animatedself.app", password: "demo1234" };
    try {
      const res = await signIn("credentials", { ...creds, redirect: false });
      if (!res || res.error) {
        setDemoBusy(null);
        return;
      }
      window.location.reload();
    } catch {
      setDemoBusy(null);
    }
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    await signOut({ redirect: false });
    window.location.reload();
  }

  // ---- Loading state ------------------------------------------------------
  if (status === "loading") {
    return (
      <div className="flex items-center gap-2">
        <Loader2 className="size-3.5 animate-spin text-neutral-500" />
        <span className="hidden text-xs text-neutral-500 sm:inline">…</span>
      </div>
    );
  }

  // ---- Logged in ----------------------------------------------------------
  if (session?.user) {
    const role = session.user.role ?? "USER";
    const isAdmin = role === "ADMIN";
    const email = session.user.email ?? "";
    // Show the local part on small screens, full email on >= sm.
    const emailLocal = email.split("@")[0] ?? email;
    return (
      <div className="flex items-center gap-2">
        <div className="hidden items-center gap-2 sm:flex">
          <span className="max-w-[14rem] truncate text-xs text-neutral-300">
            {email}
          </span>
        </div>
        <div className="flex items-center gap-1.5 sm:hidden">
          <span className="max-w-[6rem] truncate text-xs text-neutral-300">
            {emailLocal}
          </span>
        </div>
        <Badge
          variant="outline"
          className={
            isAdmin
              ? "gap-1 border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-200"
              : "gap-1 border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-rose-200"
          }
        >
          {isAdmin ? (
            <Shield className="size-3" />
          ) : (
            <User className="size-3" />
          )}
          {role}
        </Badge>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          disabled={loggingOut}
          className="gap-1.5 text-neutral-300 hover:bg-neutral-800/60 hover:text-neutral-100"
        >
          {loggingOut ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <LogOut className="size-3.5" />
          )}
          <span className="hidden sm:inline">Log out</span>
        </Button>
      </div>
    );
  }

  // ---- Logged out ---------------------------------------------------------
  return (
    <>
      <div className="flex items-center gap-1.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-neutral-400 hover:bg-neutral-800/60 hover:text-neutral-100"
            >
              <Zap className="size-3.5 text-amber-400" />
              <span className="hidden sm:inline">Quick demo</span>
              <ChevronDown className="size-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="border-neutral-800 bg-neutral-950 text-neutral-200"
          >
            <DropdownMenuLabel className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
              Try the app instantly
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-neutral-800" />
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault();
                quickDemo("user");
              }}
              disabled={!!demoBusy}
              className="gap-2 focus:bg-neutral-900 focus:text-neutral-100"
            >
              {demoBusy === "user" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <User className="size-4 text-rose-400" />
              )}
              <div className="flex flex-col">
                <span className="text-sm">Demo User</span>
                <span className="text-[11px] text-neutral-500">
                  demo@animatedself.app
                </span>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault();
                quickDemo("admin");
              }}
              disabled={!!demoBusy}
              className="gap-2 focus:bg-neutral-900 focus:text-neutral-100"
            >
              {demoBusy === "admin" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Shield className="size-4 text-amber-400" />
              )}
              <div className="flex flex-col">
                <span className="text-sm">Demo Admin</span>
                <span className="text-[11px] text-neutral-500">
                  demo-admin@animatedself.app
                </span>
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setDialog("login")}
          className="gap-1.5 text-neutral-300 hover:bg-neutral-800/60 hover:text-neutral-100"
        >
          <LogIn className="size-3.5" />
          <span className="hidden sm:inline">Log in</span>
        </Button>
        <Button
          size="sm"
          onClick={() => setDialog("signup")}
          className="gap-1.5 bg-rose-500 text-white hover:bg-rose-400"
        >
          <UserPlus className="size-3.5" />
          <span className="hidden sm:inline">Sign up</span>
        </Button>
      </div>

      <LoginDialog
        open={dialog === "login"}
        onOpenChange={(o) => setDialog(o ? "login" : null)}
        onSwitchToSignup={() => setDialog("signup")}
      />
      <SignupDialog
        open={dialog === "signup"}
        onOpenChange={(o) => setDialog(o ? "signup" : null)}
        onSwitchToLogin={() => setDialog("login")}
      />
    </>
  );
}
