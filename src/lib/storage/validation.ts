const signatures: Record<string, (bytes: Buffer) => boolean> = {
  "image/jpeg": (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  "image/webp": (b) => b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP",
  "image/gif": (b) => b.length >= 6 && ["GIF87a", "GIF89a"].includes(b.toString("ascii", 0, 6)),
  "image/svg+xml": (b) => /^\s*(?:<\?xml[^>]*>\s*)?<svg\b/i.test(b.toString("utf8", 0, Math.min(b.length, 4096))),
};
const extensions: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif", "image/svg+xml": ".svg" };

export async function validateImageUpload(file: File, maxBytes: number): Promise<{ buffer: Buffer; contentType: string; extension: string } | { error: string }> {
  if (!file.name || file.name.includes("/") || file.name.includes("\\") || file.name.includes("..") || file.name.includes("\0")) return { error: "Invalid filename." };
  if (file.size <= 0 || file.size > maxBytes) return { error: `${file.name}: file must be between 1 byte and ${Math.floor(maxBytes / 1024 / 1024)}MB.` };
  if (!(file.type in signatures)) return { error: `${file.name}: unsupported image type.` };
  const buffer = Buffer.from(await file.arrayBuffer());
  if (!signatures[file.type](buffer)) return { error: `${file.name}: file content does not match its image type.` };
  if (file.type === "image/svg+xml" && /<!DOCTYPE|<!ENTITY|<script\b|\bon\w+\s*=|javascript:|data:text\/html|<foreignObject\b|<(?:iframe|object|embed)\b|(?:href|src)\s*=\s*["'](?:https?:|\/\/|data:)|url\s*\(|@import/i.test(buffer.toString("utf8"))) return { error: `${file.name}: SVG contains active or external content.` };
  const extension = extensions[file.type];
  const originalExtension = pathExtension(file.name);
  if (originalExtension && ![extension, ...(file.type === "image/jpeg" ? [".jpeg"] : [])].includes(originalExtension)) return { error: `${file.name}: filename extension does not match its image type.` };
  return { buffer, contentType: file.type, extension };
}

function pathExtension(filename: string) {
  const dot = filename.lastIndexOf(".");
  return dot < 0 ? "" : filename.slice(dot).toLowerCase();
}
