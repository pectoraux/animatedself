"use client";

/**
 * Studio gate — guards the interactive Studio panels behind auth.
 *
 * Takes a serializable `session` snapshot from the server (page.tsx calls
 * getServerSession and passes the relevant fields). The architecture docs
 * above this section stay public — only the interactive panels are gated.
 *
 *  - Logged out: shows a "Log in to use the studio" prompt with a Log in
 *    button + Quick demo dropdown (mirrors AuthBar's logged-out affordances,
 *    so a visitor who scrolled straight to Studio can authenticate in place).
 *  - Logged in (USER or ADMIN): renders the StudioSection unchanged — same
 *    panels, same shared Zustand store, same engine-probe + demo-mode
 *    behavior. USER and ADMIN see the same Studio; admins additionally get
 *    the AdminPanel above this section (handled in page.tsx).
 */
import * as React from "react";
import { signIn } from "next-auth/react";
import {
  LogIn,
  Loader2,
  Lock,
  Sparkles,
  User,
  Shield,
  ChevronDown,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StudioSection } from "@/components/architecture/studio-section";
import { LoginDialog } from "@/components/auth/login-dialog";

export interface StudioSession {
  user?: {
    email?: string | null;
    name?: string | null;
    role?: "USER" | "ADMIN" | null;
  } | null;
}

interface StudioGateProps {
  session: StudioSession | null;
}

export function StudioGate({ session }: StudioGateProps) {
  const [loginOpen, setLoginOpen] = React.useState(false);
  const [demoBusy, setDemoBusy] = React.useState<"user" | "admin" | null>(null);

  // Authenticated (USER or ADMIN) — show the real studio.
  if (session?.user) {
    return <StudioSection />;
  }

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

  // Logged out — show the gate prompt.
  return (
    <>
      <section
        id="studio"
        aria-labelledby="studio-title"
        className="scroll-mt-24 py-16 sm:py-20"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <p className="mb-2 text-xs font-mono uppercase tracking-[0.2em] text-rose-400/80">
            Control panel · locked
          </p>
          <h2
            id="studio-title"
            className="text-2xl font-semibold tracking-tight text-neutral-50 sm:text-3xl"
          >
            Studio — interactive mockup.
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-400 sm:text-base">
            The architecture docs above are public — anyone can read how the
            engine works. The interactive Studio panels (Create Character,
            live stream, async render, voice conversion, marketplace) are
            gated behind login so we can attribute generated characters and
            enforce consent binding.
          </p>

          <Card className="mt-8 overflow-hidden border-neutral-800 bg-neutral-900/60">
            <CardHeader className="border-b border-neutral-800/80 bg-neutral-950/40">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300">
                  <Lock className="size-5" />
                </div>
                <div>
                  <CardTitle className="text-base text-neutral-50">
                    Log in to use the studio
                  </CardTitle>
                  <CardDescription className="text-neutral-400">
                    Authenticate with your account, or try a demo to explore
                    the full panel suite.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  onClick={() => setLoginOpen(true)}
                  className="gap-1.5 bg-rose-500 text-white hover:bg-rose-400"
                >
                  <LogIn className="size-4" />
                  Log in
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      className="gap-1.5 border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800 hover:text-neutral-50"
                    >
                      <Zap className="size-4 text-amber-400" />
                      Quick demo login
                      <ChevronDown className="size-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="start"
                    className="border-neutral-800 bg-neutral-950 text-neutral-200"
                  >
                    <DropdownMenuLabel className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
                      Try the app instantly
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator className="bg-neutral-800" />
                    <DropdownMenuItem
                      onSelect={(e) => {
                        e.preventDefault();
                        void quickDemo("user");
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
                          demo@animatedself.app · demo1234
                        </span>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={(e) => {
                        e.preventDefault();
                        void quickDemo("admin");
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
                          demo-admin@animatedself.app · demo1234
                        </span>
                      </div>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
                  <Sparkles className="size-3.5 text-rose-400/70" />
                  No account? Sign up from the header to join the waitlist.
                </span>
              </div>

              <p className="mt-4 max-w-2xl text-xs leading-relaxed text-neutral-500">
                The studio runs against the local Python engine on port 3031
                via the gateway. In this sandbox there&apos;s no GPU, so the
                panels fall back to demo mode with simulated stats after you
                log in.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />
    </>
  );
}
