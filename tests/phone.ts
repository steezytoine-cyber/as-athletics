// A pretend phone: makes real passkeys and real signatures, so the server's checks are tested and not skipped.
import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";
type C = number | string | Buffer | Map<number | string, C>;
const head = (t: number, n: number) => (n < 24 ? Buffer.from([(t << 5) | n]) : n < 256 ? Buffer.from([(t << 5) | 24, n]) : Buffer.from([(t << 5) | 25, n >> 8, n & 255]));
const cbor = (v: C): Buffer => typeof v === "number" ? (v < 0 ? head(1, -1 - v) : head(0, v)) : typeof v === "string" ? Buffer.concat([head(3, Buffer.byteLength(v)), Buffer.from(v)]) : Buffer.isBuffer(v) ? Buffer.concat([head(2, v.length), v]) : Buffer.concat([head(5, v.size), ...[...v].flatMap(([k, x]) => [cbor(k), cbor(x)])]);
const sha = (b: Buffer | string) => createHash("sha256").update(b).digest(), b64 = (b: Buffer) => b.toString("base64url");
export function phone(origin = "https://as.test", seen = true) {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" }), j = publicKey.export({ format: "jwk" }), id = randomBytes(16); let n = 0;
  const flags = (extra: number) => Buffer.from([(seen ? 5 : 1) | extra]), count = () => { const b = Buffer.alloc(4); b.writeUInt32BE(++n); return b; }, said = (type: string, challenge: string) => Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false })), rp = sha(new URL(origin).hostname);
  return { id: b64(id),
    make(challenge: string) { const key = cbor(new Map<number, C>([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(j.x!, "base64url")], [-3, Buffer.from(j.y!, "base64url")]])), data = Buffer.concat([rp, flags(64), count(), Buffer.alloc(16), Buffer.from([0, id.length]), id, key]);
      return { id: b64(id), rawId: b64(id), type: "public-key" as const, clientExtensionResults: {}, response: { clientDataJSON: b64(said("webauthn.create", challenge)), attestationObject: b64(cbor(new Map<string, C>([["fmt", "none"], ["attStmt", new Map()], ["authData", data]]))), transports: ["internal" as const] } }; },
    answer(challenge: string) { const data = Buffer.concat([rp, flags(0), count()]), c = said("webauthn.get", challenge);
      return { id: b64(id), rawId: b64(id), type: "public-key" as const, clientExtensionResults: {}, response: { clientDataJSON: b64(c), authenticatorData: b64(data), signature: b64(sign("sha256", Buffer.concat([data, sha(c)]), privateKey)) } }; } };
}
