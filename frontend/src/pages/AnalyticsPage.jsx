import { useEffect, useState } from "react";
import DailyBarChart from "../components/charts/DailyBarChart";
import MonthlyLineChart from "../components/charts/MonthlyLineChart";
import OccupancyAreaChart from "../components/charts/OccupancyAreaChart";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { api, assetUrl } from "../services/api";
import { formatStamp } from "../utils/format";

const Empty = () => <p className="py-12 text-center text-sm text-muted">No data recorded yet.</p>;

export default function AnalyticsPage() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  const [events, setEvents] = useState([]);
  const [forecast, setForecast] = useState(null);
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("English");
  const [report, setReport] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api(`/api/analytics?days=${days}`), api(`/api/events?days=${days}`), api("/api/forecast")])
      .then(([a, e, f]) => { setData(a); setEvents(e); setForecast(f); setError(""); })
      .catch((err) => setError(err.message));
  }, [days]);

  function write(period) {
    setBusy(true);
    api(`/api/report/summary?period=${period}&language=${language}`)
      .then((r) => setReport(r.reply)).catch((e) => setReport(e.message)).finally(() => setBusy(false));
  }

  const shown = events.filter((e) => Object.values(e).join(" ").toLowerCase().includes(query.toLowerCase()));
  const metrics = [
    ["Average occupancy", data?.average == null ? "—" : `${data.average}%`],
    ["Peak hour", data?.peakHour == null ? "—" : `${data.peakHour}:00`],
    ["Entries / exits", data ? `${data.entries} / ${data.exits}` : "—"],
    ["Average stay", data?.averageStayMinutes == null ? "—" : `${data.averageStayMinutes} min`],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {[1, 7, 30, 365].map((d) => <Button key={d} variant={d === days ? "primary" : "secondary"} className="py-2 text-xs" onClick={() => setDays(d)}>{d === 1 ? "24 hours" : `${d} days`}</Button>)}
        <a className="ml-auto text-sm font-semibold text-violet-mist" href={assetUrl(`/api/report.csv?days=${days}`)}>Download CSV</a>
      </div>
      {error && <Card className="p-4 text-sm text-[#FCA5A5]">{error}</Card>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metrics.map(([label, value]) => <Card key={label} className="p-4"><p className="text-xs text-muted">{label}</p><p className="mt-1 font-mono text-2xl text-ink">{value}</p></Card>)}
      </div>
      <Card className="p-5"><h3 className="text-sm font-semibold text-ink">Daily occupancy (%)</h3>
        {data?.daily.length ? <DailyBarChart dense={data.daily.length > 10} data={data.daily.map((d) => ({ ...d, label: d.date.slice(5) }))} /> : <Empty />}</Card>
      <Card className="p-5"><h3 className="text-sm font-semibold text-ink">Monthly occupancy, last 12 months (%)</h3>
        {data?.monthly.length ? <MonthlyLineChart data={data.monthly} /> : <Empty />}</Card>
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-ink">Tomorrow's expected demand (%)</h3>
        <p className="mb-2 text-xs text-muted">{forecast?.note}</p>
        {forecast?.hours.length ? <OccupancyAreaChart data={forecast.hours.map((h) => ({ time: `${h.hour}:00`, occupancy: h.occupancy }))} /> : null}
      </Card>
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="mr-auto text-sm font-semibold text-ink">Written report</h3>
          <select aria-label="Report language" className="field w-auto" value={language} onChange={(e) => setLanguage(e.target.value)}>
            {["English", "Telugu", "Hindi"].map((l) => <option key={l}>{l}</option>)}
          </select>
          <Button disabled={busy} className="py-2 text-xs" onClick={() => write("daily")}>Daily</Button>
          <Button disabled={busy} className="py-2 text-xs" onClick={() => write("monthly")}>Monthly</Button>
        </div>
        {report && <p className="mt-3 whitespace-pre-wrap text-sm text-body">{report}</p>}
      </Card>
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-ink">History</h3>
        <input className="field mt-3" placeholder="Search slot, zone, vehicle, event…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="mt-3 max-h-96 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-muted"><tr><th className="py-2">Time</th><th>Event</th><th>Zone</th><th>Slot</th><th>Vehicle</th><th>Stay</th></tr></thead>
            <tbody className="divide-y divide-line text-body">
              {shown.map((e) => <tr key={e.id}><td className="py-2">{formatStamp(e.ts)}</td><td>{e.message ?? e.type}</td><td>{e.zone}</td><td>{e.slot}</td><td>{e.vehicle}</td><td>{e.duration_s == null ? "" : `${Math.round(e.duration_s / 60)} min`}</td></tr>)}
            </tbody>
          </table>
          {!shown.length && <Empty />}
        </div>
      </Card>
    </div>
  );
}
