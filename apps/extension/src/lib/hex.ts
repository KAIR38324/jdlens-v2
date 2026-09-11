/** ADR §3.4：nonce/challenge 均为 crypto.getRandomValues 16 字节 → 32 位小写 hex。 */
export function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
