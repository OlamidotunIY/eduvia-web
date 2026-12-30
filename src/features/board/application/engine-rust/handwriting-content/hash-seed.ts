/**
 * Computes a deterministic 64-bit FNV-1a seed from an arbitrary string key so synthesized
 * handwriting jitter reproduces identically across reloads, Web WASM, and Mobile FFI.
 *
 * Returns `42n` if the folded hash ever evaluates to zero because the Rust Xorshift64 PRNG
 * expects a non-zero initial state.
 */
export function hashSeed(input: string): bigint {
  let h = 0xcbf29ce484222325n; // Initialize accumulator with the standard FNV-1a 64-bit offset basis.
  for (let i = 0; i < input.length; i++) { // Process every UTF-16 code unit in the input key.
    h ^= BigInt(input.charCodeAt(i)); // Mix current character code into accumulator via XOR.
    h = (h * 0x100000001b3n) & 0xffffffffffffffffn; // Multiply by FNV prime and mask to unsigned 64 bits.
  }
  return h === 0n ? 42n : h; // Avoid zero seed so PRNG never locks in an all-zero state.
}
