export default function ChartTip({ active, payload, label, suffix = "%" }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line-strong bg-elevated px-3 py-2 text-xs shadow-card">
      <p className="text-muted">{label}</p>
      <p className="mt-0.5 font-mono font-medium tabular-nums text-ink">
        {payload[0].value}
        {suffix}
      </p>
    </div>
  );
}
