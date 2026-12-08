/** The currently audible control. Stale end/pause events must not clear a newer owner. */
let active: { id: symbol; stop: () => void } | undefined;

export function claimPlayback(id: symbol, stop: () => void) {
  const previous = active;
  active = { id, stop };
  if (previous && previous.id !== id) previous.stop();
}

export function releasePlayback(id: symbol) {
  if (active?.id === id) active = undefined;
}
