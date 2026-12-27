import { useCallback, useState, useEffect, useRef } from "react";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { useAuth } from "../context/AuthContext";
import { useFacility } from "../context/FacilityContext";
import { SAMPLE_IMAGES, SAMPLE_VIDEO, fetchSampleFile } from "../data/samples";
import { api, assetUrl } from "../services/api";

const blank = { name: "", zone: "", source: "" };

export default function LayoutPage() {
  const { isAdmin } = useAuth();
  const { status } = useFacility();
  const [cameraId, setCameraId] = useState("");
  const [form, setForm] = useState(blank);
  const [slots, setSlots] = useState([]);
  const [points, setPoints] = useState([]);
  const [frame, setFrame] = useState("");
  const [message, setMessage] = useState("");

  const touched = useRef(false); // once the user picks or saves a camera, never auto-switch
  const load = useCallback(async (id) => {
    touched.current = true;
    setCameraId(id);
    setPoints([]);
    setMessage("");
    if (!id) { setForm(blank); setSlots([]); setFrame(""); return; }
    const camera = await api(`/api/cameras/${id}`);
    setForm({ name: camera.name, zone: camera.zone, source: camera.source });
    setSlots(camera.slots);
    setFrame(camera.source ? assetUrl(`/api/cameras/${id}/frame?v=${Date.now()}`) : "");
  }, []);

  const first = status?.cameras?.[0]?.id;
  useEffect(() => { if (isAdmin && first && !touched.current) load(first).catch((e) => setMessage(e.message)); }, [isAdmin, Boolean(first)]); // eslint-disable-line

  if (!isAdmin) return <Card className="p-6 text-sm text-body">Only an administrator can edit parking layouts.</Card>;

  const run = (task) => () => task().catch((e) => setMessage(e.message));

  const saveCamera = run(async () => {
    const camera = await api(cameraId ? `/api/cameras/${cameraId}` : "/api/cameras", { method: cameraId ? "PUT" : "POST", json: form });
    await load(camera.id);
    setMessage("Camera saved.");
  });

  function click(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const next = [...points, [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height]
      .map((v) => Math.min(1, Math.max(0, v)))];
    if (next.length < 4) return setPoints(next);
    let n = slots.length + 1;
    while (slots.some((s) => s.name === `S${String(n).padStart(2, "0")}`)) n += 1;
    setSlots([...slots, { name: `S${String(n).padStart(2, "0")}`, reserved: false, polygon: next }]);
    setPoints([]);
  }

  const update = (index, patch) => setSlots(slots.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-4">
        <Card className="grid gap-3 p-4 sm:grid-cols-2">
          <select aria-label="Camera" className="field" value={cameraId} onChange={(e) => load(e.target.value).catch((x) => setMessage(x.message))}>
            <option value="">+ New camera</option>
            {(status?.cameras ?? []).map((c) => <option key={c.id} value={c.id}>{c.name} · {c.zone}</option>)}
          </select>
          <input className="field" placeholder="Camera name" value={form.name} onChange={(e) => { touched.current = true; setForm({ ...form, name: e.target.value }); }} />
          <input className="field" placeholder="Floor / zone (e.g. Level P1)" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} />
          <input className="field" placeholder="Source: 0 for webcam, or RTSP URL" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button onClick={saveCamera} disabled={!form.name || !form.zone}>Save camera</Button>
            {cameraId && (
              <>
                <label className="inline-flex cursor-pointer items-center rounded-xl border border-line px-4 text-sm text-ink">
                  Upload video or photo
                  <input type="file" accept="video/*,image/*" className="hidden" onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    const body = new FormData();
                    body.append("file", file);
                    run(async () => { await api(`/api/cameras/${cameraId}/upload`, { method: "POST", body }); await load(cameraId); })();
                  }} />
                </label>
                <Button variant="secondary" className="py-1.5 text-xs" onClick={run(async () => {
                  setMessage(`Loading ${SAMPLE_VIDEO.name}…`);
                  const sampleFile = await fetchSampleFile(SAMPLE_VIDEO);
                  const body = new FormData();
                  body.append("file", sampleFile);
                  await api(`/api/cameras/${cameraId}/upload`, { method: "POST", body });
                  await load(cameraId);
                  setMessage(`Loaded sample video: ${SAMPLE_VIDEO.name}`);
                })}>Use sample video</Button>
                <select
                  aria-label="Use sample photo"
                  className="field w-auto py-1.5 text-xs"
                  defaultValue=""
                  onChange={(e) => {
                    const chosen = SAMPLE_IMAGES.find((s) => s.id === e.target.value);
                    e.target.value = "";
                    if (!chosen) return;
                    run(async () => {
                      setMessage(`Loading ${chosen.label}…`);
                      const sampleFile = await fetchSampleFile(chosen);
                      const body = new FormData();
                      body.append("file", sampleFile);
                      await api(`/api/cameras/${cameraId}/upload`, { method: "POST", body });
                      await load(cameraId);
                      setMessage(`Loaded sample photo: ${chosen.label}`);
                    })();
                  }}
                >
                  <option value="">Use sample photo…</option>
                  {SAMPLE_IMAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
                <Button variant="ghost" onClick={run(async () => {
                  if (!window.confirm("Delete this camera and its slots?")) return;
                  await api(`/api/cameras/${cameraId}`, { method: "DELETE" });
                  await load("");
                })}>Delete camera</Button>
              </>
            )}
          </div>
          {message && <p className="text-xs text-violet-mist sm:col-span-2">{message}</p>}
        </Card>
        {frame && (
          <Card className="p-4">
            <p className="mb-2 text-xs text-muted">Click the four corners of a space, in order around it. {points.length}/4</p>
            <div className="relative cursor-crosshair" onClick={click}>
              <img src={frame} alt="Camera view" className="block w-full select-none" draggable="false" />
              <svg viewBox="0 0 1 1" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                {slots.map((s) => <polygon key={s.name} points={s.polygon.join(" ")} fill="rgba(139,124,246,.25)" stroke="#8B7CF6" strokeWidth="2" vectorEffect="non-scaling-stroke" />)}
                <polyline points={points.join(" ")} fill="none" stroke="#FBBF24" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                {points.map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r="0.006" fill="#FBBF24" />)}
              </svg>
            </div>
          </Card>
        )}
      </div>
      <Card className="h-fit p-4">
        <h2 className="text-sm font-semibold text-ink">Slots ({slots.length})</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" className="py-1.5 text-xs" disabled={!frame} onClick={run(async () => {
            const found = await api(`/api/cameras/${cameraId}/suggest`);
            if (found.length) setSlots(found);
            setMessage(found.length ? `${found.length} spaces suggested. Check them, then save.` : "The model found no spaces. Draw them by hand.");
          })}>Suggest with AI</Button>
          <Button className="py-1.5 text-xs" disabled={!cameraId} onClick={run(async () => {
            setSlots(await api(`/api/cameras/${cameraId}/slots`, { method: "PUT", json: slots }));
            setMessage("Layout saved. Start the feed on Live Monitoring.");
          })}>Save layout</Button>
          {points.length > 0 && <Button variant="ghost" className="py-1.5 text-xs" onClick={() => setPoints([])}>Cancel points</Button>}
        </div>
        <ul className="mt-3 max-h-[60vh] space-y-2 overflow-auto">
          {slots.map((s, i) => (
            <li key={s.id ?? i} className="flex items-center gap-2 text-xs text-body">
              <input className="field py-1" value={s.name} maxLength={20} onChange={(e) => update(i, { name: e.target.value })} />
              <label className="inline-flex items-center gap-1"><input type="checkbox" checked={s.reserved} onChange={(e) => update(i, { reserved: e.target.checked })} />Reserved</label>
              <button type="button" className="text-[#FCA5A5]" onClick={() => setSlots(slots.filter((_, j) => j !== i))}>Remove</button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
