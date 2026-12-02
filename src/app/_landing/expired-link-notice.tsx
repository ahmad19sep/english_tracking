"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { MailWarning } from "lucide-react";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/** Supabase adds `error_code=otp_expired` to the query string or to the hash, depending on the link type. */
function linkExpired() {
  const inQuery = new URLSearchParams(window.location.search).get("error_code") === "otp_expired";
  const inHash = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("error_code") === "otp_expired";
  return inQuery || inHash;
}

/**
 * Shown on the landing page when someone arrives from an email link that is too old.
 * It reads the URL in the browser so the landing page itself can stay static.
 */
export function ExpiredLinkNotice() {
  const expired = useSyncExternalStore(subscribe, linkExpired, () => false);
  if (!expired) return null;
  return (
    <div className="mx-auto max-w-6xl px-5 pt-4 md:px-8">
      <p
        role="alert"
        className="tint rise flex items-start gap-3 px-4 py-3.5 text-[15px] leading-relaxed"
        style={{ "--tint": "var(--grammar)" } as React.CSSProperties}
      >
        <MailWarning className="mt-0.5 size-5 shrink-0 text-grammar-ink" aria-hidden />
        <span>
          That email link has expired.{" "}
          <Link href="/login" className="font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            Sign in
          </Link>
          , or ask for a new link.
        </span>
      </p>
    </div>
  );
}
