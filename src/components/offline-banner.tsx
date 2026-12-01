"use client";

import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/** A clear offline state. Drafts keep saving on the device; saving to your account waits. */
export function OfflineBanner() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  if (online) return null;
  return (
    <div role="status" className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-primary px-4 py-2 text-sm text-primary-foreground">
      <WifiOff className="size-4" aria-hidden />
      You are offline. Your drafts are saved on this device. Scores save when you are back online.
    </div>
  );
}
