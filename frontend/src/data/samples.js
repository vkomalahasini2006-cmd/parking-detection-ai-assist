export const SAMPLE_IMAGES = [
  { id: "sunny-wide", name: "lot-sunny-wide.jpg", label: "Sunny Lot (Wide)", url: "/samples/lot-sunny-wide.jpg", type: "image/jpeg" },
  { id: "busy-day", name: "lot-busy-day.jpg", label: "Busy Lot", url: "/samples/lot-busy-day.jpg", type: "image/jpeg" },
  { id: "cloudy-full", name: "lot-cloudy-full.jpg", label: "Cloudy Full Lot", url: "/samples/lot-cloudy-full.jpg", type: "image/jpeg" },
  { id: "partial-open", name: "lot-partial-open.jpg", label: "Partially Open Lot", url: "/samples/lot-partial-open.jpg", type: "image/jpeg" },
];

export const SAMPLE_VIDEO = {
  id: "cctv-video",
  name: "ParkingLot_CCTV.mp4",
  label: "Sample video (CCTV)",
  url: "/samples/ParkingLot_CCTV.mp4",
  type: "video/mp4",
};

export async function fetchSampleFile(sample) {
  const response = await fetch(sample.url);
  if (!response.ok) throw new Error(`Could not load sample file: ${sample.name}`);
  const blob = await response.blob();
  return new File([blob], sample.name, { type: sample.type || blob.type });
}

