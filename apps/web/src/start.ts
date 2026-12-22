import { studyRoute } from "./study-entry.ts";

// The game is lazy-loaded. Its module may evaluate after window.load, including
// on the very first visit to a deep link. Arm offline registration in the shell
// shared by study, Life and Travel, independently of when a scene finishes.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  const registerOffline = () => {
    void navigator.serviceWorker.register("/sw.js").catch(() => {});
  };
  if (document.readyState === "complete") registerOffline();
  else window.addEventListener("load", registerOffline, { once: true });
}
const route = studyRoute(location.pathname, location.search);
// Dispatch before importing either shell: no flash of the hub over existing game links.
if (route === "game") void import("./main.tsx");
else {
  document.body.classList.add("hub-page");
  void import("./StudyHub.tsx")
    .then(({ mountHub }) => mountHub(route))
    .catch(() => {
      const fallback = document.createElement("p");
      fallback.textContent = "Không tải được trang học. ";
      const retry = document.createElement("a");
      retry.href = location.href;
      retry.textContent = "Tải lại";
      fallback.appendChild(retry);
      document.getElementById("root")?.replaceChildren(fallback);
    });
}
