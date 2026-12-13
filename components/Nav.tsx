"use client";

import { useEffect, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import Magnetic from "./Magnetic";
import { profile } from "@/lib/content";

const LINKS = [
  { id: "home", label: "Home" },
  { id: "story", label: "Story" },
  { id: "work", label: "Work" },
  { id: "contact", label: "Contact" },
];

export default function Nav() {
  const [active, setActive] = useState("home");
  const [scrolled, setScrolled] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.3 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive((e.target as HTMLElement).dataset.nav!)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    // every chapter says which menu item it belongs to via data-nav
    document.querySelectorAll("[data-nav]").forEach((el) => io.observe(el));
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6">
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 top-0 h-[110px] bg-gradient-to-b from-night via-night/85 to-transparent transition-opacity duration-500 [mask-image:linear-gradient(to_bottom,#000_55%,transparent)] ${
          scrolled ? "opacity-100" : "opacity-0"
        }`}
      />
      <motion.div
        aria-hidden
        style={{ scaleX: progress }}
        className="absolute inset-x-0 top-0 h-[2px] origin-left bg-gradient-to-r from-glow via-lilac to-cream"
      />
      <div className="relative mx-auto flex max-w-[1240px] items-center justify-between gap-3">
        <a href="#home" className="font-display text-2xl italic text-ink sm:text-[28px]">
          mishkath<span className="text-lilac">.</span>
        </a>
        <nav
          className={`flex gap-1 rounded-full border p-1 backdrop-blur-md transition-colors duration-300 ${
            scrolled
              ? "border-white/10 bg-night/70 shadow-[0_10px_40px_-12px_rgba(0,0,0,.8),inset_0_1px_0_rgba(255,255,255,.06)]"
              : "border-white/[0.07] bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,.06)]"
          }`}
        >
          {LINKS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              className={`rounded-full px-3 py-2 text-[13px] font-medium transition-colors sm:px-4 ${
                active === l.id ? "bg-lilac text-night" : "text-ink/80 hover:text-ink"
              } ${l.id === "story" ? "hidden sm:block" : ""}`}
            >
              {l.label}
            </a>
          ))}
        </nav>
        <Magnetic className="hidden md:block">
          <a
            href={`mailto:${profile.email}`}
            className="block rounded-full border border-white/20 bg-white/[0.03] px-4 py-2 text-[13px] text-ink transition hover:border-lilac hover:bg-lilac hover:text-night"
          >
            Say hello
          </a>
        </Magnetic>
      </div>
    </header>
  );
}
