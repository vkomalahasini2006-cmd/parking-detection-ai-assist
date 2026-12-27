import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartTip from "./ChartTip";

export default function DailyBarChart({ data, dense = false }) {
  return (
    <div className="h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="#1D2742" vertical={false} />
          <XAxis
            dataKey="label"
            interval={dense ? 4 : 0}
            tick={{ fill: "#7D8FB3", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis domain={[0, 100]} tick={{ fill: "#7D8FB3", fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip content={<ChartTip />} cursor={{ fill: "rgba(139, 124, 246, 0.08)" }} />
          <Bar dataKey="occupancy" fill="#8B7CF6" radius={[6, 6, 0, 0]} maxBarSize={dense ? 16 : 36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
