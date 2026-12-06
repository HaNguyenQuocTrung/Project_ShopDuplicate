import "server-only";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { StorageDriver, StoredUpload } from "./types";

export class S3StorageDriver implements StorageDriver {
  private client: S3Client;
  private bucket: string;
  private publicUrl: string;

  constructor() {
    const { S3_ENDPOINT, S3_BUCKET, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_URL } = process.env;
    if (!S3_BUCKET || !S3_REGION || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY || !S3_PUBLIC_URL) {
      throw new Error("S3 storage requires S3_BUCKET, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY and S3_PUBLIC_URL.");
    }
    this.bucket = S3_BUCKET;
    this.publicUrl = S3_PUBLIC_URL.replace(/\/$/, "");
    this.client = new S3Client({ region: S3_REGION, ...(S3_ENDPOINT ? { endpoint: S3_ENDPOINT, forcePathStyle: true } : {}), credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY } });
  }

  async put(input: { key: string; body: Buffer; contentType: string }): Promise<StoredUpload> {
    await this.client.send(new PutObjectCommand({ Bucket: this.bucket, Key: input.key, Body: input.body, ContentType: input.contentType }));
    return { key: input.key, url: `${this.publicUrl}/${input.key.split("/").map(encodeURIComponent).join("/")}` };
  }
}
