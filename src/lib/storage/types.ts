export type StoredUpload = { url: string; key: string };

export interface StorageDriver {
  put(input: { key: string; body: Buffer; contentType: string }): Promise<StoredUpload>;
}
