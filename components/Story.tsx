"use client";

// The scroll story: each chapter is pinned or reveals itself as you scroll.

import { animate, motion, useInView, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import Cover from "./Covers";
import Magnetic from "./Magnetic";
import { experience, profile, projects, skills, stats, story, type Project } from "@/lib/content";

const ease = [0.2, 0.7, 0.2, 1] as const;

/* ---------- shared bits ---------- */

function Chapter({ n, title }: { n: string; title: string }) {
  return (
    <motion.p
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, ease }}
      className="mb-6 flex items-center gap-3 text-[12px] uppercase tracking-[0.28em] text-mute"
    >
      <span className="font-display text-xl normal-case italic tracking-normal text-lilac">{n}</span>
      <span className="h-px w-10 bg-white/20" />
      {title}
    </motion.p>
  );
}

/** Handwritten aside, drawn in as it enters the screen. */
function Note({ children, className = "", rotate = -6 }: { children: React.ReactNode; className?: string; rotate?: number }) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.8, rotate: rotate - 8 }}
      whileInView={{ opacity: 1, scale: 1, rotate }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ type: "spring", stiffness: 200, damping: 16 }}
      className={`pointer-events-none inline-block font-hand text-[22px] leading-tight text-lilac sm:text-[26px] ${className}`}
    >
      {children}
    </motion.span>
  );
}

/* ---------- 01 · statement, revealed word by word ---------- */

function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  const y = useTransform(progress, range, [6, 0]);
  return (
    <motion.span style={{ opacity, y }} className="mr-[0.22em] inline-block">
      {children}
    </motion.span>
  );
}

