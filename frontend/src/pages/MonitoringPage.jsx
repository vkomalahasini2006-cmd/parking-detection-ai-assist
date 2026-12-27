import { useState } from "react";
import { Link } from "react-router-dom";
import AvailabilityDonut from "../components/charts/AvailabilityDonut";
import SlotMap from "../components/charts/SlotMap";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import StatusPill from "../components/ui/StatusPill";
import { useAuth } from "../context/AuthContext";
import { useFacility } from "../context/FacilityContext";
import { api, assetUrl } from "../services/api";

export default function MonitoringPage() {
  const { status } = useFacility();
  const { isAdmin } = useAuth();
  const [chosen, setChosen] = useState("");
  const [error, setError] = useState("");
  const cameras = status?.cameras ?? [];
  const camera = cameras.find((c) => c.id === chosen) ?? cameras[0];

  if (!camera) {
    return (
      <Card className="p-6 text-sm text-body">
        {status ? <>No cameras yet. Add one on the <Link className="text-violet-mist" to="/app/layout">Layout page</Link>.</> : "Connecting…"}
      </Card>
    );
  }
  const free = camera.slots.filter((s) => s.status === "Vacant").length;
  const toggle = () =>
    api(`/api/cameras/${camera.id}/${camera.running ? "stop" : "start"}`, { method: "POST" })
      .then(() => setError("")).catch((err) => setError(err.message));

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-4">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <select aria-label="Select camera" className="field w-auto" value={camera.id} onChange={(e) => setChosen(e.target.value)}>
              {cameras.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.zone}</option>)}
            </select>
            <div className="flex items-center gap-3">
              <StatusPill tone={camera.online ? "online" : "offline"}>{camera.online ? "Online" : "Offline"}</StatusPill>
              {isAdmin && <Button className="py-1.5 text-xs" onClick={toggle}>{camera.running ? "Stop feed" : "Start feed"}</Button>}
            </div>
          </div>
          {(error || camera.error) && <p className="px-4 pb-2 text-xs text-[#FCA5A5]">{error || camera.error}</p>}
          {camera.running ? (
            <img key={camera.id} src={assetUrl(`/api/cameras/${camera.id}/stream`)} alt={`${camera.name} live feed`} className="w-full bg-void" />
          ) : (
            <p className="bg-void py-24 text-center text-sm text-muted">Feed is stopped.</p>
          )}
        </Card>
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-semibold text-ink">Floor map</h2>
          <SlotMap slots={camera.slots} />
        </Card>
      </div>
      <div className="space-y-4">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-ink">This camera</h2>
          <AvailabilityDonut available={free} total={camera.slots.length} />
          <p className="text-center text-xs text-body">Vehicles outside slots: {camera.violations.outside}</p>
          <p className="text-center text-xs text-body">Possible double parking: {camera.violations.double.length}</p>
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-ink">Slots</h2>
          <ul className="mt-2 divide-y divide-line text-xs">
            {camera.slots.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2">
                <span className="text-ink">{s.name} <span className="text-muted">{s.vehicle ?? ""}</span></span>
                <span className="text-muted">{s.since ? `${Math.round((Date.now() - new Date(s.since)) / 60000)} min · ` : ""}{s.status}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
