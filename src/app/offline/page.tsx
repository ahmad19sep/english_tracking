import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { ReloadButton } from "./reload-button";

export const metadata: Metadata = { title: "Offline" };
export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <main className="paper-grain flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Wordmark />
      <span className="mt-10 grid size-14 place-items-center rounded-2xl bg-muted">
        <WifiOff className="size-7 text-muted-foreground" aria-hidden />
      </span>
      <h1 className="mt-5 text-3xl font-medium">You are offline.</h1>
      <p className="mt-2 max-w-sm text-muted-foreground">
        Your drafts are safe on this device. Connect to the internet to open your plan and save scores.
      </p>
      <ReloadButton />
    </main>
  );
}
