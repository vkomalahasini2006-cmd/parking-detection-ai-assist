import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

export default function AvailabilityDonut({ available, total }) {
  const occupied = Math.max(total - available, 0);
  const data = [
    { name: "Available", value: available },
    { name: "Occupied", value: occupied },
  ];

  return (
    <div className="relative mx-auto h-52 w-52">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius={68} outerRadius={86} startAngle={90} endAngle={-270} stroke="none">
            <Cell fill="#8B7CF6" />
            <Cell fill="#1C2744" />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="font-mono text-2xl font-medium tabular-nums tracking-tight text-ink">
            {available}
            <span className="text-base font-normal text-muted">/{total}</span>
          </p>
          <p className="text-xs font-medium text-muted">Available</p>
        </div>
      </div>
    </div>
  );
}
