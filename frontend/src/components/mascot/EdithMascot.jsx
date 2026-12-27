import { useEffect, useState } from "react";
import edithListening from "../../assets/images/edith_dark_listening_1798103718693.jpg";
import edithResponding from "../../assets/images/edith_dark_responding_1798103718485.jpg";
import edithThinking from "../../assets/images/edith_dark_thinking_1798103718730.jpg";
import edithWelcome from "../../assets/images/edith_dark_welcome_1798103718606.jpg";

const MASCOT_SRCS = {
  welcome: edithWelcome,
  listening: edithListening,
  thinking: edithThinking,
  responding: edithResponding,
};

const POSE_KEYS = ["welcome", "listening", "thinking", "responding"];

const BLINK_ZONES = {
  welcome: { top: "24.5%", left: "41.5%", width: "17.5%", height: "7.5%" },
  listening: { top: "25.5%", left: "47.5%", width: "15.5%", height: "8.5%" },
};

function EdithFallback({ className = "" }) {
  return (
    <div
      className={`grid place-items-center rounded-2xl bg-elevated text-ink ${className}`}
      aria-label="EDITH mascot"
    >
      <svg viewBox="0 0 64 64" className="h-2/3 w-2/3" aria-hidden="true">
        <rect x="14" y="16" width="36" height="28" rx="12" fill="#E8EDFA" />
        <rect x="20" y="22" width="24" height="16" rx="7" fill="#0B1120" />
        <circle cx="27" cy="30" r="2.2" fill="#F1F5FF" />
        <circle cx="37" cy="30" r="2.2" fill="#F1F5FF" />
        <circle cx="11" cy="30" r="3" fill="#8B7CF6" />
        <circle cx="53" cy="30" r="3" fill="#8B7CF6" />
      </svg>
    </div>
  );
}

/**
 * Standard EDITH mascot with smooth pose cross-fading and optional idle float.
 */
export default function EdithMascot({
  pose = "welcome",
  className = "",
  label = "EDITH",
  blend = true,
  animate = false,
}) {
  const [failed, setFailed] = useState(false);
  const src = MASCOT_SRCS[pose] || MASCOT_SRCS.welcome;

  if (failed) return <EdithFallback className={className} />;

  return (
    <img
      src={src}
      alt={label}
      aria-hidden={!label}
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`select-none object-contain transition duration-300 ${
        blend ? "blend-dark-mascot" : ""
      } ${animate ? "edith-idle" : ""} ${className}`}
    />
  );
}

/**
 * Full living virtual companion stage for EDITH.
 * Layers all 4 poses for zero-flicker cross-fading, adds subtle floating,
 * natural visor blinking, thinking orbit ring, listening ripples, and tap reaction.
 */
export function EdithCompanionStage({
  pose = "welcome",
  sizeClass = "h-60 w-60 sm:h-72 sm:w-72",
  interactive = true,
  onInteract,
}) {
  const [failedMap, setFailedMap] = useState({});
  const [hopping, setHopping] = useState(false);

  useEffect(() => {
    if (!hopping) return undefined;
    const timer = window.setTimeout(() => setHopping(false), 540);
    return () => window.clearTimeout(timer);
  }, [hopping]);

  const anyFailed = Object.keys(failedMap).length === POSE_KEYS.length;
  if (anyFailed) return <EdithFallback className={sizeClass} />;

  const poseMotion =
    pose === "thinking"
      ? "edith-thinking"
      : pose === "listening"
        ? "edith-listening"
        : pose === "responding"
          ? "edith-responding"
          : "edith-idle";

  const blinkZone = BLINK_ZONES[pose];

  function handleTap() {
    if (!interactive) return;
    setHopping(true);
    onInteract?.();
  }

  return (
    <div className={`relative mx-auto flex select-none flex-col items-center justify-center ${sizeClass}`}>
      {/* Subtle ambient violet aura behind the white ceramic mascot */}
      <div
        aria-hidden="true"
        className={`edith-aura pointer-events-none absolute inset-4 rounded-full transition-colors duration-500 ${
          pose === "thinking"
            ? "bg-[radial-gradient(circle,rgba(139,124,246,0.34)_0%,rgba(126,168,255,0.14)_45%,transparent_72%)]"
            : pose === "listening"
              ? "bg-[radial-gradient(circle,rgba(126,168,255,0.30)_0%,rgba(139,124,246,0.14)_45%,transparent_72%)]"
              : "bg-[radial-gradient(circle,rgba(139,124,246,0.24)_0%,rgba(139,124,246,0.06)_50%,transparent_74%)]"
        }`}
      />

      {/* Listening sound ripples */}
      {pose === "listening" && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-8 flex items-center justify-center">
          <span className="edith-ripple absolute inset-0 rounded-full border border-azure/45" />
          <span className="edith-ripple-delay absolute inset-0 rounded-full border border-violet/35" />
        </div>
      )}

      {/* Refined orbiting thinking ring */}
      {pose === "thinking" && (
        <div aria-hidden="true" className="edith-orbit pointer-events-none absolute inset-2">
          <span className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 rounded-full bg-violet shadow-[0_0_12px_rgba(139,124,246,0.9)]" />
          <span className="absolute bottom-3 right-3 h-1.5 w-1.5 rounded-full bg-azure" />
          <span className="absolute left-1/2 top-1/2 h-[92%] w-[92%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-violet/25" />
        </div>
      )}

      {/* Cross-fading layered mascot body */}
      <button
        type="button"
        onClick={handleTap}
        aria-label={`EDITH is ${pose}. Click to say hello.`}
        className={`relative z-10 h-full w-full rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet/50 ${
          interactive ? "cursor-pointer" : "cursor-default"
        } ${hopping ? "edith-hop" : poseMotion}`}
      >
        {POSE_KEYS.map((key) => {
          const active = pose === key;
          if (failedMap[key]) return null;
          return (
            <img
              key={key}
              src={MASCOT_SRCS[key]}
              alt={active ? `EDITH mascot ${key} pose` : ""}
              aria-hidden={!active}
              draggable={false}
              referrerPolicy="no-referrer"
              onError={() => setFailedMap((prev) => ({ ...prev, [key]: true }))}
              className={`absolute inset-0 h-full w-full object-contain blend-dark-mascot transition-all duration-300 ease-out ${
                active ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"
              }`}
            />
          );
        })}

        {/* Natural subtle visor blink overlay (positioned over EDITH's dark visor eyes) */}
        {blinkZone && (
          <span
            aria-hidden="true"
            style={blinkZone}
            className="edith-blink pointer-events-none absolute rounded-full bg-[#090E1C]"
          />
        )}
      </button>

      {/* Soft grounded shadow beneath the floating character */}
      <span
        aria-hidden="true"
        className="edith-shadow pointer-events-none -mt-3 h-3 w-1/2 rounded-full bg-black/55 blur-md"
      />
    </div>
  );
}

export function EdithAvatar({ pose = "welcome", className = "h-9 w-9", ring = true }) {
  const [failed, setFailed] = useState(false);
  const src = MASCOT_SRCS[pose] || MASCOT_SRCS.welcome;

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-midnight transition-transform duration-200 ${
        ring ? "ring-1 ring-line-strong" : ""
      } ${className}`}
    >
      {failed ? (
        <span className="text-xs font-bold text-violet-mist">E</span>
      ) : (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-[155%] w-[155%] max-w-none object-cover object-[center_30%] transition-opacity duration-200"
        />
      )}
    </span>
  );
}
