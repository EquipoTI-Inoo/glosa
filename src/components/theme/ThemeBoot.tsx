"use client";

import { useEffect } from "react";

export function ThemeBoot() {
  useEffect(() => {
    const stored = localStorage.getItem("glosa.theme");
    const theme = stored === "dark" ? "dark" : "light";
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, []);
  return null;
}
