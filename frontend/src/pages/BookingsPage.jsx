import { useCallback, useEffect, useState } from "react";
import SlotMap from "../components/charts/SlotMap";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { useFacility } from "../context/FacilityContext";
import { api, assetUrl } from "../services/api";
import { formatStamp } from "../utils/format";

export default function BookingsPage() {
  const { status } = useFacility();
  const cameras = status?.cameras ?? [];
  const [cameraId, setCameraId] = useState("");
  const camera = cameras.find((c) => c.id === cameraId) ?? cameras[0];
  const [slot, setSlot] = useState(null);
  const [start, setStart] = useState("");
  const [minutes, setMinutes] = useState(60);
  const [bookings, setBookings] = useState([]);
  const [records, setRecords] = useState([]);
  const [message, setMessage] = useState("");

  const load = useCallback(() => Promise.all([api("/api/reservations"), api("/api/qr")])
    .then(([b, q]) => { setBookings(b); setRecords(q); }).catch((e) => setMessage(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const act = (task, done) => () => task().then(() => { setMessage(done); return load(); }).catch((e) => setMessage(e.message));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3 p-5">
        <h2 className="text-sm font-semibold text-ink">Reserve a space</h2>
        {camera ? (
          <>
            <select aria-label="Area" className="field" value={camera.id} onChange={(e) => { setCameraId(e.target.value); setSlot(null); }}>
              {cameras.map((c) => <option key={c.id} value={c.id}>{c.zone} · {c.name}</option>)}
            </select>
            <SlotMap slots={camera.slots} selected={slot?.id} onSelect={setSlot} />
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-muted">Start (blank = now)<input type="datetime-local" className="field" value={start} onChange={(e) => setStart(e.target.value)} /></label>
              <label className="text-xs text-muted">Minutes<input type="number" min="15" max="1440" className="field" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></label>
            </div>
            <Button disabled={!slot} onClick={act(() => api("/api/reservations", { method: "POST", json: {
              camera_id: camera.id, slot_id: slot.id, minutes, start: (start ? new Date(start) : new Date()).toISOString() } }), "Reserved.")}>
              {slot ? `Reserve ${slot.name}` : "Pick a space on the map"}
            </Button>
          </>
        ) : <p className="text-sm text-muted">No parking spaces are set up yet.</p>}
        {message && <p className="text-xs text-violet-mist">{message}</p>}
        <ul className="divide-y divide-line text-xs">
          {bookings.map((b) => (
            <li key={b.id} className="flex items-center justify-between py-2 text-body">
              <span>{b.zone} · {b.slot} · {formatStamp(b.start)} to {formatStamp(b.end)}</span>
              <button type="button" className="text-[#FCA5A5]" onClick={act(() => api(`/api/reservations/${b.id}`, { method: "DELETE" }), "Cancelled.")}>Cancel</button>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="h-fit p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">QR entry records</h2>
          <Button className="py-1.5 text-xs" onClick={act(() => api("/api/qr", { method: "POST" }), "Entry recorded.")}>New entry</Button>
        </div>
        <ul className="mt-3 divide-y divide-line">
          {records.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-3 text-xs text-body">
              <img src={assetUrl(`/api/qr/${r.code}.png`)} alt={`QR ${r.code}`} className="h-20 w-20 bg-white" />
              <span className="flex-1">{r.code}<br />In: {formatStamp(r.entry)}<br />{r.exit ? `Out: ${formatStamp(r.exit)}` : "Still parked"}</span>
              {!r.exit && <Button variant="secondary" className="py-1.5 text-xs" onClick={act(() => api(`/api/qr/${r.code}/exit`, { method: "POST" }), "Exit recorded.")}>Check out</Button>}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
