"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Link2, Trash2, Upload } from "lucide-react";
import Image from "next/image";

type Props = { value: string[]; onChange: (value: string[]) => void; multiple?: boolean; label?: string };

export function ImageUploader({ value, onChange, multiple = true, label = "Images" }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  const [showUrl, setShowUrl] = useState(false);
  const [url, setUrl] = useState("");

  async function upload(selected: FileList | File[]) {
    const files = Array.from(selected);
    if (!files.length) return;
    if (!multiple && files.length > 1) { setError("Choose one image for this field."); return; }
    setError(""); setBusy(true); setProgress(0);
    try {
      const body = new FormData();
      files.forEach((file) => body.append("files", file));
      const result = await new Promise<{ uploads: { url: string }[] }>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", "/api/admin/upload");
        request.upload.onprogress = (event) => { if (event.lengthComputable) setProgress(Math.round((event.loaded / event.total) * 100)); };
        request.onload = () => {
          let response: { error?: string; uploads?: { url: string }[] } = {};
          try { response = JSON.parse(request.responseText) as typeof response; } catch { reject(new Error("The server returned an invalid upload response.")); return; }
          if (request.status < 200 || request.status >= 300) { reject(new Error(response.error ?? "Upload failed.")); return; }
          resolve({ uploads: response.uploads ?? [] });
        };
        request.onerror = () => reject(new Error("Network error while uploading images."));
        request.send(body);
      });
      const urls = (result.uploads as { url: string }[]).map((item) => item.url);
      onChange(multiple ? [...value, ...urls] : urls.slice(0, 1));
      setProgress(100);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Upload failed."); }
    finally { setBusy(false); window.setTimeout(() => setProgress(0), 500); if (inputRef.current) inputRef.current.value = ""; }
  }

  function move(index: number, offset: number) {
    const next = [...value]; const target = index + offset;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]]; onChange(next);
  }

  function addUrl() {
    const candidate = url.trim();
    try { const parsed = new URL(candidate); if (!["http:", "https:"].includes(parsed.protocol)) throw new Error(); }
    catch { setError("Enter a valid HTTP or HTTPS image URL."); return; }
    onChange(multiple ? [...value, candidate] : [candidate]); setUrl(""); setError("");
  }

  return <section className="space-y-3" aria-label={label}>
    <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-sm font-semibold">{label}</h4><button type="button" onClick={() => setShowUrl((shown) => !shown)} className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 underline"><Link2 className="h-3.5 w-3.5" /> Add image URL</button></div>
    <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void upload(event.dataTransfer.files); }} className="flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 px-4 py-5 text-center transition active:bg-neutral-100 disabled:opacity-60">
      {busy ? <Upload className="h-6 w-6 animate-pulse" /> : <ImagePlus className="h-6 w-6 text-neutral-500" />}
      <span className="text-sm font-semibold">{busy ? "Uploading images…" : "Choose images or drag and drop"}</span><span className="text-xs text-neutral-500">JPEG, PNG, WebP, GIF or SVG · max 5MB each</span>
      {progress > 0 && <span className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-neutral-200"><span className="block h-full rounded-full bg-neutral-900 transition-all" style={{ width: `${progress}%` }} /></span>}
    </button>
    <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml" multiple={multiple} className="sr-only" onChange={(event) => { if (event.target.files) void upload(event.target.files); }} />
    {showUrl && <div className="flex flex-col gap-2 sm:flex-row"><input aria-label="Direct image URL" type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com/image.jpg" className="min-w-0 flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm" /><button type="button" onClick={addUrl} className="rounded-lg border px-4 py-2 text-sm font-medium">Add URL</button></div>}
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    {value.length > 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{value.map((src, index) => <div key={`${src}-${index}`} className="overflow-hidden rounded-xl border border-neutral-200 bg-white"><div className="relative aspect-square bg-neutral-100"><Image src={src} alt={`Image ${index + 1}`} fill unoptimized sizes="(max-width:640px) 50vw, 25vw" className="object-contain" /><span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-1 text-[10px] font-semibold text-white">{index === 0 ? "Primary" : `#${index + 1}`}</span></div><div className="flex items-center justify-between gap-1 p-2"><div className="flex gap-1"><button type="button" disabled={index === 0} aria-label="Move image up" onClick={() => move(index, -1)} className="rounded border p-1 disabled:opacity-30"><ArrowUp className="h-3.5 w-3.5" /></button><button type="button" disabled={index === value.length - 1} aria-label="Move image down" onClick={() => move(index, 1)} className="rounded border p-1 disabled:opacity-30"><ArrowDown className="h-3.5 w-3.5" /></button></div><button type="button" aria-label="Remove image" onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))} className="rounded border border-red-200 p-1 text-red-600"><Trash2 className="h-3.5 w-3.5" /></button></div></div>)}</div>}
  </section>;
}
