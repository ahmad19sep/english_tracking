"use client";

import { Button } from "@/components/ui/button";

export function ReloadButton() {
  return (
    <Button size="lg" className="tap mt-6 h-12 rounded-xl px-6" onClick={() => location.reload()}>
      Try again
    </Button>
  );
}
