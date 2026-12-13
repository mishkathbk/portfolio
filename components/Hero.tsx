"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useProgress } from "@react-three/drei";
import type { Reaction } from "./Avatar";
import { profile } from "@/lib/content";
import { blip, setSoundEnabled } from "@/lib/sound";

const Avatar = dynamic(() => import("./Avatar"), { ssr: false });

const REACTIONS: { ex: Reaction["ex"]; say: string; tilt: number }[] = [
  { ex: "smile", say: "Oh hey! Welcome in.", tilt: 0.12 },
  { ex: "wow", say: "Whoa — you found the secret button.", tilt: -0.05 },
  { ex: "wink", say: "ERPs by day, 3D portfolios by night.", tilt: 0.15 },
  { ex: "hmm", say: "React or NestJS? Why not both.", tilt: -0.14 },
  { ex: "laugh", say: "Okay okay — scroll down for my work!", tilt: 0.08 },
];

function Loader() {
  const live = useProgress();
  // The server always renders 0%; wait until after hydration to show real progress
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const progress = mounted ? live.progress : 0;
  const active = mounted ? live.active : false;
  return (
    <AnimatePresence>
      {active || progress < 100 ? (
        <motion.div
          className="absolute inset-0 z-20 grid place-items-center"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="w-44 text-center text-xs tracking-wide text-mute">
            Loading me… {Math.round(progress)}%
            <div className="mt-3 h-[2px] overflow-hidden rounded bg-white/10">
              <div className="h-full bg-lilac transition-[width] duration-200" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export default function Hero() {
  const reaction = useRef<Reaction | null>(null);
  const count = useRef(0);
  const [bubble, setBubble] = useState<{ id: number; text: string } | null>(null);
  const [hinted, setHinted] = useState(false);
  const [ready, setReady] = useState(false);
  const [sound, setSound] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const onHit = useCallback(() => {
    const r = REACTIONS[count.current++ % REACTIONS.length];
    reaction.current = { id: count.current, ex: r.ex, tilt: r.tilt, until: performance.now() + 2600 };
    setBubble({ id: count.current, text: r.say });
    setHinted(true);
    blip(r.ex);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setBubble(null), 2600);
  }, []);
  const onReady = useCallback(() => setReady(true), []);

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    setSoundEnabled(next);
    if (next) blip("smile");
  };

  return (
    <section id="home" data-nav="home" className="relative h-[100svh] min-h-[620px] overflow-hidden">
      {/* plain backdrop — no visible light shapes, the lighting lives on the model */}
      <div className="absolute inset-0 bg-[radial-gradient(80%_65%_at_50%_34%,#2a1452_0%,#170b31_45%,#0a0514_80%,#08040f_100%)]" />

      <Avatar reaction={reaction} onHit={onHit} onReady={onReady} />
      <Loader />

      {/* bottom fade so the text and next section blend in */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-night from-12% via-night/75 via-50% to-transparent" />

      {/* hint */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: ready && !hinted ? 1 : 0, y: ready ? 0 : 8 }}
        transition={{ delay: ready && !hinted ? 0.4 : 0, duration: 0.4 }}
        className="pointer-events-none absolute right-[8%] top-[10.5%] z-10 -rotate-6 font-hand text-[22px] text-ink sm:right-[22%] sm:top-[22%] sm:text-3xl"
      >
        psst… click me!
        <svg className="ml-1 inline" width="28" height="24" viewBox="0 0 26 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M24 2C18 6 10 12 3 19M3 19l1-7M3 19l7-1" />
        </svg>
      </motion.div>

      {/* speech bubble */}
      <AnimatePresence>
        {bubble && (
          <motion.div
            key={bubble.id}
            initial={{ opacity: 0, scale: 0.85, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
            className="pointer-events-none absolute left-1/2 top-[9%] z-10 -translate-x-1/2 sm:left-[64%] sm:top-[16%] sm:translate-x-0"
          >
            <div className="relative max-w-[70vw] whitespace-nowrap rounded-2xl bg-cream px-4 py-2 font-hand text-xl text-plum shadow-2xl shadow-black/40 sm:text-2xl">
              {bubble.text}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* name */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[8svh] z-10 px-5 text-center">
        <motion.h1
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="relative inline-block font-display text-[clamp(56px,10.5vw,148px)] leading-[0.9] tracking-[-0.02em] text-ink [text-shadow:0_4px_30px_rgba(8,4,15,.85),0_0_60px_rgba(8,4,15,.6)]"
        >
          <span className="absolute -left-1 -top-[0.55em] sm:-top-[0.42em] -rotate-6 font-hand text-[clamp(22px,2.4vw,32px)] leading-none tracking-normal text-lilac [text-shadow:0_2px_14px_rgba(8,4,15,.95)]">
            Hey, I&apos;m
          </span>
          <span className="sr-only">Mishkath.</span>
          <span aria-hidden className="inline-flex overflow-hidden pb-[0.08em]">
            {"Mishkath".split("").map((c, i) => (
              <motion.span
                key={i}
                className="inline-block"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ delay: i * 0.03, duration: 0.7, ease: [0.2, 0.75, 0.15, 1] }}
              >
                {c}
              </motion.span>
            ))}
            <motion.span
              className="inline-block text-lilac"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 300, damping: 14 }}
            >
              .
            </motion.span>
          </span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="mx-auto mt-4 max-w-xl font-display text-lg italic leading-snug text-[#ddd2f5] sm:text-xl"
        >
          {profile.tagline}
        </motion.p>
      </div>

      <a href="#story" className="absolute bottom-6 left-6 z-10 hidden text-center text-[10px] tracking-[0.3em] text-mute sm:block lg:left-10">
        SCROLL
        <span className="mx-auto mt-2 block h-6 w-px origin-top animate-pulse bg-mute" />
      </a>

      <button
        onClick={toggleSound}
        aria-pressed={sound}
        className="absolute bottom-5 right-5 z-20 flex items-center gap-2 rounded-full border border-white/15 bg-night/60 px-4 py-3 text-[11px] font-semibold tracking-[0.12em] text-ink backdrop-blur-md transition hover:border-lilac/60 focus-visible:outline-2 focus-visible:outline-lilac"
      >
        <span className="flex h-3 items-end gap-[2px]">
          {[0, 1, 2, 3].map((i) => (
            <i
              key={i}
              className="block w-[2px] bg-lilac"
              style={{ height: sound ? undefined : "40%", animation: sound ? `eq .9s ${i * 0.15}s ease-in-out infinite` : "none" }}
            />
          ))}
        </span>
        {sound ? "SOUND ON" : "SOUND OFF"}
      </button>
      <style>{`@keyframes eq{0%,100%{height:30%}50%{height:100%}}`}</style>

      <div className="absolute right-4 top-1/2 z-10 hidden -translate-y-1/2 text-[10px] tracking-[0.3em] text-dim [writing-mode:vertical-rl] lg:block">
        FULL STACK · REACT · NEXT.JS · NESTJS
      </div>
    </section>
  );
}
