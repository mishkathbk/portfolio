"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

/** Inertia scrolling for the whole page; anchor links glide instead of jumping. */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({
      lerp: 0.1,          // smooth but responsive — no "floaty" lag
      wheelMultiplier: 1,
      smoothWheel: true,
      syncTouch: false,   // phones keep their native momentum scrolling
      anchors: { offset: -80 },
      autoRaf: true,
    });
    return () => lenis.destroy();
  }, []);
  return null;
}
