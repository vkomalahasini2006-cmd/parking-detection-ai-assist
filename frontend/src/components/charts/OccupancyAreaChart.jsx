import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartTip from "./ChartTip";

export default function OccupancyAreaChart({ data }) {
  return (
    <div className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="occupancyFillDark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8B7CF6" stopOpacity={0.34} />
              <stop offset="100%" stopColor="#8B7CF6" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1D2742" vertical={false} />
          <XAxis dataKey="time" tick={{ fill: "#7D8FB3", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fill: "#7D8FB3", fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip content={<ChartTip />} />
          <Area
            type="monotone"
            dataKey="occupancy"
            stroke="#8B7CF6"
            strokeWidth={2.25}
            fill="url(#occupancyFillDark)"
            activeDot={{ r: 4.5, fill: "#F1F5FF", stroke: "#8B7CF6", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
