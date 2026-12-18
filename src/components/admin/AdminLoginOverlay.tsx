"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

interface AdminLoginOverlayProps {
  onAuthenticate: (identifier: string, password: string) => Promise<boolean>;
  onSuccessComplete: () => void;
}

type LoginStage = "form" | "success_smile" | "success_circle" | "exiting";
type RejectPhase = "idle" | "pull" | "launch";

// Single shared AudioContext — NEVER creates a new context per keystroke (prevents browser freeze!)
let sharedAudioCtx: AudioContext | null = null;
let lastKeyToneTs = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!sharedAudioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) return null;
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playSound(kind: "key" | "pull" | "launch" | "success") {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    if (kind === "key") {
      const ts = performance.now();
      if (ts - lastKeyToneTs < 40) return; // throttle rapid typing audio
      lastKeyToneTs = ts;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.035);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    } else if (kind === "pull") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    } else if (kind === "launch") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.26);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.29);
    } else {
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.075);
        gain.gain.setValueAtTime(0.045, now + i * 0.075);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.26);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.075);
        osc.stop(now + i * 0.075 + 0.28);
      });
    }
  } catch {
    // ignore audio policy errors
  }
}

function quadPoint(
  t: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number]
): [number, number] {
  const mt = 1 - t;
  return [
    mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
    mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1],
  ];
}

