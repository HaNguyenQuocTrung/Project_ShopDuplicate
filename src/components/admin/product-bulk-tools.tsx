"use client";
import { useRef, useState } from "react";

type Preview = { total?: number; created?: number; updated?: number; errors?: { row: number; message: string }[]; error?: string };
const jsonTemplate = JSON.stringify({ products: [{ name: "Example T-Shirt", slug: "example-t-shirt", description: "Soft cotton T-shirt", images: ["https://example.com/shirt.jpg"], category: { name: "Clothing", slug: "clothing" }, price: 199000, stock: 10, status: "ACTIVE", variants: [{ sku: "TSHIRT-S", label: "Small", price: 199000, stock: 5 }, { sku: "TSHIRT-M", label: "Medium", price: 199000, stock: 5 }] }] }, null, 2);
const csvTemplate = "name,slug,description,images,category,categorySlug,price,stock,status,sku,variantLabel,variantPrice,variantStock\nExample T-Shirt,example-t-shirt,Soft cotton T-shirt,https://example.com/shirt.jpg,Clothing,clothing,199000,10,ACTIVE,TSHIRT-S,Small,199000,5\nExample T-Shirt,example-t-shirt,Soft cotton T-shirt,https://example.com/shirt.jpg,Clothing,clothing,199000,10,ACTIVE,TSHIRT-M,Medium,199000,5";
function downloadText(filename: string, content: string, type: string) { const url = URL.createObjectURL(new Blob([content], { type })); const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url); }

export function ProductBulkTools({ onImported }: { onImported: () => Promise<void> }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [format, setFormat] = useState<"json" | "csv">("json");
  const [content, setContent] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const request = async (mode: "dryRun" | "upsert") => {
    if (!content.trim()) { setMessage("Choose a file or paste product data first."); return; }
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/products/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ format, content, mode }) });
      const data = await response.json() as Preview;
      if (!response.ok) { setPreview(data); throw new Error(data.error ?? "Import request failed."); }
      setPreview(data);
      if (mode === "upsert") { setMessage(`Imported ${data.total ?? 0} products (${data.created ?? 0} created, ${data.updated ?? 0} updated).`); setContent(""); if (fileRef.current) fileRef.current.value = ""; await onImported(); }
      else setMessage("Preview is ready. No database changes have been made.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Import failed."); }
    finally { setBusy(false); }
  };
  const exportCatalog = async (kind: "json" | "csv") => {
    setBusy(true); setMessage("");
    try { const response = await fetch(`/api/admin/products/export?format=${kind}`, { cache: "no-store" }); if (!response.ok) { const data = await response.json(); throw new Error(data.error ?? "Export failed."); } const blob = await response.blob(); const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `products.${kind}`; anchor.click(); URL.revokeObjectURL(url); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Export failed."); }
    finally { setBusy(false); }
  };
  const loadFile = async (file?: File) => { if (!file) return; const kind = file.name.toLowerCase().endsWith(".csv") ? "csv" : "json"; setFormat(kind); setContent(await file.text()); setPreview(null); setMessage(`${file.name} loaded. Run preview to validate it.`); };
  const button = "rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-50 disabled:opacity-50";
  return <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm" aria-labelledby="bulk-products-title">
    <div><h3 id="bulk-products-title" className="font-semibold">Catalog import &amp; export</h3><p className="mt-1 text-sm text-neutral-500">Move a complete catalog between stores. CSV uses one row per variant; repeat the product slug to group variants.</p></div>
    <div className="flex flex-wrap gap-2"><button className={button} disabled={busy} onClick={() => void exportCatalog("json")}>Export JSON</button><button className={button} disabled={busy} onClick={() => void exportCatalog("csv")}>Export CSV</button><button className={button} onClick={() => downloadText("products-template.json", jsonTemplate, "application/json")}>JSON template</button><button className={button} onClick={() => downloadText("products-template.csv", csvTemplate, "text/csv;charset=utf-8")}>CSV template</button></div>
    <div className="space-y-3 border-t border-neutral-100 pt-4">
      <div className="flex flex-wrap items-center gap-3"><label className="text-sm font-medium">Import format<select className="ml-2 rounded-lg border border-neutral-300 p-2" value={format} onChange={(event) => { setFormat(event.target.value as "json" | "csv"); setPreview(null); }}><option value="json">JSON</option><option value="csv">CSV</option></select></label><input ref={fileRef} type="file" accept=".json,.csv,application/json,text/csv" className="block max-w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-100 file:px-3 file:py-2" onChange={(event) => void loadFile(event.target.files?.[0])} /></div>
      <label className="block text-sm font-medium">Or paste {format.toUpperCase()} data<textarea className="mt-2 min-h-44 w-full rounded-lg border border-neutral-300 p-3 font-mono text-xs" value={content} onChange={(event) => { setContent(event.target.value); setPreview(null); }} placeholder={format === "json" ? 'Paste a JSON array or { "products": [...] }' : "Paste CSV with a header row…"} spellCheck={false} /></label>
      <div className="flex flex-wrap gap-2"><button className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50" disabled={busy || !content.trim()} onClick={() => void request("dryRun")}>{busy ? "Working…" : "Dry-run / Preview"}</button><button className={button} disabled={busy || !content.trim() || !preview || Boolean(preview.errors?.length)} onClick={() => void request("upsert")}>Import / Upsert</button></div>
      {preview && <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm"><strong>Preview summary</strong><div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-neutral-700"><span>{preview.total ?? 0} products</span><span>{preview.created ?? 0} to create</span><span>{preview.updated ?? 0} to update</span></div>{preview.errors?.length ? <ul className="mt-3 list-disc space-y-1 pl-5 text-red-700">{preview.errors.map((error, index) => <li key={`${error.row}-${index}`}>{error.row ? `Row ${error.row}: ` : ""}{error.message}</li>)}</ul> : null}{preview.error && <p className="mt-2 text-red-700">{preview.error}</p>}</div>}
      {message && <p role="status" className="text-sm text-neutral-600">{message}</p>}
    </div>
  </section>;
}
