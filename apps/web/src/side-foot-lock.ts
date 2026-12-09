export type SoleContact = Readonly<{
  support: number;
  dx: number;
  left: boolean;
}>;
export type SideFootLock = Readonly<{
  anchor?: number;
  support?: number;
  left?: boolean;
  offset: number;
}>;
export const restFootLock: SideFootLock = { offset: 0 };

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));
const maxOffset = 14;
const maxRate = 0.26;

/** Bias only the displayed sprite. The player's collision point and camera stay unchanged. */
export function advanceSideFootLock(
  previous: SideFootLock,
  rootX: number,
  contact: SoleContact | undefined,
  deltaMs: number,
): SideFootLock {
  const step = clamp(Number.isFinite(deltaMs) ? deltaMs : 0, 0, 32) * maxRate;
  const slew = (target: number) => {
    const left = target - previous.offset;
    return previous.offset + clamp(left, -step, step);
  };
  if (!contact) return { offset: slew(0) };
  const raw = rootX + contact.dx;
  const sameSupport =
    previous.support === contact.support && previous.left === contact.left;
  const anchor =
    sameSupport && previous.anchor !== undefined ? previous.anchor : raw;
  const requested = clamp(anchor - raw, -maxOffset, maxOffset);
  return {
    anchor,
    support: contact.support,
    left: contact.left,
    offset: slew(requested),
  };
}

export function sideFootLockPilot(search: string) {
  return new URLSearchParams(search).get("plantFeet") === "1";
}
