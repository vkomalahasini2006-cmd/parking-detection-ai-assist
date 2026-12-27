import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import heroGarageMidnight from "../../assets/images/hero_garage_midnight_1798103716355.jpg";
import Logo from "../brand/Logo";
import EdithMascot from "../mascot/EdithMascot";

export default function AuthLayout({
  title,
  subtitle,
  edithNote = "Your parking workspace is ready.",
  edithPose = "welcome",
  visualHeadline = "Every parking bay, clearly visible.",
  visualCopy = "Monitor occupancy, inspect camera frames, review daily trends, and collaborate with EDITH from one workspace.",
  children,
}) {
  return (
    <div className="flex min-h-screen bg-void text-ink">
      {/* Left Architectural Parking Visual Panel (Desktop) */}
      <aside className="relative hidden overflow-hidden border-r border-line lg:flex lg:w-[50%] xl:w-[53%] lg:flex-col lg:justify-between">
        <img
          src={heroGarageMidnight}
          alt="Modern underground parking garage illuminated with cool blue and subtle violet lighting"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Subtle aligned bay detection lines */}
        <svg
          viewBox="0 0 1600 900"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <polygon
            points="265,612 620,612 645,512 430,512"
            fill="rgba(52, 211, 153, 0.05)"
            stroke="#34D399"
            strokeWidth="1.75"
            strokeDasharray="10 8"
          />
          <polygon
            points="642,612 958,612 935,442 665,442"
            fill="rgba(139, 124, 246, 0.09)"
            stroke="#8B7CF6"
            strokeWidth="2"
          />
          <polygon
            points="980,612 1335,612 1170,512 955,512"
            fill="rgba(52, 211, 153, 0.05)"
            stroke="#34D399"
            strokeWidth="1.75"
            strokeDasharray="10 8"
          />
        </svg>

        {/* Measured contrast scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060913]/85 via-[#060913]/42 to-[#060913]/95"
        />

        {/* Top Brand Anchor */}
        <div className="relative z-10 flex items-center justify-between px-9 pt-8">
          <Link to="/" aria-label="Back to ParkVision AI home" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet/60 rounded-lg">
            <Logo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C7D2EC] transition-colors hover:text-ink"
          >
            <ArrowLeft size={14} />
            Back to website
          </Link>
        </div>

        {/* Bottom Editorial Statement + Subtle EDITH Assistant Cue */}
        <div className="relative z-10 px-9 pb-10">
          <h2 className="max-w-md text-3xl font-bold leading-tight tracking-tight text-ink xl:text-[34px] [text-wrap:balance]">
            {visualHeadline}
          </h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-[#C7D2EC]">
            {visualCopy}
          </p>

          <div className="mt-7 flex items-center gap-3.5 rounded-2xl border border-white/12 bg-[#0B1120]/75 px-4 py-3 backdrop-blur-md max-w-md">
            <EdithMascot pose={edithPose} animate className="h-12 w-12 shrink-0" label="EDITH assistant" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-violet-mist">EDITH · ParkVision AI</p>
              <p className="mt-0.5 text-xs leading-5 text-[#C7D2EC]">{edithNote}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Authentication Form Surface */}
      <main className="relative flex flex-1 flex-col justify-between overflow-y-auto bg-midnight bg-[radial-gradient(ellipse_70%_45%_at_50%_0%,rgba(139,124,246,0.10),transparent_70%)] px-5 py-6 sm:px-10 lg:px-14">
        {/* Mobile header */}
        <div className="flex items-center justify-between lg:hidden">
          <Link to="/" aria-label="Back to ParkVision AI home">
            <Logo />
          </Link>
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-body hover:text-ink">
            <ArrowLeft size={14} />
            Home
          </Link>
        </div>

        <div className="edith-stage-in mx-auto my-auto w-full max-w-[420px] py-10">
          {/* Demo Auth Notice */}
          <p className="text-xs font-medium text-violet-mist">
            Secure Workspace Sign-In
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
            {title}
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-body">{subtitle}</p>

          <div className="mt-7">{children}</div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-4 text-xs text-muted">
          <span>© 2026 ParkVision AI</span>
          <span>Ready for FastAPI authentication</span>
        </footer>
      </main>
    </div>
  );
}
