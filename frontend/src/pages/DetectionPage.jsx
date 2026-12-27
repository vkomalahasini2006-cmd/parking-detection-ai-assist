import { Eye, EyeOff, ImagePlus, RotateCcw, ScanLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import DetectionStage from "../components/detection/DetectionStage";
import Button from "../components/ui/Button";
import StatusPill from "../components/ui/StatusPill";
import { SAMPLE_IMAGES, fetchSampleFile } from "../data/samples";
import { detectVehicles } from "../services/detectionApi";

const DEFAULT_SAMPLE = SAMPLE_IMAGES[0];

export default function DetectionPage() {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(DEFAULT_SAMPLE.url);
  const [file, setFile] = useState({ sample: true, meta: DEFAULT_SAMPLE, name: DEFAULT_SAMPLE.name });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);
  const [activeSlotId, setActiveSlotId] = useState("");

  useEffect(() => {
    return () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function acceptFile(next) {
    if (!next || !next.type?.startsWith("image/")) {
      setError("Please select a valid image file (JPG, PNG, or WebP).");
      return;
    }
    setError("");
    setResult(null);
    setActiveSlotId("");
    setPreview(URL.createObjectURL(next));
    setFile(next);
  }

  function pickSample(sample) {
    setError("");
    setResult(null);
    setActiveSlotId("");
    setPreview(sample.url);
    setFile({ sample: true, meta: sample, name: sample.name });
  }

  function resetToSample() {
    pickSample(DEFAULT_SAMPLE);
  }

  async function runDetection() {
    setLoading(true);
    setError("");
    try {
      const target = file instanceof File ? file : await fetchSampleFile(file?.meta || DEFAULT_SAMPLE);
      const next = await detectVehicles(target);
      setResult(next);
      setShowOverlay(true);
    } catch (err) {
      setResult(null);
      setError(err.message || "Detection could not be completed.");
    } finally {
      setLoading(false);
    }
  }

  const slots = result?.slots ?? [];

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      {/* Main Optical Canvas (image-centric dominant viewport) */}
      <div className="flex min-w-0 flex-1 flex-col overflow-auto p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-ink">Optical Inspection Stage</h2>
            <p className="mt-0.5 truncate font-mono text-xs text-muted">
              {file?.name || "No image selected"} · {file?.sample ? "Sample overhead photo" : "Uploaded photo"} · YOLO detection
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {result && (
              <Button variant="ghost" onClick={() => setShowOverlay((v) => !v)} className="px-3 py-2 text-xs">
                {showOverlay ? <EyeOff size={14} /> : <Eye size={14} />}
                {showOverlay ? "Hide boxes" : "Show boxes"}
              </Button>
            )}
            {!file?.sample && (
              <Button variant="ghost" onClick={resetToSample} className="px-3 py-2 text-xs">
                <RotateCcw size={14} />
                Sample
              </Button>
            )}
            <Button variant="secondary" onClick={() => inputRef.current?.click()} className="py-2 text-xs">
              <ImagePlus size={15} />
              Upload image
            </Button>
            <Button onClick={runDetection} disabled={loading || !preview} className="py-2 text-xs">
              <ScanLine size={15} />
              {loading ? "Analysing…" : "Detect Vehicles"}
            </Button>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-muted">Sample photos:</span>
          {SAMPLE_IMAGES.map((sample) => {
            const active = file?.sample && file?.meta?.id === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => pickSample(sample)}
                className={`group flex items-center gap-2 rounded-lg border px-1.5 py-1 text-left text-[11px] transition ${
                  active
                    ? "border-violet bg-violet/15 text-ink"
                    : "border-line bg-surface/80 text-body hover:border-line-strong hover:text-ink"
                }`}
              >
                <img src={sample.url} alt={sample.label} className="h-7 w-10 rounded object-cover" />
                <span className="pr-1 font-medium">{sample.label}</span>
              </button>
            );
          })}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            acceptFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            acceptFile(event.dataTransfer.files?.[0]);
          }}
          className={`relative rounded-xl transition ${dragging ? "ring-2 ring-violet" : ""}`}
        >
          <DetectionStage
            src={preview}
            fitImage
            slots={result && showOverlay ? slots : []}
            activeSlotId={activeSlotId}
            onSelectSlot={setActiveSlotId}
            onError={() => setError("This image could not be previewed. Please try another file.")}
          />
          {dragging && (
            <div className="absolute inset-0 grid place-items-center rounded-xl bg-void/85 text-sm font-semibold text-violet-mist">
              Drop parking photo to inspect
            </div>
          )}
        </div>

        {/* Bottom Results Ledger Table */}
        <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-surface/90">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <h3 className="text-xs font-semibold text-ink">Detection Results Table</h3>
            <span className="font-mono text-[11px] text-muted">
              {slots.length ? `${slots.length} evaluated slots` : "Awaiting detection run"}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="bg-midnight/60 text-muted">
                <tr className="border-b border-line">
                  <th className="px-4 py-2 font-medium">Slot ID</th>
                  <th className="px-3 py-2 font-medium">Zone</th>
                  <th className="px-3 py-2 font-medium">Visibility</th>
                  <th className="px-3 py-2 text-right font-medium">Confidence</th>
                  <th className="px-4 py-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {slots.map((slot) => {
                  const active = activeSlotId === slot.id;
                  return (
                    <tr
                      key={slot.id}
                      onClick={() => slot.box && setActiveSlotId(active ? "" : slot.id)}
                      className={`transition-colors ${slot.box ? "cursor-pointer" : ""} ${
                        active ? "bg-violet/15" : "hover:bg-elevated/50"
                      }`}
                    >
                      <td className="px-4 py-2.5 font-mono font-medium text-ink">{slot.id}</td>
                      <td className="px-3 py-2.5 text-body">—</td>
                      <td className="px-3 py-2.5 text-muted">{slot.box ? "In frame" : "Off frame"}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-ink">{slot.confidence}%</td>
                      <td className="px-4 py-2.5 text-right">
                        <StatusPill tone={slot.status === "Occupied" ? "occupied" : "vacant"}>{slot.status}</StatusPill>
                      </td>
                    </tr>
                  );
                })}
                {!slots.length && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted">
                      {result ? (
                        "No parking spaces were found in this image."
                      ) : (
                        <>
                          Upload an overhead parking lot photo, then click 
                          <span className="font-semibold text-ink">Detect Vehicles</span>.
                        </>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Narrow Right Inspector Rail */}
      <aside className="flex w-full shrink-0 flex-col border-t border-line bg-midnight/95 p-5 lg:w-[310px] lg:border-l lg:border-t-0 lg:overflow-auto">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink">Inspector Summary</h2>
          {result && <StatusPill tone="demo">Model</StatusPill>}
        </div>

        {error && <p className="mt-3 rounded-lg bg-[#F87171]/12 px-3 py-2 text-xs text-[#FCA5A5]">{error}</p>}

        <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-line py-4">
          <div>
            <dt className="text-[11px] font-medium text-muted">Occupied</dt>
            <dd className="mt-1 font-mono text-3xl font-medium tabular-nums text-violet-mist">
              {result ? result.vehiclesDetected : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-muted">Vacant</dt>
            <dd className="mt-1 font-mono text-3xl font-medium tabular-nums text-[#6EE7B7]">
              {result ? result.vacantSlots : "—"}
            </dd>
          </div>
        </dl>

        <p className="mt-4 text-xs leading-5 text-body">
          {result?.note || "Upload an overhead parking lot photo and run detection."}
        </p>

        <div className="mt-5 flex items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-violet" />
            Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#34D399]" />
            Vacant
          </span>
        </div>

        <h3 className="mt-6 text-xs font-semibold text-muted">Quick Frame Select</h3>
        <div className="mt-2.5 space-y-1.5">
          {slots.filter((s) => s.box).map((slot) => (
            <button
              key={slot.id}
              type="button"
              onClick={() => setActiveSlotId(activeSlotId === slot.id ? "" : slot.id)}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                activeSlotId === slot.id
                  ? "border-violet bg-violet/15 text-ink"
                  : "border-line bg-surface text-body hover:border-line-strong"
              }`}
            >
              <span className="font-mono font-medium text-ink">{slot.id}</span>
              <span className="font-mono tabular-nums">{slot.confidence}%</span>
            </button>
          ))}
          {!slots.length && (
            <p className="text-xs text-muted">Frame bounding-box markers appear here after analysis.</p>
          )}
        </div>
      </aside>
    </div>
  );
}
