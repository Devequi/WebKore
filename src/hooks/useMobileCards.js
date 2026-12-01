import { useSyncExternalStore } from "react";

const mobileQuery = "(width < 768px)";
function subscribe(notify) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}
const isMobile = () => window.matchMedia(mobileQuery).matches;
const serverMobile = () => false;

export const useMobileCards = () => useSyncExternalStore(subscribe, isMobile, serverMobile);
