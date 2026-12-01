"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";

/** Applies the theme saved on the profile once per load, so it follows the learner across devices. */
export function ThemeSync({ theme }: { theme: "light" | "dark" | "system" }) {
  const { setTheme } = useTheme();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    setTheme(theme);
  }, [theme, setTheme]);
  return null;
}
