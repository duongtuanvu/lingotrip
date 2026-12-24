export const worldViewKey = "lingotrip:view:v1";

/** The link wins over the preference saved on this device. 3D is the default. */
export function usesClassicView(
  search: string,
  storage: () => Pick<Storage, "getItem">,
) {
  const requested = new URLSearchParams(search).get("view");
  if (requested !== null) return requested === "classic";
  try {
    return storage().getItem(worldViewKey) === "classic";
  } catch {
    return false;
  }
}
