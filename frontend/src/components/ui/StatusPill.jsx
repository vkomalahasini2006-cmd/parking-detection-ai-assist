const tones = {
  occupied: "text-[#C4BCFC] bg-[#8B7CF6]/15",
  vacant: "text-[#6EE7B7] bg-[#34D399]/12",
  parked: "text-[#6EE7B7] bg-[#34D399]/12",
  exited: "text-body bg-elevated",
  vacated: "text-body bg-elevated",
  online: "text-[#6EE7B7] bg-[#34D399]/12",
  offline: "text-[#FCA5A5] bg-[#F87171]/12",
  demo: "text-[#C4BCFC] bg-[#8B7CF6]/15",
};

export default function StatusPill({ tone = "demo", dot = false, children }) {
  const dotColors = {
    online: "bg-[#34D399]",
    vacant: "bg-[#34D399]",
    parked: "bg-[#34D399]",
    occupied: "bg-[#8B7CF6]",
    demo: "bg-[#8B7CF6]",
    offline: "bg-[#F87171]",
    exited: "bg-[#7D8FB3]",
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium tracking-[0.01em] ${tones[tone] || tones.demo}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotColors[tone] || "bg-[#8B7CF6]"}`} />}
      {children}
    </span>
  );
}
