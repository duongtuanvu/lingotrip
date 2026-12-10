// Plain links keep the existing preview flags bookmarkable. Only links from
// this menu add #mo-mau, which lands the three interaction samples in the
// appropriate already-existing room using the same Lab controls as a user.
const roomsForInteraction = {
  "sofa-study": "apartment",
  "phone-study": "workplace",
  "parcel-study": "workplace",
} as const;

export function mountStudyMenu(panel: HTMLElement, world: HTMLElement) {
  const current = new URL(window.location.href);
  const active = [...current.searchParams].filter(([, value]) => value === "1");
  const flag = active.length === 1 ? active[0][0] : undefined;
  if (!active.length || flag) {
    const match = [...panel.querySelectorAll<HTMLAnchorElement>("a")].find(
      (link) => new URL(link.href).search === current.search,
    );
    match?.setAttribute("aria-current", "page");
  }
  if (
    current.hash !== "#mo-mau" ||
    !flag ||
    !Object.hasOwn(roomsForInteraction, flag)
  )
    return;

  const roomId = roomsForInteraction[flag as keyof typeof roomsForInteraction];
  const observer = new MutationObserver(land);
  observer.observe(world, {
    attributes: true,
    attributeFilter: ["data-ready"],
  });
  land();

  function land() {
    if (world.dataset.ready !== "true") return;
    const style = document.querySelector<HTMLSelectElement>("#style");
    const room = document.querySelector<HTMLSelectElement>("#room");
    if (
      !style ||
      !room ||
      ![...room.options].some((option) => option.value === roomId)
    ) {
      observer.disconnect();
      return;
    }
    if (world.dataset.style !== "premium" && style.value !== "premium") {
      style.value = "premium";
      style.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }
    observer.disconnect();
    if (world.dataset.room !== roomId) {
      room.value = roomId;
      room.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
}
