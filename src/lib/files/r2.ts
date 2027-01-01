import { createHash, createHmac } from "node:crypto";

/**
 * Signs a request to Cloudflare R2. Its file addresses only accept this kind of
 * signature (version 4), which this project works out itself so that it needs
 * no Amazon package. https://developers.cloudflare.com/r2/api/s3/
 */
export function signRequest({
  method,
  url,
  headers = {},
  keyId,
  secret,
  region = "auto",
  // HTTPS already protects the contents, so large files need not be read twice.
  contentHash = "UNSIGNED-PAYLOAD",
  now = new Date(),
}: {
  method: string;
  url: URL;
  headers?: Record<string, string>;
  keyId: string;
  secret: string;
  region?: string;
  contentHash?: string;
  now?: Date;
}): Record<string, string> {
  const time = now.toISOString().replace(/[-:]|\.\d+/g, "");
  const day = time.slice(0, 8);
  const scope = `${day}/${region}/s3/aws4_request`;
  const signed: Record<string, string> = {
    ...headers,
    host: url.host,
    "x-amz-content-sha256": contentHash,
    "x-amz-date": time,
  };
  const names = Object.keys(signed).sort();
  const summary = [
    method,
    url.pathname,
    "",
    ...names.map((name) => `${name}:${signed[name]}`),
    "",
    names.join(";"),
    contentHash,
  ].join("\n");
  const text = ["AWS4-HMAC-SHA256", time, scope, sha256(summary)].join("\n");
  const key = [day, region, "s3", "aws4_request"].reduce<string | Buffer>(
    (previous, part) => hmac(previous, part),
    `AWS4${secret}`,
  );
  const signature = hmac(key, text).toString("hex");
  return {
    ...signed,
    authorization: `AWS4-HMAC-SHA256 Credential=${keyId}/${scope},SignedHeaders=${names.join(";")},Signature=${signature}`,
  };
}

const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");
const hmac = (key: string | Buffer, text: string) =>
  createHmac("sha256", key).update(text).digest();