export function AdminLoginOverlay({
  onAuthenticate,
  onSuccessComplete,
}: AdminLoginOverlayProps) {
  const { getBrandTheme, settings } = useStore();
  const theme = getBrandTheme("brownie");

  const [stage, setStage] = useState<LoginStage>("form");
  const [rejectPhase, setRejectPhase] = useState<RejectPhase>("idle");

  const [identifier, setIdentifier] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [snapshotCount, setSnapshotCount] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const onSuccessCompleteRef = useRef(onSuccessComplete);
  useEffect(() => {
    onSuccessCompleteRef.current = onSuccessComplete;
  }, [onSuccessComplete]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // ===== ZERO-LAG 120FPS ELASTIC CORD PHYSICS (Direct SVG DOM mutation via rAF — 0 React re-renders!) =====
  const cordPathRef = useRef<SVGPathElement | null>(null);
  const springRef = useRef({
    y: 44, // current sag Y (44 = flat bottom of 44px input)
    v: 0, // velocity
    targetY: 44,
    mode: "curve" as "curve" | "vshape",
    running: false,
    rafId: 0,
  });

  const updateCordDom = useCallback((y: number, mode: "curve" | "vshape") => {
    const pathEl = cordPathRef.current;
    if (!pathEl) return;
    if (mode === "vshape") {
      // Sharp V slingshot pull-back (exact video look)
      pathEl.setAttribute("d", `M 6 44 L 160 ${y.toFixed(2)} L 314 44`);
    } else {
      // Smooth elastic bow during typing & snap-back
      pathEl.setAttribute("d", `M 6 44 Q 160 ${y.toFixed(2)} 314 44`);
    }
  }, []);

  const ensureSpringLoop = useCallback(() => {
    const s = springRef.current;
    if (s.running) return;
    s.running = true;

    const tick = () => {
      const stiffness = s.mode === "vshape" ? 0.18 : 0.24;
      const damping = s.mode === "vshape" ? 0.72 : 0.68;
      const force = (s.targetY - s.y) * stiffness;
      s.v = (s.v + force) * damping;
      s.y += s.v;

      updateCordDom(s.y, s.mode);

      if (Math.abs(s.targetY - s.y) < 0.08 && Math.abs(s.v) < 0.08) {
        s.y = s.targetY;
        s.v = 0;
        updateCordDom(s.y, s.mode);
        s.running = false;
        return;
      }
      s.rafId = requestAnimationFrame(tick);
    };
    s.rafId = requestAnimationFrame(tick);
  }, [updateCordDom]);

  useEffect(() => {
    const s = springRef.current;
    return () => {
      if (s.rafId) cancelAnimationFrame(s.rafId);
      s.running = false;
    };
  }, []);

  const impulseCord = useCallback(
    (velocityKick: number, nextTargetY: number, mode: "curve" | "vshape" = "curve") => {
      const s = springRef.current;
      s.mode = mode;
      s.targetY = nextTargetY;
      s.v += velocityKick;
      ensureSpringLoop();
    },
    [ensureSpringLoop]
  );

  // Sync cord resting sag smoothly when typing
  const handlePasswordChange = (nextVal: string) => {
    if (rejectPhase === "pull") return;
    if (rejectPhase === "launch") {
      // If user starts typing immediately after launch, let them type without blocking!
      setRejectPhase("idle");
      setSnapshotCount(0);
    }
    setPassword(nextVal);
    if (errorMsg) setErrorMsg(null);

    playSound("key");
    const restSag = 44 + Math.min(nextVal.length * 0.75, 9);
    impulseCord(3.2, restSag, "curve");
  };

  // Visual dot count
  const visibleDotCount = useMemo(() => {
    const count =
      rejectPhase !== "idle" || stage !== "form"
        ? snapshotCount
        : password.length;
    return Math.min(count, 20);
  }, [password.length, rejectPhase, stage, snapshotCount]);

  // Precompute slingshot & smile coordinates for each dot
  const dots = useMemo(() => {
    const n = visibleDotCount;
    const spacing = n > 14 ? 11 : 13;
    const startX = 16;

    return Array.from({ length: n }).map((_, idx) => {
      const inputX = startX + idx * spacing;

      // Resting on the LEFT slope of the V slingshot (just like frame 00:00 of the video!)
      const frac = n <= 1 ? 0.85 : 0.24 + (idx / Math.max(n - 1, 1)) * 0.72;
      const pullX = 16 + frac * 144; // climbs down from left toward center (160)
      const pullY = 42 + frac * 42; // follows the V-cord slope down to y=84

      // Slingshot upward/outward launch trajectory (exact frame 00:01 scatter!)
      const norm = n <= 1 ? 0 : (idx / (n - 1)) * 2 - 1; // -1..1
      const launchX = norm * 165 + (idx % 2 === 0 ? -12 : 12);
      const launchY = -195 - (1 - Math.abs(norm)) * 85;

      // Success smile curve (frame 00:03!)
      const smileT = 0.08 + (n <= 1 ? 0.42 : (idx / (n - 1)) * 0.84);
      const [smileX, smileY] = quadPoint(
        smileT,
        [44, 62],
        [160, 168],
        [276, 62]
      );

      return {
        idx,
        inputX,
        pullX,
        pullY,
        launchX,
        launchY,
        smileX,
        smileY,
      };
    });
  }, [visibleDotCount]);

  const cordColor =
    rejectPhase !== "idle"
      ? "#F87171"
      : password.length === 0
      ? theme.border
      : password.length < 6
      ? "#D97706"
      : theme.accent;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || rejectPhase !== "idle" || stage !== "form") return;

    if (!password) {
      setErrorMsg("Lütfen şifrenizi girin.");
      inputRef.current?.focus();
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    const countSnap = Math.max(password.length, 6);
    const ok = await onAuthenticate(identifier.trim(), password);
    setSubmitting(false);

    if (ok) {
      setSnapshotCount(countSnap);
      setStage("success_smile");
      playSound("success");

      setTimeout(() => {
        setStage("success_circle");
      }, 650);

      setTimeout(() => {
        setStage("exiting");
      }, 1450);

      setTimeout(() => {
        onSuccessCompleteRef.current();
      }, 1780);
      return;
    }

    // ===== WRONG PASSWORD: V-SLINGSHOT PULL & LAUNCH =====
    setSnapshotCount(countSnap);
    setRejectPhase("pull");
    playSound("pull");
    impulseCord(4, 90, "vshape");

    // Snap upward & catapult the dots off the card!
    setTimeout(() => {
      playSound("launch");
      setRejectPhase("launch");
      setPassword("");
      setErrorMsg("Hatalı kullanıcı adı veya şifre. Tekrar deneyin.");
      impulseCord(-16, 44, "curve");
      inputRef.current?.focus();
    }, 340);

    // Cleanly reset launch particles
    setTimeout(() => {
      setRejectPhase((curr) => (curr === "launch" ? "idle" : curr));
      setSnapshotCount(0);
    }, 1050);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: stage === "exiting" ? 0 : 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-hidden"
      style={{
        backgroundColor: theme.bg,
        color: theme.text,
      }}
    >
      {/* Luxury Espresso & Gold Blurred Dashboard Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute -top-36 -left-24 w-[480px] h-[480px] rounded-full blur-[135px] opacity-25"
          style={{ backgroundColor: theme.accent }}
        />
        <div
          className="absolute -bottom-40 -right-24 w-[520px] h-[520px] rounded-full blur-[145px] opacity-20"
          style={{ backgroundColor: theme.accent }}
        />
        {/* Subtle blurred dashboard silhouette in BROWNİE tones */}
        <div className="max-w-5xl mx-auto mt-16 px-8 opacity-15 blur-xl scale-105 select-none">
          <div
            className="h-10 w-60 rounded-xl mb-6"
            style={{ backgroundColor: theme.accent }}
          />
          <div
            className="h-52 w-full rounded-3xl mb-6"
            style={{ backgroundColor: theme.surface }}
          />
          <div className="grid grid-cols-3 gap-5">
            <div className="h-32 rounded-2xl" style={{ backgroundColor: theme.surface }} />
            <div className="h-32 rounded-2xl" style={{ backgroundColor: theme.accent }} />
            <div className="h-32 rounded-2xl" style={{ backgroundColor: theme.surface }} />
          </div>
        </div>
        <div
          className="absolute inset-4 sm:inset-7 pointer-events-none rounded-3xl"
          style={{ border: `1px solid ${theme.border}` }}
        />
      </div>

      {/* Main Frosted Luxury Card (NO `layout` prop — zero layout thrashing!) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{
          opacity: stage === "exiting" ? 0 : 1,
          scale: stage === "exiting" ? 0.97 : 1,
          y: 0,
        }}
        transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[400px] rounded-[28px] p-6 sm:p-8 shadow-[0_32px_90px_rgba(0,0,0,0.62)] backdrop-blur-2xl overflow-visible"
        style={{
          background: `linear-gradient(165deg, ${theme.surface}F2 0%, ${theme.bg}F7 100%)`,
          border: `1px solid ${theme.border}`,
        }}
      >
        <AnimatePresence mode="wait">
          {stage === "form" ? (
            <motion.div
              key="login-form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              {/* Brand Header */}
              <div className="flex items-center gap-3.5">
                <div
                  className="h-12 w-24 rounded-xl overflow-hidden flex items-center justify-center shrink-0 shadow-inner"
                  style={{
                    backgroundColor: "#241608",
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  <img
                    src={theme.logo}
                    alt={theme.displayName}
                    className="h-full w-full object-contain p-1.5"
                  />
                </div>
                <div className="min-w-0">
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.2em]"
                    style={{ color: theme.accent }}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    <span>Yönetim Paneli</span>
                  </span>
                  <h1 className="font-serif text-lg sm:text-xl font-semibold leading-snug">
                    {settings.storeName || theme.displayName}
                  </h1>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Identifier */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-identifier"
                    className="block text-[11px] font-semibold uppercase tracking-[0.14em] opacity-75"
                  >
                    Kullanıcı Adı veya E-posta
                  </label>
                  <input
                    id="admin-identifier"
                    type="text"
                    autoComplete="username"
                    required
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="admin"
                    className="w-full h-11 px-3.5 rounded-xl text-sm outline-none transition-colors"
                    style={{
                      backgroundColor: theme.bg,
                      border: `1px solid ${theme.border}`,
                      color: theme.text,
                    }}
                  />
                </div>

                {/* Slingshot Elastic Password Field */}
                <div className="space-y-1.5 overflow-visible">
                  <label
                    htmlFor="admin-password"
                    className="block text-[11px] font-semibold uppercase tracking-[0.14em] opacity-75"
                  >
                    Şifre
                  </label>

                  <div className="relative h-11 overflow-visible">
                    {/* Native input stays 100% responsive & never locks */}
                    <input
                      id="admin-password"
                      ref={inputRef}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onFocus={() => setIsFocused(true)}
                      onBlur={() => setIsFocused(false)}
                      onChange={(e) => handlePasswordChange(e.target.value)}
                      className={`w-full h-11 pl-3.5 pr-11 rounded-t-xl rounded-b-lg text-sm outline-none ${
                        showPassword && rejectPhase === "idle"
                          ? ""
                          : "text-transparent caret-transparent"
                      }`}
                      style={{
                        backgroundColor: theme.bg,
                        borderTop: `1px solid ${theme.border}`,
                        borderLeft: `1px solid ${theme.border}`,
                        borderRight: `1px solid ${theme.border}`,
                        color:
                          showPassword && rejectPhase === "idle"
                            ? theme.text
                            : "transparent",
                      }}
                    />

                    {/* Custom Placeholder (never overlaps dots!) */}
                    {password.length === 0 && rejectPhase === "idle" && (
                      <span
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm opacity-40 select-none z-20"
                        style={{ color: theme.muted }}
                      >
                        Şifrenizi yazın
                      </span>
                    )}

                    {/* Real Password Dots Layer (pure CSS positioning during typing -> Framer slingshot on reject!) */}
                    {(!showPassword || rejectPhase !== "idle") && (
                      <div
                        onClick={() => inputRef.current?.focus()}
                        className="pointer-events-none absolute top-0 left-0 w-full h-28 overflow-visible z-30"
                      >
                        {dots.map((dot) => {
                          if (rejectPhase === "idle") {
                            // Ultra-fast zero-lag CSS dot during typing!
                            return (
                              <span
                                key={`dot-${dot.idx}`}
                                style={{
                                  left: `${(dot.inputX / 320) * 100}%`,
                                  top: 17,
                                  backgroundColor: theme.text,
                                  boxShadow: `0 0 8px ${theme.accent}66`,
                                }}
                                className="absolute w-2.5 h-2.5 -ml-1 rounded-full transition-transform duration-100"
                              />
                            );
                          }

                          return (
                            <motion.span
                              key={`slingshot-dot-${dot.idx}`}
                              initial={{
                                left: `${(dot.inputX / 320) * 100}%`,
                                top: 17,
                                x: 0,
                                y: 0,
                                opacity: 1,
                                scale: 1,
                              }}
                              animate={
                                rejectPhase === "pull"
                                  ? {
                                      left: `${(dot.pullX / 320) * 100}%`,
                                      top: dot.pullY - 9,
                                      x: 0,
                                      y: 0,
                                      opacity: 1,
                                      scale: 1,
                                    }
                                  : {
                                      left: `${(dot.pullX / 320) * 100}%`,
                                      top: dot.pullY - 9,
                                      x: dot.launchX,
                                      y: [0, dot.launchY, dot.launchY + 140],
                                      opacity: [1, 1, 0],
                                      scale: [1, 1.25, 0.7],
                                    }
                              }
                              transition={
                                rejectPhase === "pull"
                                  ? {
                                      duration: 0.28,
                                      delay: dot.idx * 0.014,
                                      ease: [0.34, 1.2, 0.64, 1],
                                    }
                                  : {
                                      duration: 0.68,
                                      delay: dot.idx * 0.01,
                                      ease: [0.16, 1, 0.3, 1],
                                    }
                              }
                              style={{
                                backgroundColor: theme.text,
                                boxShadow: "0 0 10px rgba(248,246,242,0.8)",
                              }}
                              className="absolute w-2.5 h-2.5 -ml-1 rounded-full"
                            />
                          );
                        })}

                        {/* Crisp CSS Blinking Caret */}
                        {isFocused && rejectPhase === "idle" && !showPassword && (
                          <span
                            style={{
                              left: `${((16 + dots.length * (dots.length > 14 ? 11 : 13)) / 320) * 100}%`,
                              backgroundColor: theme.accent,
                            }}
                            className="absolute top-[13px] w-[1.5px] h-4 animate-pulse"
                          />
                        )}
                      </div>
                    )}

                    {/* Eye Toggle */}
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 opacity-65 hover:opacity-100 transition-opacity z-40"
                      style={{ color: theme.accent }}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>

                    {/* 120fps rAF-driven Elastic Bottom Slingshot Cord SVG */}
                    <svg
                      viewBox="0 0 320 105"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute top-0 left-0 w-full h-[105px] overflow-visible z-20"
                    >
                      <path
                        ref={cordPathRef}
                        d="M 6 44 Q 160 44 314 44"
                        fill="none"
                        stroke={cordColor}
                        strokeWidth={rejectPhase !== "idle" ? 2.6 : 2}
                        strokeLinecap="round"
                        style={{
                          transition: "stroke 0.2s ease",
                          filter:
                            rejectPhase !== "idle"
                              ? "drop-shadow(0 0 8px rgba(248,113,113,0.65))"
                              : password.length >= 6
                              ? `drop-shadow(0 0 6px ${theme.accent}88)`
                              : "none",
                        }}
                      />
                    </svg>
                  </div>

                  {/* Helper / Error Line (fixed height so layout never jumps!) */}
                  <div className="min-h-[20px] pt-2">
                    {errorMsg ? (
                      <p className="text-xs text-red-400 font-medium">
                        {errorMsg}
                      </p>
                    ) : password.length > 0 && password.length < 6 ? (
                      <p className="text-[11px] opacity-65">
                        Şifre yazılıyor...
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Primary Gold CTA Button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-xl font-semibold text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-all hover:brightness-110 active:scale-[0.985] disabled:opacity-60 shadow-xl"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isDark ? "#241608" : "#F9F2E7",
                  }}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Kontrol Ediliyor...</span>
                    </>
                  ) : (
                    <>
                      <span>Panele Giriş Yap</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div
                className="pt-3 border-t text-center"
                style={{ borderColor: theme.border }}
              >
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 text-xs opacity-65 hover:opacity-100 transition-opacity"
                >
                  <ArrowLeft className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                  <span>Mağaza Vitrinine Dön</span>
                </Link>
              </div>
            </motion.div>
          ) : (
            /* ==================== SUCCESS: SMILE CURVE -> CIRCLE + CHECKMARK (exact video sequence!) ==================== */
            <motion.div
              key="success-sequence"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-4 space-y-6 text-center"
            >
              <div className="relative h-44 w-full flex items-center justify-center">
                <svg
                  viewBox="0 0 320 180"
                  className="w-full h-full overflow-visible"
                >
                  {/* Phase 1: Smile Curve */}
                  <motion.path
                    d="M 44 62 Q 160 168 276 62"
                    fill="none"
                    stroke={theme.accent}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    initial={{ pathLength: 0.5, opacity: 1 }}
                    animate={
                      stage === "success_smile"
                        ? { pathLength: 1, opacity: 1 }
                        : { pathLength: 0, opacity: 0 }
                    }
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      filter: `drop-shadow(0 0 10px ${theme.accent}88)`,
                    }}
                  />

                  {/* Phase 2: Glowing Circle */}
                  <motion.circle
                    cx="160"
                    cy="92"
                    r="50"
                    fill={`${theme.accent}18`}
                    stroke={theme.accent}
                    strokeWidth="3.2"
                    initial={{ pathLength: 0, opacity: 0, scale: 0.8 }}
                    animate={
                      stage === "success_circle" || stage === "exiting"
                        ? { pathLength: 1, opacity: 1, scale: 1 }
                        : { pathLength: 0, opacity: 0, scale: 0.8 }
                    }
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      transformOrigin: "160px 92px",
                      filter: `drop-shadow(0 0 14px ${theme.accent}66)`,
                    }}
                  />

                  {/* Phase 2: Crisp Checkmark inside Circle */}
                  <motion.path
                    d="M 138 93 L 154 109 L 184 77"
                    fill="none"
                    stroke={theme.text}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={
                      stage === "success_circle" || stage === "exiting"
                        ? { pathLength: 1, opacity: 1 }
                        : { pathLength: 0, opacity: 0 }
                    }
                    transition={{
                      duration: 0.36,
                      delay: 0.14,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                </svg>

                {/* Password Dots riding the Smile Curve then converging into the Circle */}
                <div className="pointer-events-none absolute inset-0">
                  {dots.map((dot) => (
                    <motion.span
                      key={`smile-dot-${dot.idx}`}
                      initial={{
                        left: `${(dot.inputX / 320) * 100}%`,
                        top: "40%",
                        opacity: 1,
                        scale: 1,
                      }}
                      animate={
                        stage === "success_smile"
                          ? {
                              left: `${(dot.smileX / 320) * 100}%`,
                              top: `${((dot.smileY - 12) / 180) * 100}%`,
                              opacity: 1,
                              scale: 1,
                            }
                          : {
                              left: "50%",
                              top: "51%",
                              opacity: 0,
                              scale: 0.2,
                            }
                      }
                      transition={{
                        duration: stage === "success_smile" ? 0.42 : 0.3,
                        delay: dot.idx * 0.012,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{
                        backgroundColor: theme.text,
                        boxShadow: `0 0 8px ${theme.accent}99`,
                      }}
                      className="absolute w-2.5 h-2.5 -ml-1 rounded-full"
                    />
                  ))}
                </div>
              </div>

              <div
                className="w-full h-12 rounded-xl font-semibold text-xs uppercase tracking-[0.18em] flex items-center justify-center shadow-lg"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isDark ? "#241608" : "#F9F2E7",
                }}
              >
                {stage === "success_smile"
                  ? "Doğrulanıyor..."
                  : "Giriş Başarılı"}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
