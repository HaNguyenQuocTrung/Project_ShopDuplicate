import "server-only";
import { LocalStorageDriver } from "./local";
import { S3StorageDriver } from "./s3";
import type { StorageDriver } from "./types";

let driver: StorageDriver | undefined;

export function getStorageDriver(): StorageDriver {
  if (driver) return driver;
  const selected = (process.env.UPLOAD_DRIVER ?? "local").toLowerCase();
  if (selected === "local") driver = new LocalStorageDriver();
  else if (["s3", "r2", "cloudflare-r2"].includes(selected)) driver = new S3StorageDriver();
  else throw new Error(`Unsupported UPLOAD_DRIVER: ${selected}`);
  return driver;
}
