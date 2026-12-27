import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartTip from "./ChartTip";

export default function MonthlyLineChart({ data }) {
  return (
    <div className="h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="#1D2742" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#7D8FB3", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fill: "#7D8FB3", fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip content={<ChartTip />} />
          <Line
            type="monotone"
            dataKey="occupancy"
            stroke="#7EA8FF"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: "#8B7CF6", stroke: "#0B1120", strokeWidth: 1.5 }}
            activeDot={{ r: 5.5, fill: "#C4BCFC" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
