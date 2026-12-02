import type { Metadata } from "next";
import { CloudOff, HardDriveDownload, WifiOff } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { ReloadButton } from "./reload-button";

export const metadata: Metadata = { title: "Offline" };
export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center px-5 pt-6 pb-10">
      <Wordmark className="self-start sm:self-center" />

      <div className="rise my-auto w-full max-w-md pt-8">
        <section className="hero px-6 py-9 text-center sm:px-10 sm:py-11">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl border border-hero-foreground/10 bg-hero-foreground/[0.08]">
            <WifiOff className="size-7 text-flame" aria-hidden />
          </span>
          <p className="eyebrow mt-6">No connection</p>
          <h1 className="mt-2 text-[2.1rem] leading-[1.1] font-medium tracking-tight">You are offline.</h1>
          <p className="mx-auto mt-3 max-w-xs text-[17px] leading-relaxed text-hero-foreground/90">
            Your drafts are safe on this device. Connect to the internet to open your plan and save scores.
          </p>
          <ReloadButton />
        </section>

        <ul className="mt-4 grid gap-3">
          <li className="surface flex items-start gap-3 p-4">
            <HardDriveDownload className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
            <span className="text-sm leading-relaxed">
              <span className="block font-medium">Saved on this device</span>
              <span className="block text-muted-foreground">Text you have typed stays here. Nothing is lost.</span>
            </span>
          </li>
          <li className="surface flex items-start gap-3 p-4">
            <CloudOff className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="text-sm leading-relaxed">
              <span className="block font-medium">Waiting for a connection</span>
              <span className="block text-muted-foreground">Your plan, scores and streak load again when you reconnect.</span>
            </span>
          </li>
        </ul>
      </div>
    </main>
  );
}
