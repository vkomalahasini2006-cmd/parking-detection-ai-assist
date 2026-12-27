import { api } from "./api";

export async function detectVehicles(file) {
  if (!(file instanceof File)) throw new Error("Upload a parking lot photo first.");
  const body = new FormData();
  body.append("image", file);
  return api("/detect", { method: "POST", body });
}
