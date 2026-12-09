export class DownloadError extends Error {
  constructor(message: string, public status = 0) { super(message); }
}

async function post<T>(url: string, payload: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  } catch { throw new DownloadError("You seem to be offline. Check your connection and try again."); }
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new DownloadError(j.error || "Something went wrong", res.status);
  return j as T;
}

export interface Prepared { blob: Blob; filename: string }

async function readWithProgress(res: Response, total: number, onProgress: (loaded: number, total: number) => void): Promise<Blob> {
  if (!res.ok) throw new DownloadError(res.status === 410 ? "That link expired — please try again." : "Download failed", res.status);
  const estimated = Number(res.headers.get("X-Estimated-Size")) || total;
  const type = res.headers.get("Content-Type") || "application/octet-stream";
  if (!res.body) return res.blob();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); loaded += value.length; onProgress(loaded, estimated);
  }
  return new Blob(chunks as BlobPart[], { type });
}

export async function preparePhoto(slug: string, photoId: number, password?: string): Promise<Prepared> {
  const j = await post<{ url: string; filename: string }>("/api/download/photo", { slug, photoId, password });
  const res = await fetch(j.url);
  return { blob: await readWithProgress(res, 0, () => {}), filename: j.filename };
}

export async function prepareZip(slug: string, password: string | undefined, onProgress: (loaded: number, total: number) => void): Promise<Prepared & { count: number }> {
  const j = await post<{ url: string; filename: string; estimatedBytes: number; count: number }>("/api/download/zip", { slug, password });
  onProgress(0, j.estimatedBytes);
  const res = await fetch(j.url);
  return { blob: await readWithProgress(res, j.estimatedBytes, onProgress), filename: j.filename, count: j.count };
}

export interface PdfOpts { size: "a4" | "square"; quality: "standard" | "high" }

/** Builds the PDF part-by-part on the server, merges the parts in the browser. */
export async function preparePdf(slug: string, password: string | undefined, opts: PdfOpts, onProgress: (done: number, total: number) => void): Promise<Prepared> {
  const base = { slug, password, size: opts.size, quality: opts.quality };
  const plan = await post<{ photos: number; chunk: number }>("/api/download/pdf", { ...base, part: "plan" });
  const steps: Record<string, unknown>[] = [{ part: "front" }];
  for (let from = 0; from < plan.photos; from += plan.chunk) steps.push({ part: "photos", from, count: plan.chunk });
  steps.push({ part: "back" });

  const { PDFDocument } = await import("pdf-lib");
  const out = await PDFDocument.create();
  out.setTitle(slug); out.setCreator("Everleaf"); out.setProducer("Everleaf");
  let i = 0;
  for (const step of steps) {
    const part = await fetchPart({ ...base, ...step });
    const src = await PDFDocument.load(part);
    (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
    onProgress(++i, steps.length);
  }
  const bytes = await out.save();
  return { blob: new Blob([bytes as BlobPart], { type: "application/pdf" }), filename: `${slug}-${opts.size}-${opts.quality}.pdf` };
}

async function fetchPart(payload: unknown, attempt = 0): Promise<ArrayBuffer> {
  let res: Response;
  try {
    res = await fetch("/api/download/pdf", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  } catch {
    if (attempt < 2) return fetchPart(payload, attempt + 1);
    throw new DownloadError("You seem to be offline. Check your connection and try again.");
  }
  if (!res.ok) {
    if (res.status >= 500 && attempt < 2) return fetchPart(payload, attempt + 1);
    const j = await res.json().catch(() => ({}));
    throw new DownloadError(j.error || "PDF generation failed", res.status);
  }
  return res.arrayBuffer();
}

/** Saves a blob. On phones: Web Share with files ("Save Image"/Save to Files); otherwise a normal download. */
export async function saveBlob(blob: Blob, filename: string, preferShare: boolean): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = new File([blob], filename, { type: blob.type });
  if (preferShare && typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return "shared"; }
    catch (e) { if ((e as Error).name === "AbortError") return "cancelled"; /* fall through */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return "downloaded";
}

export const fmtBytes = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e8 ? 0 : 1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
