import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { SiteHeader } from "@/components/architecture/site-header";
import { Hero } from "@/components/architecture/hero";
import { DecisionCallout } from "@/components/architecture/decision-callout";
import { SystemArchitecture } from "@/components/architecture/system-architecture";
import { RepoTree } from "@/components/architecture/repo-tree";
import { Phase1Mvp } from "@/components/architecture/phase1-mvp";
import { ApiContracts } from "@/components/architecture/api-contracts";
import { Consent } from "@/components/architecture/consent";
import { Roadmap } from "@/components/architecture/roadmap";
import { RealityCheck } from "@/components/architecture/reality-check";
import { StudioGate, type StudioSession } from "@/components/studio/studio-gate";
import { AdminPanel } from "@/components/auth/admin-panel";
import { Github, Heart } from "lucide-react";

/**
 * animated-self — single-page architecture document + control-panel mockup.
 *
 * The page is a Server Component. The architecture / documentation sections
 * (hero, decision, system architecture, repo tree, phase 1 MVP, API contracts,
 * consent, roadmap, reality check) are PUBLIC — anyone can read the docs.
 *
 * The interactive Studio panels are gated: page.tsx calls getServerSession and
 * passes a serializable session snapshot to <StudioGate>, which renders the
 * StudioSection when logged in (USER or ADMIN) or a "log in to use the studio"
 * prompt when logged out.
 *
 * When the session user is an ADMIN, <AdminPanel> is mounted above the
 * architecture docs (admin-only waitlist review + account creation).
 *
 * Dark studio aesthetic, mobile-first, sticky header + sticky footer.
 */
export default async function Page() {
  const session = (await getServerSession(authOptions)) as StudioSession | null;
  const isAdmin = session?.user?.role === "ADMIN";

  return (
    <div className="flex min-h-screen flex-col bg-neutral-950 text-neutral-100">
      <SiteHeader />

      <main className="flex-1">
        {isAdmin ? <AdminPanel /> : null}

        <Hero />
        <DecisionCallout />
        <SystemArchitecture />
        <RepoTree />
        <Phase1Mvp />
        <ApiContracts />
        <Consent />
        <Roadmap />
        <RealityCheck />

        <StudioGate session={session} />
      </main>

      <Footer />
    </div>
  );
}

function Footer() {
  return (
    <footer
      className="mt-auto border-t border-neutral-800 bg-neutral-950"
      aria-labelledby="footer-heading"
    >
      <h2 id="footer-heading" className="sr-only">
        Footer
      </h2>
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-md bg-rose-500/15 font-mono text-rose-300">
              a
            </span>
            <div>
              <p className="text-sm font-semibold text-neutral-200">
                animated-self
              </p>
              <p className="text-xs text-neutral-500">
                Neural reenactment for creators who won&apos;t show their face.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-neutral-500">
            <a
              href="#hero"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-neutral-200"
            >
              <Github className="size-3.5" />
              repo
            </a>
            <span className="inline-flex items-center gap-1.5">
              <Heart className="size-3.5 text-rose-400" />
              phase 1 MVP · no cloud round-trip
            </span>
          </div>
        </div>
        <p className="mt-6 text-[11px] leading-relaxed text-neutral-600">
          The browser captures webcam/mic and extracts pose; all neural
          inference is local Python on a CUDA GPU. Source of truth for the API
          is{" "}
          <code className="rounded bg-neutral-900 px-1 py-0.5 font-mono text-neutral-400">
            engine/models.py
          </code>
          , mirrored in{" "}
          <code className="rounded bg-neutral-900 px-1 py-0.5 font-mono text-neutral-400">
            contracts/types.ts
          </code>{" "}
          and{" "}
          <code className="rounded bg-neutral-900 px-1 py-0.5 font-mono text-neutral-400">
            contracts/openapi.yaml
          </code>
          .
        </p>
      </div>
    </footer>
  );
}
