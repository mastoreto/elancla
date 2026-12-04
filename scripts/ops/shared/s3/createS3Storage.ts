import { AwsClient } from "aws4fetch";
import type { S3Connection } from "./readS3Connection";

export interface S3Storage {
  createBucket(bucket: string): Promise<void>;
  deleteBucket(bucket: string): Promise<void>;
  putObject(bucket: string, key: string, body: Uint8Array): Promise<void>;
  getObject(bucket: string, key: string): Promise<Uint8Array>;
  deleteObject(bucket: string, key: string): Promise<void>;
}

/** Minimal path-style S3 client (the same aws4fetch the API uses): enough for backup objects. */
export function createS3Storage(connection: S3Connection): S3Storage {
  const client = new AwsClient({
    accessKeyId: connection.accessKeyId,
    secretAccessKey: connection.secretAccessKey,
    service: "s3",
    region: connection.region,
  });

  async function send(
    path: string,
    method: string,
    body?: Uint8Array,
  ): Promise<Response> {
    const response = await client.fetch(`${connection.endpoint}/${path}`, {
      method,
      body: body ? new Blob([body]) : undefined,
    });
    if (!response.ok) {
      throw new Error(
        `S3 ${method} ${path} failed: ${response.status} ${await response.text()}`,
      );
    }
    return response;
  }

  return {
    createBucket: async (bucket) => void (await send(bucket, "PUT")),
    deleteBucket: async (bucket) => void (await send(bucket, "DELETE")),
    putObject: async (bucket, key, body) =>
      void (await send(`${bucket}/${key}`, "PUT", body)),
    getObject: async (bucket, key) =>
      new Uint8Array(
        await (await send(`${bucket}/${key}`, "GET")).arrayBuffer(),
      ),
    deleteObject: async (bucket, key) =>
      void (await send(`${bucket}/${key}`, "DELETE")),
  };
}
