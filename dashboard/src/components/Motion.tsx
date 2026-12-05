"use client";
// Landing-page motion primitives (framer-motion). Everything respects prefers-reduced-motion.
import { useEffect, useRef, useState } from "react";
import { motion, useInView, animate, useScroll, useSpring, useMotionValue, useTransform, useReducedMotion } from "framer-motion";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Fade + rise into view (once). */
export function Reveal({ children, delay = 0, y = 24, className = "" }: { children: React.ReactNode; delay?: number; y?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.8, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

/** Headline lines that slide up from behind a mask, one after another. */
export function MaskLines({ lines, className = "", delay = 0 }: { lines: React.ReactNode[]; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <span className={className}>
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em]">
          <motion.span className="block" initial={reduce ? false : { y: "110%" }} animate={{ y: 0 }}
            transition={{ duration: 1, delay: delay + i * 0.12, ease: EASE }}>{l}</motion.span>
        </span>
      ))}
    </span>
  );
}

/** Children appear one after another when the group scrolls into view. */
export function Stagger({ children, className = "", gap = 0.1 }: { children: React.ReactNode; className?: string; gap?: number }) {
  return (
    <motion.div className={className} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-60px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}>
      {children}
    </motion.div>
  );
}
export function Item({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className}
      variants={reduce ? {} : { hidden: { opacity: 0, y: 28, scale: 0.98 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE } } }}
      whileHover={reduce ? undefined : { y: -6, transition: { duration: 0.25 } }}>
      {children}
    </motion.div>
  );
}

/** Counts a figure like "$9.65M" or "32 hrs" up from zero when it comes into view. */
export function CountUp({ value, className = "" }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const m = value.match(/^([^0-9]*)([0-9]+(?:\.[0-9]+)?)(.*)$/);
  const [txt, setTxt] = useState(m ? `${m[1]}0${m[3]}` : value);
  useEffect(() => {
    if (!inView || !m) return;
    const target = parseFloat(m[2]), dec = (m[2].split(".")[1] ?? "").length;
    const c = animate(0, target, { duration: 1.6, ease: EASE, onUpdate: (v) => setTxt(`${m[1]}${v.toFixed(dec)}${m[3]}`) });
    return () => c.stop();
  }, [inView]); // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={ref} className={className}>{txt}</span>;
}

/** Tilts its content toward the mouse, like a physical card. */
export function Tilt({ children, className = "", max = 6 }: { children: React.ReactNode; className?: string; max?: number }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0);
  const rx = useSpring(useTransform(y, [-0.5, 0.5], [max, -max]), { stiffness: 120, damping: 14 });
  const ry = useSpring(useTransform(x, [-0.5, 0.5], [-max, max]), { stiffness: 120, damping: 14 });
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} style={{ rotateX: rx, rotateY: ry, transformPerspective: 1200 }}
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - r.left) / r.width - 0.5); y.set((e.clientY - r.top) / r.height - 0.5); }}
      onMouseLeave={() => { x.set(0); y.set(0); }}>
      {children}
    </motion.div>
  );
}

/** Thin pink bar at the top showing how far down the page you are. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  return <motion.div className="fixed top-0 left-0 right-0 h-[3px] bg-pink origin-left z-50" style={{ scaleX }} />;
}

/** Slow floating drift for decorative blobs. */
export function Drift({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} animate={reduce ? undefined : { x: [0, 40, -20, 0], y: [0, -30, 20, 0], scale: [1, 1.08, 0.96, 1] }}
      transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }} />
  );
}
