"use client";

import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Sits on the ink hero panel, so it uses the flame fill with dark ink text (AA in both themes). */
export function ReloadButton() {
  return (
    <Button
      size="lg"
      className="tap mt-7 h-13 w-full rounded-2xl bg-flame px-6 text-base text-on-color shadow-raised hover:bg-flame/90 sm:w-auto sm:min-w-48"
      onClick={() => location.reload()}
    >
      <RotateCw /> Try again
    </Button>
  );
}