export function Statement() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const words = story.statement.split(" ");
  const noteOpacity = useTransform(scrollYProgress, [0.75, 0.9], [0, 1]);
  return (
    <section id="story" data-nav="story" ref={ref} className="relative h-[260vh]">
      <div className="sticky top-0 flex h-[100svh] items-center">
        <div className="mx-auto w-full max-w-[1100px] px-5 sm:px-8">
          <Chapter n="01" title="The short version" />
          <p className="font-display text-[clamp(38px,6.2vw,92px)] leading-[1.02] tracking-[-0.015em] text-ink">
            {words.map((w, i) => {
              const start = (i / words.length) * 0.8;
              return (
                <Word key={i} progress={scrollYProgress} range={[start, start + 0.8 / words.length]}>
                  {w}
                </Word>
              );
            })}
          </p>
          <motion.div style={{ opacity: noteOpacity }} className="mt-8 text-right">
            <span className="inline-block -rotate-3 font-hand text-[26px] text-lilac sm:text-3xl">({story.statementNote})</span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 02 · the journey, pinned horizontal scroll ---------- */

export function Journey() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const chapters = [...experience].reverse(); // oldest first — it's a story
  const panels = chapters.length + 1;
  const x = useTransform(scrollYProgress, [0, 1], ["0vw", `-${(panels - 1) * 100}vw`]);
  const line = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section data-nav="story" ref={ref} className="relative bg-[linear-gradient(180deg,#08040f,#110822_30%,#110822_70%,#08040f)]" style={{ height: `${panels * 100}vh` }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* progress rail */}
        <div className="absolute inset-x-5 bottom-10 z-10 h-px bg-white/10 sm:inset-x-8">
          <motion.div style={{ scaleX: line }} className="h-full origin-left bg-gradient-to-r from-glow via-lilac to-cream" />
        </div>

        <motion.div style={{ x }} className="flex h-full">
          {/* intro panel */}
          <div className="flex h-full w-screen flex-none items-center">
            <div className="mx-auto w-full max-w-[1100px] px-5 sm:px-8">
              <Chapter n="02" title="The journey" />
              <h2 className="max-w-3xl font-display text-[clamp(44px,7vw,104px)] leading-[0.95] tracking-[-0.02em]">
                How I got <em className="text-gradient">here.</em>
              </h2>
              <p className="mt-6 max-w-md text-[17px] leading-relaxed text-mute">{story.journeyIntro}</p>
              <p className="mt-10 flex items-center gap-3 text-[12px] uppercase tracking-[0.28em] text-dim">
                keep scrolling
                <span className="inline-block animate-[nudge_1.6s_ease-in-out_infinite]">→</span>
              </p>
            </div>
          </div>

          {chapters.map((e, i) => (
            <div key={e.company} className="relative flex h-full w-screen flex-none items-center">
              {/* huge outlined year in the background */}
              <span
                aria-hidden
                className="pointer-events-none absolute right-[4vw] top-1/2 -translate-y-1/2 select-none font-display text-[clamp(140px,28vw,420px)] leading-none text-transparent [-webkit-text-stroke:1px_rgba(198,168,255,.16)]"
              >
                {e.year}
              </span>
              <div className="relative mx-auto grid w-full max-w-[1100px] gap-8 px-5 sm:px-8 md:grid-cols-[1fr_1fr] md:items-end">
                <div>
                  <p className="text-sm text-mute">{e.period} · {e.place}</p>
                  <h3 className="mt-3 font-display text-[clamp(40px,5.4vw,78px)] leading-[0.98] tracking-[-0.01em]">{e.chapter}</h3>
                  <Note className="mt-5" rotate={i % 2 ? 4 : -5}>{e.note}</Note>
                </div>
                <div className="rounded-[24px] border border-white/[0.08] bg-[#0d0619]/90 p-6 shadow-[0_30px_80px_-40px_rgba(0,0,0,.9)] sm:p-8">
                  <p className="text-[13px] uppercase tracking-[0.2em] text-lilac">{e.role}</p>
                  <p className="mt-1 text-lg text-ink">{e.company}</p>
                  <ul className="mt-5 space-y-3 text-[15px] leading-relaxed text-ink/75">
                    {e.points.map((pt) => (
                      <li key={pt} className="flex gap-3">
                        <span className="mt-[9px] h-1 w-1 flex-none rounded-full bg-lilac" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ---------- 03 · work, floating cards that stack ---------- */

function ProjectCard({ p, i, total, progress }: { p: Project; i: number; total: number; progress: MotionValue<number> }) {
  // cards further back shrink and dim as the next one lands on top
  // card i lands at progress i/(steps); the last card never gets covered
  const steps = Math.max(1, total - 1);
  const last = i === total - 1;
  const start = last ? 0.999 : i / steps;
  const scale = useTransform(progress, [start, 1], [1, last ? 1 : 1 - (total - 1 - i) * 0.04]);
  const dim = useTransform(progress, [start, last ? 1 : (i + 1) / steps], [0, last ? 0 : 0.45]);
  const tilt = i % 2 ? 1.2 : -1.2;
  const Wrapper = p.href ? "a" : "div";

  return (
    <div className="sticky flex h-[100svh] items-center justify-center" style={{ top: `${i * 14}px` }}>
      <motion.div style={{ scale }} className="w-full">
        <motion.div
          initial={{ opacity: 0, y: 80, rotate: tilt * 3 }}
          whileInView={{ opacity: 1, y: 0, rotate: tilt }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.7, ease }}
        >
          {/* idle float */}
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 5 + i * 0.7, repeat: Infinity, ease: "easeInOut" }}
          >
            <Wrapper
              {...(p.href ? { href: p.href, target: "_blank", rel: "noreferrer" } : {})}
              onPointerMove={(e: React.PointerEvent<HTMLElement>) => {
                const r = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
                e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
              }}
              className="spotlight group relative grid overflow-hidden rounded-[32px] border border-white/[0.1] bg-[#120a22] shadow-[0_50px_120px_-40px_rgba(0,0,0,.95),0_0_0_1px_rgba(255,255,255,.02),inset_0_1px_0_rgba(255,255,255,.06)] md:grid-cols-[1.2fr_1fr]"
            >
              <div className="relative aspect-[16/10] overflow-hidden md:aspect-auto md:min-h-[440px]">
                <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.04]">
                  {p.image ? (
                    <img src={p.image} alt={`${p.title} preview`} width={1600} height={1000} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  ) : (
                    <Cover kind={p.cover} />
                  )}
                </div>
                <span className="absolute left-5 top-5 rounded-full bg-night/75 px-3 py-1 font-display text-lg italic text-cream">
                  {String(i + 1).padStart(2, "0")}
                  <span className="text-mute"> / {String(total).padStart(2, "0")}</span>
                </span>
                {p.href && (
                  <span className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full bg-cream text-night transition duration-300 group-hover:rotate-45">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 12L12 4M5 4h7v7" /></svg>
                  </span>
                )}
              </div>
              <div className="flex flex-col p-6 sm:p-9">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm text-mute">
                  <span>{p.client ?? "Web app"}</span>
                  {p.year && <span className="whitespace-nowrap">{p.year}</span>}
                </div>
                <h3 className="font-display text-[36px] leading-[1.02] text-ink sm:text-[48px]">{p.title}</h3>
                <p className="mt-3 text-[16px] leading-relaxed text-ink/75">{p.summary}</p>
                <ul className="mt-5 hidden space-y-2 text-[15px] text-mute sm:block">
                  {p.points.slice(0, 3).map((pt) => (
                    <li key={pt} className="flex gap-3">
                      <span className="mt-[9px] h-1 w-1 flex-none rounded-full bg-lilac" />
                      {pt}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap gap-2 pt-6">
                  {p.stack.map((s) => (
                    <span key={s} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[13px] text-ink/80">{s}</span>
                  ))}
                </div>
              </div>
            </Wrapper>
          </motion.div>
        </motion.div>
      </motion.div>
      {/* darken cards that have been covered */}
      <motion.div style={{ opacity: dim }} className="pointer-events-none absolute inset-0 bg-night" />
    </div>
  );
}

export function Work() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <section id="work" data-nav="work" className="relative mx-auto max-w-[1180px] px-5 pt-28 sm:px-8 sm:pt-40">
      <div className="relative mb-8 max-w-3xl">
        <Chapter n="03" title="Selected work" />
        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease }}
          className="font-display text-[clamp(46px,7vw,108px)] leading-[0.95] tracking-[-0.02em]"
        >
          Things I&apos;ve <em className="text-gradient">shipped.</em>
        </motion.h2>
        <p className="mt-6 max-w-md text-[17px] text-mute">{story.workIntro}</p>
        <Note className="absolute -right-2 top-10 hidden md:block" rotate={7}>no lorem ipsum was harmed ↓</Note>
      </div>
      <div ref={ref} className="relative">
        {projects.map((p, i) => (
          <ProjectCard key={p.slug} p={p} i={i} total={projects.length} progress={scrollYProgress} />
        ))}
      </div>
    </section>
  );
}

/* ---------- 04 · numbers that count up ---------- */

function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const match = value.match(/^([\d.]+)(.*)$/);
  const target = match ? parseFloat(match[1]) : 0;
  const decimals = match?.[1].includes(".") ? 1 : 0;
  const [shown, setShown] = useState(match ? (0).toFixed(decimals) + match[2] : value);

  useEffect(() => {
    if (!inView || !match) return;
    const c = animate(0, target, {
      duration: 1.2,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(v.toFixed(decimals) + match[2]),
    });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  return <span ref={ref}>{shown}</span>;
}

export function Numbers() {
  return (
    <section className="relative mx-auto max-w-[1180px] px-5 py-28 sm:px-8 sm:py-40">
      <Chapter n="04" title="By the numbers" />
      <div className="grid gap-x-10 gap-y-14 sm:grid-cols-2">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, ease }}
            className={`border-t border-white/10 pt-6 ${i % 2 ? "sm:mt-24" : ""}`}
          >
            <div className="text-gradient font-display text-[clamp(84px,12vw,168px)] leading-[0.9] tracking-[-0.03em]">
              <CountUp value={s.value} />
            </div>
            <p className="mt-3 max-w-xs text-[17px] text-mute">{s.label}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ---------- 05 · the toolbox, floating pills ---------- */

function FloatingPill({ label, group, i, progress }: { label: string; group: string; i: number; progress: MotionValue<number> }) {
  const speed = ((i * 37) % 7) - 3; // deterministic -3..3 so server and client agree
  const y = useTransform(progress, [0, 1], [speed * 28, speed * -28]);
  const primary = group === "Frontend" || group === "Motion & 3D";
  return (
    <motion.li style={{ y }} className="list-none">
      <motion.span
        initial={{ opacity: 0, scale: 0.6 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ type: "spring", stiffness: 260, damping: 18, delay: (i % 8) * 0.015 }}
        whileHover={{ scale: 1.08, rotate: speed }}
        className={`inline-block rounded-full border px-5 py-2.5 text-[15px] transition-colors sm:text-[17px] ${
          primary ? "border-lilac/30 bg-lilac/[0.08] text-ink" : "border-white/10 bg-white/[0.03] text-ink/80"
        } hover:border-lilac hover:bg-lilac hover:text-night`}
        style={{ animation: `bob ${4 + (i % 5) * 0.6}s ${(i % 6) * -0.7}s ease-in-out infinite` }}
      >
        {label}
      </motion.span>
    </motion.li>
  );
}

export function Toolbox() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const all = skills.flatMap((g) => g.items.map((label) => ({ label, group: g.group })));
  return (
    <section ref={ref} className="relative overflow-hidden py-28 sm:py-36">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
        <Chapter n="05" title="The toolbox" />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="font-display text-[clamp(44px,6.5vw,96px)] leading-[0.95] tracking-[-0.02em]">
            What&apos;s in the <em className="text-gradient">bag.</em>
          </h2>
          <Note rotate={-4}>the bag is mostly TypeScript</Note>
        </div>
      </div>
      <ul className="mx-auto mt-16 flex max-w-[1000px] flex-wrap justify-center gap-x-3 gap-y-5 px-5">
        {all.map((s, i) => (
          <FloatingPill key={s.label} {...s} i={i} progress={scrollYProgress} />
        ))}
      </ul>
    </section>
  );
}

/* ---------- 06 · finale ---------- */

/**
 * Cut-out portrait of the real me between two lines of huge type: the first line sits
 * behind my head, the second in front of my shoulders (magazine-cover depth).
 * It breaks into a big grin — once on its own when it scrolls into view, on hover,
 * on tap, and when the visitor reaches for "Say hello".
 */
function SmilePortrait({ grin, onHover, onTap }: { grin: boolean; onHover: (on: boolean) => void; onTap: () => void }) {
  const [tried, setTried] = useState(false);
  return (
    <div className="relative mx-auto h-[clamp(460px,78vh,860px)] w-full max-w-[1240px]">
      {/* line 1 — behind the head */}
      <motion.p
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease }}
        className="absolute inset-x-0 top-[2%] z-0 select-none whitespace-nowrap font-display text-[clamp(44px,10.5vw,170px)] uppercase leading-none tracking-[-0.03em] text-ink"
      >
        {story.closing[0]}
      </motion.p>

      {/* glow behind me — warms up when I grin */}
      <div
        className={`pointer-events-none absolute left-1/2 top-[42%] z-[1] h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[90px] transition-all duration-700 ${
          grin ? "scale-110 bg-[#ff9d6c]/35" : "scale-100 bg-glow/30"
        }`}
      />

      {/* me */}
      <motion.button
        type="button"
        initial={{ opacity: 0, y: 60 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, ease }}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") { onHover(true); setTried(true); } }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") onHover(false); }}
        onClick={() => { onTap(); setTried(true); }}
        aria-label={grin ? "Photo of Mishkath grinning" : "Photo of Mishkath — hover or tap to make him smile"}
        className="absolute bottom-0 left-1/2 z-10 h-[97%] -translate-x-1/2 cursor-pointer [mask-image:linear-gradient(to_bottom,#000_70%,transparent_98%)]"
        style={{ aspectRatio: "1000 / 1188" }}
      >
        <span className={`absolute inset-0 transition-transform duration-500 ease-out ${grin ? "scale-[1.025]" : ""}`}>
          {/* both photos are aligned, so the quick crossfade reads as one real smile */}
          <img src="/photos/me-soft.webp" alt="" width={1000} height={1188} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain" />
          <img
            src="/photos/me-grin.webp" alt="" width={1000} height={1188} loading="lazy" decoding="async"
            className={`absolute inset-0 h-full w-full object-contain transition-opacity ease-out ${grin ? "opacity-100 duration-200" : "opacity-0 duration-300"}`}
          />
        </span>

      </motion.button>

      {/* hint, floating beside my head */}
      <span
        className={`pointer-events-none absolute left-1/2 top-[26%] z-30 ml-[clamp(80px,13vw,200px)] flex items-center gap-2 rounded-full border border-white/15 bg-night/75 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink shadow-lg backdrop-blur-sm transition duration-300 sm:text-xs ${
          tried && !grin ? "opacity-0" : "opacity-100"
        }`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${grin ? "bg-[#ffb37a]" : "animate-ping bg-lilac"}`} />
        {grin ? "there it is" : (
          <>
            <span className="[@media(hover:none)]:hidden">hover me</span>
            <span className="hidden [@media(hover:none)]:inline">tap me</span>
          </>
        )}
      </span>

      {/* line 2 — in front of my shoulders */}
      <motion.p
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease, delay: 0.1 }}
        className="text-gradient pointer-events-none absolute inset-x-0 bottom-[4%] z-20 select-none whitespace-nowrap font-display text-[clamp(44px,10.5vw,170px)] uppercase italic leading-none tracking-[-0.03em] [text-shadow:0_10px_40px_rgba(8,4,15,.35)]"
      >
        {story.closing[1]}
      </motion.p>
    </div>
  );
}

/** Live local time in Dubai, rendered only after mount (so server and client HTML match). */
function DubaiTime() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(t);
  }, []);
  if (!now) return <span className="tabular-nums">--:--</span>;
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", minute: "2-digit" }).format(now);
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", hour12: false }).format(now));
  const mood = h < 7 ? "probably asleep (or debugging)" : h < 12 ? "coffee + code" : h < 18 ? "shipping things" : "probably still coding";
  return (
    <span>
      <span className="tabular-nums text-ink">{time}</span> <span className="hidden sm:inline">— {mood}</span>
    </span>
  );
}

function EmailLink() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(profile.email); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ }
  };
  return (
    <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-4">
      <a
        href={`mailto:${profile.email}`}
        className="group relative inline-block break-all font-display text-[clamp(32px,6.6vw,100px)] leading-[0.95] tracking-[-0.02em] text-ink"
      >
        {/* one text layer: its background slides from plain ink to the gradient on hover */}
        <span className="bg-clip-text text-transparent transition-[background-position] duration-700 ease-[cubic-bezier(.2,.7,.2,1)] [background-image:linear-gradient(100deg,#e9dcff_0%,#c6a8ff_22%,#f4d9c6_45%,#f5f0ff_55%,#f5f0ff_100%)] [background-position:100%_0] [background-size:225%_100%] group-hover:[background-position:0%_0]">
          {profile.email}
        </span>
        <span className="absolute -bottom-2 left-0 h-[3px] w-full origin-left scale-x-0 bg-gradient-to-r from-glow via-lilac to-cream transition-transform duration-700 ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-x-100" />
      </a>
      <button
        type="button"
        onClick={copy}
        className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-ink/80 transition hover:border-lilac hover:text-lilac"
      >
        {copied ? "copied ✓" : "copy"}
      </button>
    </div>
  );
}

export function Contact() {
  const [hovering, setHovering] = useState(false); // cursor on the photo
  const [reaching, setReaching] = useState(false); // cursor on "Say hello"
  const [tapped, setTapped] = useState(false);     // touch toggle
  const [preview, setPreview] = useState(false);   // one-time smile when the portrait first shows
  const previewRef = useRef<HTMLDivElement>(null);
  const seen = useInView(previewRef, { once: true, amount: 0.7 });
  useEffect(() => {
    if (!seen) return;
    const on = setTimeout(() => setPreview(true), 600);
    const off = setTimeout(() => setPreview(false), 2000);
    return () => { clearTimeout(on); clearTimeout(off); };
  }, [seen]);
  const grin = hovering || reaching || tapped || preview;

  const rows = [
    { n: "01", label: "LinkedIn", value: "in/mishkathbk", href: profile.linkedin },
    { n: "02", label: "GitHub", value: "@mishkathbk", href: profile.github },
    { n: "03", label: "Phone / WhatsApp", value: profile.phone, href: `tel:${profile.phoneHref}` },
  ];

  return (
    <section id="contact" data-nav="contact" className="relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_35%,#24104a_0%,#120926_55%,#08040f_100%)]" />
      <div className="relative mx-auto max-w-[1240px] px-5 pt-28 text-center sm:px-8 sm:pt-36">
        <div className="flex justify-center"><Chapter n="06" title="Your turn" /></div>

        <div ref={previewRef}>
          <SmilePortrait grin={grin} onHover={setHovering} onTap={() => setTapped((t) => !t)} />
        </div>

        <p className="mx-auto mt-10 max-w-lg text-mute">
          Open to full stack and frontend roles in the UAE, and to freelance projects. Based in {profile.location}.
        </p>
        <div className="relative mt-8 inline-block">
          <Magnetic strength={0.35}>
            <a
              href={`mailto:${profile.email}`}
              onPointerEnter={() => setReaching(true)}
              onPointerLeave={() => setReaching(false)}
              onFocus={() => setReaching(true)}
              onBlur={() => setReaching(false)}
              className="group inline-flex items-center gap-3 rounded-full bg-cream px-8 py-4 text-[15px] font-semibold text-night shadow-[0_0_0_1px_rgba(255,255,255,.4),0_20px_60px_-15px_rgba(198,168,255,.6)] transition hover:bg-lilac"
            >
              Say hello
              <svg className="transition-transform duration-300 group-hover:translate-x-1" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
            </a>
          </Magnetic>
          <Note className="absolute -right-44 top-1 hidden w-40 text-left sm:block" rotate={-8}>I reply faster than my CI pipeline</Note>
        </div>

        {/* ---- contact block ---- */}
        <div className="mt-28 text-left sm:mt-36">
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-white/10 py-4 text-[13px] text-mute">
            <span className="flex items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </span>
              <span className="text-ink">Available for new projects</span>
            </span>
            <span>Dubai · <DubaiTime /></span>
          </div>

          <p className="mt-14 text-[12px] uppercase tracking-[0.28em] text-mute">Drop me a line</p>
          <EmailLink />

          <ul className="mt-16 border-t border-white/10">
            {rows.map((r) => (
              <li key={r.n}>
                <a
                  href={r.href}
                  target={r.href.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  className="group relative grid grid-cols-[auto_1fr_auto] items-center gap-5 overflow-hidden border-b border-white/10 py-6 sm:gap-10 sm:py-8"
                >
                  <span className="absolute inset-0 origin-left scale-x-0 bg-gradient-to-r from-lilac/[0.12] to-transparent transition-transform duration-500 ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-x-100" />
                  <span className="relative font-display text-lg italic text-lilac sm:text-xl">{r.n}</span>
                  <span className="relative flex flex-wrap items-baseline gap-x-6 gap-y-1 transition-transform duration-500 ease-[cubic-bezier(.2,.7,.2,1)] group-hover:translate-x-3">
                    <span className="font-display text-[clamp(30px,4.4vw,60px)] leading-none text-ink">{r.label}</span>
                    <span className="text-[15px] text-mute transition-colors group-hover:text-ink">{r.value}</span>
                  </span>
                  <span className="relative grid h-12 w-12 place-items-center rounded-full border border-white/15 text-ink transition duration-500 group-hover:rotate-45 group-hover:border-lilac group-hover:bg-lilac group-hover:text-night sm:h-14 sm:w-14">
                    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 12L12 4M5 4h7v7" /></svg>
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <footer className="mt-14 flex flex-wrap items-center justify-between gap-4 text-[13px] text-dim">
            <span>© {new Date().getFullYear()} {profile.fullName}</span>
            <span className="hidden sm:inline">Built with Next.js, React Three Fiber &amp; a 3D me.</span>
            <a href="#home" className="group inline-flex items-center gap-2 text-ink/80 transition hover:text-lilac">
              Back to top <span className="inline-block transition-transform duration-300 group-hover:-translate-y-1">↑</span>
            </a>
          </footer>
        </div>
      </div>

      {/* giant signature running off the bottom of the page */}
      <div aria-hidden className="pointer-events-none relative mt-10 select-none overflow-hidden">
        <p className="translate-y-[22%] text-center font-display text-[25vw] italic leading-[0.8] tracking-[-0.04em] text-transparent [-webkit-text-stroke:1px_rgba(198,168,255,.4)]">
          mishkath<span className="text-lilac [-webkit-text-stroke:0]">.</span>
        </p>
      </div>
    </section>
  );
}
