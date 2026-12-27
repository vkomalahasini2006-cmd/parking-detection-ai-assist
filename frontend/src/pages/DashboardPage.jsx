import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import OccupancyAreaChart from "../components/charts/OccupancyAreaChart";
import Card from "../components/ui/Card";
import { useFacility } from "../context/FacilityContext";
import { api } from "../services/api";
import { formatStamp } from "../utils/format";

export default function DashboardPage() {
  const { status, connected } = useFacility();
  const [day, setDay] = useState(null);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = () =>
      Promise.all([api("/api/analytics?days=1"), api("/api/events?days=1")])
        .then(([a, e]) => { setDay(a); setEvents(e.slice(0, 8)); setError(""); })
        .catch((err) => setError(err.message));
    load();
    const timer = window.setInterval(load, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const totals = status?.totals;
  const cards = [
    ["Total slots", totals?.total],
    ["Occupied", totals?.occupied],
    ["Available", totals?.available],
    ["Reserved", totals?.reserved],
    ["Unknown (camera off)", totals?.unknown],
    ["Occupancy", totals?.occupancy_rate == null ? null : `${totals.occupancy_rate}%`],
  ];
  const trend = (day?.hourly ?? []).map((h) => ({ time: `${h.hour}:00`, occupancy: h.occupancy }));

  return (
    <div className="space-y-4">
      <p className="font-mono text-xs text-violet-mist">{connected ? "LIVE DATA" : "CONNECTING…"}</p>
      {error && <Card className="p-4 text-sm text-[#FCA5A5]">{error}</Card>}
      {totals?.total === 0 && (
        <Card className="p-4 text-sm text-body">
          No parking slots yet. An admin can add a camera and mark slots on the <Link className="text-violet-mist" to="/app/layout">Layout page</Link>.
        </Card>
      )}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cards.map(([label, value]) => (
          <Card key={label} className="p-4">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-2 font-mono text-3xl tabular-nums text-ink">{value ?? "—"}</p>
          </Card>
        ))}
      </section>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold text-ink">Occupancy by hour, last 24 hours (%)</h2>
          {trend.length ? <OccupancyAreaChart data={trend} /> : <p className="py-16 text-center text-sm text-muted">No history recorded yet.</p>}
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-ink">Zones</h2>
          {(status?.zones ?? []).map((z) => (
            <div key={z.name} className="mt-3">
              <div className="flex justify-between text-xs"><span className="text-ink">{z.name}</span><span className="text-body">{z.available} free of {z.total}</span></div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-inset">
                <div className="h-full bg-violet" style={{ width: `${(100 * z.occupied) / z.total}%` }} />
              </div>
            </div>
          ))}
          <h2 className="mt-6 text-sm font-semibold text-ink">Recent activity</h2>
          {!events.length && <p className="mt-2 text-xs text-muted">No events yet.</p>}
          <ul className="mt-2 divide-y divide-line text-xs">
            {events.map((e) => (
              <li key={e.id} className="py-2">
                <p className="text-ink">{e.message ?? `${e.slot}: ${e.vehicle ?? "vehicle"} ${e.type === "entry" ? "entered" : "left"}`}</p>
                <p className="text-muted">{e.zone} · {formatStamp(e.ts)}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
