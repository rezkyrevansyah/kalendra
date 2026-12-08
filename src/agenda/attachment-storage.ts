import "server-only";

import {
  CopyObjectCommand, DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let client: S3Client | undefined;

function storage() {
  const { ATTACHMENT_BUCKET: bucket, AWS_ACCESS_KEY_ID: accessKeyId, AWS_SECRET_ACCESS_KEY: secretAccessKey, AWS_ENDPOINT_URL_S3: endpoint, AWS_REGION: region } = process.env;
  if (!bucket || !accessKeyId || !secretAccessKey || !endpoint || !region) throw new Error("Penyimpanan lampiran belum dikonfigurasi.");
  client ??= new S3Client({
    region, endpoint, credentials: { accessKeyId, secretAccessKey }, forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
  return { client, bucket };
}

const uploadKey = (unitId: string, id: string) => `unggahan/${unitId}/${id}`;

export function attachmentUploadUrl(file: { unitId: string; id: string; size: number; contentType: string }) {
  const { client, bucket } = storage();
  return getSignedUrl(client, new PutObjectCommand({
    Bucket: bucket, Key: uploadKey(file.unitId, file.id), ContentLength: file.size, ContentType: file.contentType,
  }), { expiresIn: 300, signableHeaders: new Set(["content-type"]) });
}

export async function storeAttachment(file: { unitId: string; id: string; size: number; contentType: string }, objectKey: string) {
  const { client, bucket } = storage();
  const key = uploadKey(file.unitId, file.id);
  const pending = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
  if (pending.ContentLength !== file.size || pending.ContentType !== file.contentType || !pending.ETag) return false;
  const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key, Range: "bytes=0-4", IfMatch: pending.ETag }));
  const header = Buffer.from((await response.Body?.transformToByteArray()) ?? []);
  const valid = file.contentType === "application/pdf" ? header.toString("ascii") === "%PDF-" :
    header.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
  if (!valid) return false;
  await client.send(new CopyObjectCommand({ Bucket: bucket, Key: objectKey, CopySource: `${bucket}/${key}`, CopySourceIfMatch: pending.ETag }));
  return true;
}

export async function removeStoredObject(key: string) {
  const { client, bucket } = storage();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export function removePendingUpload(file: { unitId: string; id: string }) {
  return removeStoredObject(uploadKey(file.unitId, file.id));
}

export function attachmentReadUrl(file: { objectKey: string; name: string; contentType: string }, download: boolean) {
  const { client, bucket } = storage();
  const disposition = download || file.contentType !== "application/pdf" ? "attachment" : "inline";
  const fileName = encodeURIComponent(file.name).replace(/['()*]/g, (character) => `%${character.charCodeAt(0).toString(16)}`);
  return getSignedUrl(client, new GetObjectCommand({
    Bucket: bucket, Key: file.objectKey, ResponseContentType: file.contentType,
    ResponseContentDisposition: `${disposition}; filename*=UTF-8''${fileName}`,
    ResponseCacheControl: "private, no-store",
  }), { expiresIn: 120 });
}
