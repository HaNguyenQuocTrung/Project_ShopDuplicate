import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StorageDriver, StoredUpload } from "./types";

export class LocalStorageDriver implements StorageDriver {
  async put(input: { key: string; body: Buffer }): Promise<StoredUpload> {
    const destination = path.resolve(process.cwd(), "public", input.key);
    const root = path.resolve(process.cwd(), "public", "uploads");
    if (!destination.startsWith(`${root}${path.sep}`)) throw new Error("Invalid upload destination.");
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, input.body, { flag: "wx" });
    return { key: input.key, url: `/${input.key.split(path.sep).join("/")}` };
  }
}
