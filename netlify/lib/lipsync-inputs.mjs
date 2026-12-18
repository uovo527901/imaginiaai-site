import { uploadChunkBytes } from "../../academy/tool-config.mjs";
import { partCount } from "./academy-tool-media.mjs";

const storageOrigin = "https://rest.fal.ai";
const multipartThreshold = 90 * 1024 * 1024;
const multipartChunkBytes = 10 * 1024 * 1024;
const extensions = new Map([
  ["image/jpeg", ["jpg", "jpeg"]], ["image/png", ["png"]], ["image/webp", ["webp"]],
  ["video/mp4", ["mp4"]], ["video/quicktime", ["mov"]], ["video/webm", ["webm"]], ["audio/wav", ["wav"]],
]);

export function lipsyncFileExtension(type, extension) {
  const allowed = extensions.get(type);
  return typeof extension === "string" && allowed?.includes(extension.toLowerCase()) ? extension : allowed?.[0];
}

function httpsUrl(value) {
  const url = typeof value === "string" ? URL.parse(value) : null;
  return url?.protocol === "https:" && !url.username && !url.password && !url.hash ? url : null;
}

export async function uploadLipsyncInput(fetcher, store, id, manifest, key, signal) {
  const extension = lipsyncFileExtension(manifest.type, manifest.fileExtension);
  if (!extension) throw new Error();
  const parts = await Promise.all(Array.from({ length: partCount(manifest.size) }, async (_, part) => {
    const bytes = await store.get(`uploads/${id}/part-${part}`, { type: "arrayBuffer" });
    if (bytes?.byteLength !== Math.min(uploadChunkBytes, manifest.size - part * uploadChunkBytes)) throw new Error();
    return Buffer.from(bytes);
  }));
  const bytes = Buffer.concat(parts, manifest.size);
  const multipart = bytes.length > multipartThreshold;
  const request = async (url, options) => {
    const response = await fetcher(url, { ...options, redirect: "error", signal });
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      throw new Error();
    }
    return response;
  };
  const initiated = await request(`${storageOrigin}/storage/upload/initiate${multipart ? "-multipart" : ""}?storage_type=fal-cdn-v3`, {
    method: "POST",
    headers: { Authorization: `Key ${key}`, "Content-Type": "application/json",
      "X-Fal-Object-Lifecycle": JSON.stringify({ expiration_duration_seconds: 86400 }) },
    body: JSON.stringify({ file_name: `source.${extension}`, content_type: manifest.type }),
  });
  const { file_url, upload_url } = await initiated.json();
  const fileUrl = httpsUrl(file_url);
  const uploadUrl = httpsUrl(upload_url);
  if (!fileUrl || !uploadUrl || fileUrl.search || fileUrl.port ||
      !(fileUrl.hostname === "fal.media" || fileUrl.hostname.endsWith(".fal.media"))) throw new Error();

  if (multipart) {
    const stepUrl = step => `${uploadUrl.origin}${uploadUrl.pathname.replace(/\/$/, "")}/${step}${uploadUrl.search}`;
    const uploaded = await Promise.all(Array.from({ length: Math.ceil(bytes.length / multipartChunkBytes) }, async (_, index) => {
      const partNumber = index + 1;
      const response = await request(stepUrl(partNumber), {
        method: "PUT", body: bytes.subarray(index * multipartChunkBytes, partNumber * multipartChunkBytes),
      });
      const etag = (await response.json().catch(() => null))?.etag ?? response.headers.get("etag");
      if (!etag) throw new Error();
      return { partNumber, etag };
    }));
    const completed = await request(stepUrl("complete"), { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parts: uploaded }) });
    await completed.body?.cancel().catch(() => {});
  } else {
    const uploaded = await request(uploadUrl.href, { method: "PUT", headers: { "Content-Type": manifest.type }, body: bytes });
    await uploaded.body?.cancel().catch(() => {});
  }
  return fileUrl.href;
}
