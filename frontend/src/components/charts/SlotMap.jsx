const COLOURS = { Occupied: "#8B7CF6", Vacant: "#34D399", Reserved: "#FBBF24", Unknown: "#7D8FB3" };

/** Floor map drawn from the slot outlines of one camera view. Click a slot to pick it. */
export default function SlotMap({ slots, selected, onSelect }) {
  if (!slots.length) return <p className="py-8 text-center text-sm text-muted">No slots marked for this camera.</p>;
  return (
    <div>
      <svg viewBox="0 0 1600 900" className="w-full rounded-xl border border-line bg-void" role="img" aria-label="Parking floor map">
        {slots.map((slot) => {
          const points = slot.polygon.map(([x, y]) => `${x * 1600},${y * 900}`).join(" ");
          const cx = (slot.polygon.reduce((s, p) => s + p[0], 0) / slot.polygon.length) * 1600;
          const cy = (slot.polygon.reduce((s, p) => s + p[1], 0) / slot.polygon.length) * 900;
          const colour = COLOURS[slot.status];
          return (
            <g key={slot.id} onClick={() => onSelect?.(slot)} className={onSelect ? "cursor-pointer" : ""}>
              <title>{`${slot.name}: ${slot.status}`}</title>
              <polygon points={points} fill={colour} fillOpacity={selected === slot.id ? 0.65 : 0.25} stroke={colour} strokeWidth="4" />
              <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fill="#F1F5FF" fontSize="26">{slot.name}</text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted">
        {Object.entries(COLOURS).map(([name, colour]) => (
          <span key={name} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: colour }} />{name}
          </span>
        ))}
      </div>
    </div>
  );
}
