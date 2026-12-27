import { ArrowRight, BarChart3, Camera, Check, Menu, ScanLine, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import heroGarageMidnight from "../assets/images/hero_garage_midnight_1798103716355.jpg";
import Logo from "../components/brand/Logo";
import EdithMascot from "../components/mascot/EdithMascot";
const facility = { totalSlots: 120, occupied: 48, available: 72, occupancyRate: 40, levels: [["P1",40,16],["P2",40,22],["P3",40,10]].map(([id,total,occupied]) => ({ id, name: `Level ${id}`, total, occupied, available: total - occupied })) }; // landing illustration only

const nav = [
  { href: "#home", label: "Home" },
  { href: "#features", label: "Features" },
  { href: "#how", label: "How It Works" },
  { href: "#about", label: "EDITH" },
];

const steps = [
  {
    n: "01",
    title: "Capture",
    detail: "Overhead and aisle cameras collect clear parking bay frames across each level.",
  },
  {
    n: "02",
    title: "Analyse",
    detail: "Computer vision classifies every marked bay boundary as occupied or vacant.",
  },
  {
    n: "03",
    title: "View Results",
    detail: "Live counts, historical logs, and EDITH insights stay synchronized across the workspace.",
  },
];

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.title = "ParkVision AI — Smarter Parking. Powered by AI.";
  }, []);

  return (
    <div className="min-h-screen bg-void text-ink">
      {/* Sticky Minimal Top Navigation (3-zone contract) */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#060913]/85 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-[1320px] items-center justify-between gap-8 px-5 sm:px-8">
          <a href="#home" aria-label="ParkVision AI home" className="shrink-0 whitespace-nowrap">
            <Logo />
          </a>

          <nav className="hidden items-center gap-8 text-sm font-medium text-body md:flex" aria-label="Primary navigation">
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="shrink-0 whitespace-nowrap transition-colors duration-150 hover:text-ink hover:underline hover:decoration-violet hover:underline-offset-8"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <Link
              to="/login"
              className="hidden shrink-0 whitespace-nowrap px-2 py-2 text-sm font-medium text-body transition-colors duration-150 hover:text-ink sm:inline-flex"
            >
              Login
            </Link>
            <Link
              to="/login"
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-violet px-4 py-2 text-sm font-semibold text-[#0A0D18] transition duration-150 hover:bg-violet-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet/60"
            >
              Get Started
              <ArrowRight size={15} />
            </Link>
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-surface text-ink md:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav className="border-t border-line bg-midnight px-5 py-3 md:hidden" aria-label="Mobile navigation">
            <div className="flex flex-col gap-1">
              {nav.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-body hover:bg-surface hover:text-ink"
                >
                  {item.label}
                </a>
              ))}
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="mt-1 rounded-lg px-3 py-2.5 text-sm font-semibold text-violet-mist hover:bg-surface"
              >
                Login / Get Started
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* 1. Cinematic Full-Bleed Architectural Hero */}
        <section id="home" className="relative overflow-hidden border-b border-white/[0.08]">
          <div className="relative min-h-[600px] w-full lg:min-h-[720px]">
            {/* Full-bleed midnight garage photograph */}
            <img
              src={heroGarageMidnight}
              alt="Luxury modern underground smart parking garage illuminated with cool blue and subtle violet architectural lighting"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-[58%_58%]"
            />

            {/* Subtle architectural bay detection outlines synced to the visible bays */}
            <svg
              viewBox="0 0 1600 900"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-85"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              <polygon
                points="265,612 620,612 645,512 430,512"
                fill="rgba(52, 211, 153, 0.06)"
                stroke="#34D399"
                strokeWidth="1.75"
                strokeDasharray="10 8"
              />
              <polygon
                points="642,612 958,612 935,442 665,442"
                fill="rgba(139, 124, 246, 0.08)"
                stroke="#8B7CF6"
                strokeWidth="2"
              />
              <polygon
                points="980,612 1335,612 1170,512 955,512"
                fill="rgba(52, 211, 153, 0.06)"
                stroke="#34D399"
                strokeWidth="1.75"
                strokeDasharray="10 8"
              />
            </svg>

            {/* Measured contrast scrim so headline reads cleanly over photography */}
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060913]/95 via-[#060913]/68 to-[#060913]/20"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#060913] to-transparent"
              aria-hidden="true"
            />

            {/* Hero content anchored cleanly left */}
            <div className="relative mx-auto flex min-h-[600px] max-w-[1320px] flex-col justify-between px-5 pb-12 pt-20 sm:px-8 lg:min-h-[720px] lg:pb-14 lg:pt-28">
              <div className="max-w-2xl">
                <p className="text-sm font-medium text-violet-mist">
                  Smart Parking Detection <span aria-hidden="true" className="mx-1.5 text-muted">·</span> Architectural Vision
                </p>
                <h1 className="mt-4 text-[clamp(2.75rem,5.6vw,4.75rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-ink [text-wrap:balance]">
                  Smarter Parking.{" "}
                  <span className="text-violet-mist">Powered by AI.</span>
                </h1>
                <p className="mt-6 max-w-lg text-base leading-7 text-[#C7D2EC] sm:text-[17px]">
                  AI-powered parking detection for effortless space management and real-time availability.
                </p>
                <div className="mt-9 flex flex-wrap items-center gap-3.5">
                  <Link
                    to="/app/dashboard"
                    className="inline-flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-violet px-6 text-sm font-semibold text-[#0A0D18] transition duration-150 hover:bg-violet-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet/60"
                  >
                    Explore Dashboard
                    <ArrowRight size={16} />
                  </Link>
                  <a
                    href="#how"
                    className="inline-flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/[0.06] px-6 text-sm font-semibold text-ink backdrop-blur-sm transition duration-150 hover:border-white/45 hover:bg-white/[0.12]"
                  >
                    How It Works
                  </a>
                </div>
              </div>

              {/* Minimal bay legend resting unobtrusively above bottom bar */}
              <div className="mt-16 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#C7D2EC]">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[#8B7CF6] bg-[#8B7CF6]/25" />
                  Bay 02 · Occupied
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-[#34D399] bg-[#34D399]/15" />
                  Bays 01 & 03 · Vacant
                </span>
                <span className="text-muted">Demonstration visual overlay</span>
              </div>
            </div>
          </div>

          {/* Full-width horizontal facility snapshot strip */}
          <div className="border-t border-white/[0.08] bg-[#080C18]">
            <div className="mx-auto grid max-w-[1320px] grid-cols-2 divide-y divide-white/[0.07] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="px-5 py-6 sm:px-8">
                <p className="text-xs font-medium text-muted">Total Parking Slots</p>
                <p className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-ink sm:text-3xl">{facility.totalSlots}</p>
              </div>
              <div className="px-5 py-6 sm:px-8">
                <p className="text-xs font-medium text-muted">Occupied Slots</p>
                <p className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-violet-mist sm:text-3xl">{facility.occupied}</p>
              </div>
              <div className="px-5 py-6 sm:px-8">
                <p className="text-xs font-medium text-muted">Available Slots</p>
                <p className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#6EE7B7] sm:text-3xl">{facility.available}</p>
              </div>
              <div className="px-5 py-6 sm:px-8">
                <p className="text-xs font-medium text-muted">Occupancy Rate</p>
                <p className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-ink sm:text-3xl">{facility.occupancyRate}%</p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Alternating Editorial Feature Showcase (no cloned card grid) */}
        <section id="features" className="scroll-mt-20 bg-midnight py-20 lg:py-28">
          <div className="mx-auto max-w-[1320px] space-y-20 px-5 sm:px-8">
            {/* Band A: Image-led Detection Showcase */}
            <div className="grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
              <div>
                <p className="text-xs font-medium text-violet-mist">01 · AI Vehicle Detection</p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-[38px] [text-wrap:balance]">
                  Visual slot boundaries on every uploaded aisle frame.
                </h2>
                <p className="mt-4 text-sm leading-7 text-body sm:text-[15px]">
                  Drop an aisle photograph directly into the optical inspector to preview occupied and vacant bay classifications with per-slot confidence scores — ready to connect to a FastAPI + YOLO vision service.
                </p>
                <Link
                  to="/app/detection"
                  className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-violet-mist transition-colors hover:text-ink"
                >
                  Open Detection Studio
                  <ArrowRight size={15} />
                </Link>
              </div>

              <div className="overflow-hidden rounded-2xl border border-line bg-void">
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={heroGarageMidnight}
                    alt="Cropped parking garage bay inspection preview"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-t from-void/95 via-void/70 to-transparent px-5 pb-4 pt-12 text-xs">
                    <span className="inline-flex items-center gap-2 font-mono text-ink">
                      <ScanLine size={14} className="text-violet-mist" />
                      P1-A39 · Occupied (98.1%)
                    </span>
                    <span className="font-mono text-[#6EE7B7]">P1-A38 / P1-A41 · Vacant</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Band B: Split Monitoring & Analytics Panels */}
            <div className="grid gap-8 border-t border-line pt-16 lg:grid-cols-2 lg:gap-12">
              <div className="flex flex-col justify-between gap-8">
                <div>
                  <p className="text-xs font-medium text-azure">02 · Real-Time Monitoring</p>
                  <h3 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-[30px]">
                    Multi-camera wall built for fast zone checks.
                  </h3>
                  <p className="mt-3 max-w-md text-sm leading-7 text-body">
                    Inspect heartbeat latency, uptime, and bay occupancy across CAM-01 to CAM-04. Stopped feeds are clearly shown as offline.
                  </p>
                  <Link
                    to="/app/monitoring"
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-azure transition-colors hover:text-ink"
                  >
                    <Camera size={15} />
                    Inspect Monitoring Console
                  </Link>
                </div>

                {/* Inline level utilization preview */}
                <div className="space-y-4 border-t border-line pt-6">
                  {facility.levels.map((level) => {
                    const pct = Math.round((level.occupied / level.total) * 100);
                    return (
                      <div key={level.id}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-ink">{level.name}</span>
                          <span className="font-mono tabular-nums text-body">
                            {level.occupied}/{level.total} occupied · {pct}%
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                          <div
                            className="h-full rounded-full bg-violet"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col justify-between gap-8 border-t border-line pt-8 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
                <div>
                  <p className="text-xs font-medium text-violet-mist">03 · Smart Analytics</p>
                  <h3 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-[30px]">
                    Historical trends and filterable parking ledgers.
                  </h3>
                  <p className="mt-3 max-w-md text-sm leading-7 text-body">
                    Compare daily and monthly occupancy peaks, filter records by zone or vehicle status, and download clean CSV reports in one click.
                  </p>
                  <Link
                    to="/app/analytics"
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-violet-mist transition-colors hover:text-ink"
                  >
                    <BarChart3 size={15} />
                    View Analytics & History
                  </Link>
                </div>

                {/* Compact typographic data highlights (no pill boxes) */}
                <div className="grid grid-cols-3 gap-6 border-t border-line pt-6">
                  <div>
                    <p className="font-mono text-2xl font-medium tabular-nums text-ink">68%</p>
                    <p className="mt-1 text-xs text-muted">Peak hour (11 AM)</p>
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-medium tabular-nums text-ink">Fri</p>
                    <p className="mt-1 text-xs text-muted">Busiest weekday</p>
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-medium tabular-nums text-ink">CSV</p>
                    <p className="mt-1 text-xs text-muted">Instant export</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Horizontal Pipeline Section */}
        <section id="how" className="scroll-mt-20 border-y border-line bg-dashboard-grid py-20">
          <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
            <div className="max-w-xl">
              <p className="text-xs font-medium text-violet-mist">How It Works</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-[36px] [text-wrap:balance]">
                From camera frame to real-time bay visibility.
              </h2>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {steps.map((step) => (
                <div key={step.n} className="border-t border-line-strong pt-6">
                  <span className="font-mono text-xs font-medium tabular-nums text-violet-mist">Step {step.n}</span>
                  <h3 className="mt-3 text-xl font-semibold text-ink">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-body">{step.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. EDITH Companion Spotlight */}
        <section id="about" className="scroll-mt-20 bg-edith-studio py-20 lg:py-28">
          <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="flex justify-center lg:justify-start">
              <div className="relative h-72 w-72 sm:h-80 sm:w-80">
                <EdithMascot pose="welcome" animate className="h-full w-full" label="EDITH AI parking companion" />
              </div>
            </div>

            <div className="max-w-xl">
              <p className="text-xs font-medium text-violet-mist">Meet EDITH</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-[40px] [text-wrap:balance]">
                Your intelligent parking companion.
              </h2>
              <p className="mt-4 text-sm leading-7 text-body sm:text-[15px]">
                Ask EDITH for current bay availability, peak traffic windows, camera health summaries, or parking management recommendations — structured cleanly for future Groq API integration.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-ink">
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-violet-mist" />
                  Conversation sidebar with search and New Chat
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-violet-mist" />
                  Copyable responses with timestamps and typing indicator
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-violet-mist" />
                  Answers grounded in your recorded parking data
                </li>
              </ul>
              <Link
                to="/app/assistant"
                className="mt-8 inline-flex h-11 items-center gap-2 rounded-xl bg-violet px-5 text-sm font-semibold text-[#0A0D18] transition hover:bg-violet-mist"
              >
                Talk to EDITH
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>

        {/* 5. Closing CTA */}
        <section className="border-t border-line bg-void py-20">
          <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-8 px-5 sm:px-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-[40px] [text-wrap:balance]">
                Ready to step inside the facility workspace?
              </h2>
              <p className="mt-3 text-sm leading-6 text-body sm:text-base">
                Explore all five operational views — Dashboard, Detection Studio, Live Monitoring, Analytics & History, and EDITH Assistant.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/app/dashboard"
                className="inline-flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-violet px-6 text-sm font-semibold text-[#0A0D18] transition hover:bg-violet-mist"
              >
                Explore Dashboard
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/app/detection"
                className="inline-flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-line-strong bg-surface px-6 text-sm font-semibold text-ink transition hover:border-violet/60 hover:bg-elevated"
              >
                Try Detection
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 6. Quiet Midnight Footer */}
      <footer className="border-t border-line bg-midnight">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <Logo />
            <p className="mt-2 text-xs text-muted">AI-powered parking detection and occupancy visibility.</p>
          </div>
          <nav className="flex flex-wrap items-center gap-6 text-sm font-medium text-muted" aria-label="Footer navigation">
            {nav.map((item) => (
              <a key={item.href} href={item.href} className="whitespace-nowrap transition-colors hover:text-ink">
                {item.label}
              </a>
            ))}
            <Link to="/app/dashboard" className="whitespace-nowrap transition-colors hover:text-ink">
              Dashboard
            </Link>
          </nav>
          <p className="text-xs text-muted">© 2026 ParkVision AI</p>
        </div>
      </footer>
    </div>
  );
}
