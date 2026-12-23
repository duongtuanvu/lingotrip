// An established password KDF provided by workerd's native node:crypto binding.
// N=2^15, r=8, p=3: one of OWASP's listed scrypt parameter profiles (32 MiB).
import { Buffer } from "node:buffer";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
const version = "scrypt-v1";
const dummy = version + ":" + "00".repeat(16) + ":" + "00".repeat(32);
function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      salt,
      32,
      { N: 32768, r: 8, p: 3, maxmem: 48 << 20 },
      (err, key) => (err ? reject(err) : resolve(key)),
    );
  });
}
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return [
    version,
    salt.toString("hex"),
    (await derive(password, salt)).toString("hex"),
  ].join(":");
}
export async function validPassword(password: string, saved?: string) {
  const [kind, salt, key] = (saved ?? dummy).split(":");
  if (
    kind !== version ||
    !/^[a-f0-9]{32}$/u.test(salt ?? "") ||
    !/^[a-f0-9]{64}$/u.test(key ?? "")
  )
    return false;
  const equal = timingSafeEqual(
    await derive(password, Buffer.from(salt, "hex")),
    Buffer.from(key, "hex"),
  );
  return !!saved && equal;
}
