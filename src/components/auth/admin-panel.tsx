"use client";

/**
 * Admin panel — waitlist review + account creation.
 *
 * Shown only when session.user.role === "ADMIN". Mounted in page.tsx above the
 * architecture sections (admin-only).
 *
 * Workflow:
 *  1. On mount, GET /api/admin/waitlist (optionally filtered by status).
 *  2. Render a table of entries: email, name, status, date.
 *  3. For PENDING entries: "Create account" button → POST
 *     /api/admin/create-account with { waitlistId }. Server creates a real
 *     User with a randomly-generated password (returned ONCE in the response).
 *  4. Show the generated password in a dialog with a copy button — the admin
 *     shares it out-of-band with the user. The password is NOT stored in
 *     plaintext; this is the only time it's surfaced.
 *
 * Filter chips: ALL / PENDING / APPROVED. REJECTED entries (if any in the
 * future) also surface under ALL.
 *
 * Cleanup: fetch is aborted via AbortController on unmount; the create-account
 * request can be cancelled too.
 */
import * as React from "react";
import {
  Shield,
  Loader2,
  RefreshCw,
  Copy,
  Check,
  KeyRound,
  Mail,
  Clock,
  UserCircle2,
  CheckCircle2,
  CircleAlert,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types — mirror the WaitlistEntry model in prisma/schema.prisma.
// ---------------------------------------------------------------------------

type WaitlistStatus = "PENDING" | "APPROVED" | "REJECTED";

interface WaitlistEntry {
  id: string;
  email: string;
  name: string | null;
  status: WaitlistStatus;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  createdUserId: string | null;
}

type Filter = "ALL" | "PENDING" | "APPROVED";

type LoadState =
  | { kind: "loading" }
  | { kind: "ready"; entries: WaitlistEntry[] }
  | { kind: "error"; message: string };

type CreateResult =
  | { kind: "idle" }
  | { kind: "creating"; id: string }
  | { kind: "done"; email: string; password: string }
  | { kind: "error"; message: string };

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function AdminPanel() {
  const [filter, setFilter] = React.useState<Filter>("PENDING");
  const [load, setLoad] = React.useState<LoadState>({ kind: "loading" });
  const [create, setCreate] = React.useState<CreateResult>({ kind: "idle" });
  const abortRef = React.useRef<AbortController | null>(null);

  const fetchWaitlist = React.useCallback(async (f: Filter) => {
    // Abort any in-flight fetch on a new one or on unmount.
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setLoad({ kind: "loading" });
    try {
      const url =
        f === "ALL"
          ? "/api/admin/waitlist"
          : `/api/admin/waitlist?status=${f}`;
      const res = await fetch(url, { signal: ac.signal });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        setLoad({
          kind: "error",
          message:
            data.error ??
            (res.status === 403
              ? "Admin session expired. Please reload and log in again."
              : `Failed to load waitlist (HTTP ${res.status}).`),
        });
        return;
      }
      const data = (await res.json()) as { entries: WaitlistEntry[] };
      setLoad({ kind: "ready", entries: data.entries });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setLoad({
        kind: "error",
        message: "Network error fetching waitlist.",
      });
    }
  }, []);

  // Initial fetch + refetch when filter changes.
  React.useEffect(() => {
    void fetchWaitlist(filter);
    return () => abortRef.current?.abort();
  }, [filter, fetchWaitlist]);

  async function handleCreate(entry: WaitlistEntry) {
    setCreate({ kind: "creating", id: entry.id });
    try {
      const res = await fetch("/api/admin/create-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ waitlistId: entry.id }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        email?: string;
        password?: string;
        error?: string;
      };
      if (!res.ok || !data.password) {
        setCreate({
          kind: "error",
          message:
            data.error ??
            (res.status === 409
              ? "This entry was already approved."
              : `Could not create account (HTTP ${res.status}).`),
        });
        return;
      }
      setCreate({
        kind: "done",
        email: data.email ?? entry.email,
        password: data.password,
      });
      // Refresh the list so the entry reflects APPROVED status.
      void fetchWaitlist(filter);
    } catch {
      setCreate({
        kind: "error",
        message: "Network error creating account.",
      });
    }
  }

  const entries = load.kind === "ready" ? load.entries : [];

  return (
    <section
      id="admin"
      aria-labelledby="admin-title"
      className="scroll-mt-24 border-b border-amber-500/20 bg-amber-500/[0.03] py-12 sm:py-16"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-2 text-xs font-mono uppercase tracking-[0.2em] text-amber-400/80">
              Admin · waitlist review
            </p>
            <h2
              id="admin-title"
              className="text-2xl font-semibold tracking-tight text-neutral-50 sm:text-3xl"
            >
              Approve waitlist &amp; create accounts
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-neutral-400">
              Review sign-up requests and create real loginable accounts. The
              generated password is shown <em>once</em> — copy it and share it
              with the user out-of-band. It is never stored in plaintext.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchWaitlist(filter)}
            disabled={load.kind === "loading"}
            className="gap-1.5 border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800 hover:text-neutral-50"
          >
            <RefreshCw
              className={cn(
                "size-3.5",
                load.kind === "loading" && "animate-spin",
              )}
            />
            Refresh
          </Button>
        </div>

        {/* Filter chips */}
        <div className="mb-4 flex flex-wrap gap-1.5">
          {(["PENDING", "APPROVED", "ALL"] as Filter[]).map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={active}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-amber-500/15 text-amber-200 ring-1 ring-inset ring-amber-500/40"
                    : "text-neutral-400 hover:bg-neutral-800/60 hover:text-neutral-100",
                )}
              >
                {f === "ALL" ? "All entries" : f}
              </button>
            );
          })}
        </div>

        <Card className="border-neutral-800 bg-neutral-950/60">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-neutral-100">
              <Shield className="size-4 text-amber-400" />
              Waitlist
              {load.kind === "ready" ? (
                <Badge
                  variant="outline"
                  className="ml-1 border-neutral-700 bg-neutral-900 text-[10px] text-neutral-400"
                >
                  {entries.length}
                </Badge>
              ) : null}
            </CardTitle>
            <CardDescription className="text-neutral-500">
              Entries ordered newest-first. Status reflects the waitlist entry,
              not the User account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {load.kind === "loading" ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-neutral-500">
                <Loader2 className="size-4 animate-spin" />
                Loading waitlist…
              </div>
            ) : load.kind === "error" ? (
              <Alert className="border-rose-500/40 bg-rose-500/10 text-rose-200">
                <CircleAlert className="size-4" />
                <AlertTitle>Couldn&apos;t load waitlist</AlertTitle>
                <AlertDescription>{load.message}</AlertDescription>
              </Alert>
            ) : entries.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-12 text-center">
                <CheckCircle2 className="size-8 text-emerald-400/70" />
                <p className="text-sm text-neutral-400">
                  No {filter === "ALL" ? "" : filter.toLowerCase() + " "}
                  entries right now.
                </p>
                <p className="text-xs text-neutral-600">
                  New sign-ups will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto pr-1 [scrollbar-width:thin]">
                <Table>
                  <TableHeader>
                    <TableRow className="border-neutral-800 hover:bg-transparent">
                      <TableHead className="text-neutral-400">Email</TableHead>
                      <TableHead className="text-neutral-400">Name</TableHead>
                      <TableHead className="text-neutral-400">Status</TableHead>
                      <TableHead className="text-neutral-400">
                        Requested
                      </TableHead>
                      <TableHead className="text-right text-neutral-400">
                        Action
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((entry) => {
                      const isPending = entry.status === "PENDING";
                      const isApproved = entry.status === "APPROVED";
                      return (
                        <TableRow
                          key={entry.id}
                          className="border-neutral-800/70"
                        >
                          <TableCell className="font-mono text-xs text-neutral-200">
                            <span className="inline-flex items-center gap-1.5">
                              <Mail className="size-3 text-neutral-500" />
                              {entry.email}
                            </span>
                          </TableCell>
                          <TableCell className="text-neutral-300">
                            {entry.name ? (
                              <span className="inline-flex items-center gap-1.5 text-sm">
                                <UserCircle2 className="size-3 text-neutral-500" />
                                {entry.name}
                              </span>
                            ) : (
                              <span className="text-xs text-neutral-600">
                                —
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={entry.status} />
                          </TableCell>
                          <TableCell className="text-xs text-neutral-500">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="size-3" />
                              {formatDate(entry.createdAt)}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            {isPending ? (
                              <Button
                                size="sm"
                                onClick={() => void handleCreate(entry)}
                                disabled={
                                  create.kind === "creating" &&
                                  create.id === entry.id
                                }
                                className="gap-1.5 bg-amber-500 text-neutral-950 hover:bg-amber-400"
                              >
                                {create.kind === "creating" &&
                                create.id === entry.id ? (
                                  <>
                                    <Loader2 className="size-3.5 animate-spin" />
                                    Creating…
                                  </>
                                ) : (
                                  <>
                                    <KeyRound className="size-3.5" />
                                    Create account
                                  </>
                                )}
                              </Button>
                            ) : isApproved ? (
                              <span className="inline-flex items-center gap-1 text-xs text-emerald-400/80">
                                <CheckCircle2 className="size-3.5" />
                                Account created
                              </span>
                            ) : (
                              <span className="text-xs text-neutral-600">
                                —
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <CreateResultDialog
        state={create}
        onOpenChange={(o) => {
          if (!o) setCreate({ kind: "idle" });
        }}
      />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function StatusBadge({ status }: { status: WaitlistStatus }) {
  if (status === "PENDING") {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-amber-500/40 bg-amber-500/10 text-[10px] uppercase tracking-wider text-amber-200"
      >
        <Clock className="size-3" />
        Pending
      </Badge>
    );
  }
  if (status === "APPROVED") {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-[10px] uppercase tracking-wider text-emerald-200"
      >
        <CheckCircle2 className="size-3" />
        Approved
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="gap-1 border-rose-500/40 bg-rose-500/10 text-[10px] uppercase tracking-wider text-rose-200"
    >
      Rejected
    </Badge>
  );
}

function CreateResultDialog({
  state,
  onOpenChange,
}: {
  state: CreateResult;
  onOpenChange: (open: boolean) => void;
}) {
  const [copied, setCopied] = React.useState(false);
  const open = state.kind === "done" || state.kind === "error";

  React.useEffect(() => {
    if (!open) {
      setCopied(false);
    }
  }, [open]);

  async function copyPassword() {
    if (state.kind !== "done") return;
    try {
      await navigator.clipboard.writeText(state.password);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API might be unavailable in some sandbox contexts.
      setCopied(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-neutral-800 bg-neutral-950 text-neutral-100 sm:max-w-md">
        {state.kind === "done" ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-neutral-50">
                <CheckCircle2 className="size-4 text-emerald-400" />
                Account created
              </DialogTitle>
              <DialogDescription className="text-neutral-400">
                A real User account was created. Share these credentials with
                the user out-of-band — the password is shown once and is not
                stored in plaintext.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 rounded-lg border border-neutral-800 bg-neutral-900/60 p-4">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
                  Email
                </p>
                <p className="font-mono text-sm text-neutral-200">
                  {state.email}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
                  Temporary password
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <code className="flex-1 rounded-md border border-neutral-800 bg-neutral-950 px-3 py-2 font-mono text-sm text-rose-200">
                    {state.password}
                  </code>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={copyPassword}
                    aria-label="Copy password"
                    className="border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800 hover:text-neutral-50"
                  >
                    {copied ? (
                      <Check className="size-4 text-emerald-400" />
                    ) : (
                      <Copy className="size-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <Alert className="border-amber-500/30 bg-amber-500/10 text-amber-200">
              <KeyRound className="size-4" />
              <AlertDescription className="text-xs">
                Tell the user to log in immediately and (in a future profile
                page) change this password. The plaintext is gone from the
                database — only the bcrypt hash remains.
              </AlertDescription>
            </Alert>

            <DialogFooter>
              <Button
                onClick={() => onOpenChange(false)}
                className="bg-rose-500 text-white hover:bg-rose-400"
              >
                Done
              </Button>
            </DialogFooter>
          </>
        ) : state.kind === "error" ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-neutral-50">
                <CircleAlert className="size-4 text-rose-400" />
                Couldn&apos;t create account
              </DialogTitle>
              <DialogDescription className="text-neutral-400">
                {state.message}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800 hover:text-neutral-50"
              >
                Close
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
