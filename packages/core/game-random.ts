export type GameRandomSnapshot = Readonly<{ version: 1; state: number }>;
const maximum = 0xffffffff;

function hash(seed: string) {
  let v = 2166136261;
  for (let i = 0; i < seed.length; i++)
    v = Math.imul(v ^ seed.charCodeAt(i), 16777619);
  return v >>> 0;
}

/** Reproducible simulation PRNG. Do not use for credentials or real transactions. */
export function gameRandom(seed: string, resume?: unknown) {
  let state = hash(seed);
  if (resume !== undefined) {
    if (typeof resume !== "object" || resume === null)
      throw new TypeError("Invalid random snapshot");
    const o = resume as Partial<GameRandomSnapshot>;
    if (
      o.version !== 1 ||
      !Number.isInteger(o.state) ||
      o.state! < 0 ||
      o.state! > maximum
    )
      throw new TypeError("Invalid random snapshot");
    state = o.state!;
  }
  function next32() {
    state = (state + 0x6d2b79f5) >>> 0;
    let x = state;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return (x ^ (x >>> 14)) >>> 0;
  }
  return {
    next32,
    // Rejection removes modulo bias while allowing deterministic replay.
    integer: (exclusive: number) => {
      if (!Number.isInteger(exclusive) || exclusive < 1 || exclusive > maximum)
        throw new RangeError("Invalid random range");
      const limit = Math.floor((maximum + 1) / exclusive) * exclusive;
      let x = next32();
      while (x >= limit) x = next32();
      return x % exclusive;
    },
    snapshot: (): GameRandomSnapshot => ({ version: 1, state }),
  };
}
