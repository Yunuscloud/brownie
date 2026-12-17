"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, ArrowRight, Sparkles } from "lucide-react";

interface AdminLoginOverlayProps {
  onAuthenticate: (identifier: string, password: string) => Promise<boolean>;
  onSuccessComplete: () => void;
}

type LoginStage = "welcome" | "form" | "success_smile" | "success_circle" | "exiting";
type RejectPhase = "idle" | "sag" | "launch";

// Ultra-lightweight synthesized sound effects (0 KB, pure Web Audio API)
function playSubtleSound(kind: "eject" | "success") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (kind === "eject") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(170, now + 0.28);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.31);
    } else {
      // Warm two-note chime
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.055, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.32);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.34);
      });
    }
  } catch {
    // Audio blocked by browser policy; silently ignore
  }
}

// Compute point on quadratic Bezier curve Q(t) = (1-t)^2 P0 + 2(1-t)t P1 + t^2 P2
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
  const [stage, setStage] = useState<LoginStage>("welcome");
  const [identifier, setIdentifier] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [rejectPhase, setRejectPhase] = useState<RejectPhase>("idle");
  const [ejectedCount, setEjectedCount] = useState(0);
  const [successDotCount, setSuccessDotCount] = useState(11);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || rejectPhase !== "idle") return;
    setErrorMsg(null);
    setSubmitting(true);

    const ok = await onAuthenticate(identifier, password);
    setSubmitting(false);

    if (ok) {
      const dotCount = Math.min(Math.max(password.length || 10, 8), 16);
      setSuccessDotCount(dotCount);
      setStage("success_smile");
      playSubtleSound("success");

      setTimeout(() => {
        setStage("success_circle");
      }, 650);

      setTimeout(() => {
        setStage("exiting");
      }, 1500);

      setTimeout(() => {
        onSuccessComplete();
      }, 1880);
      return;
    }

    // Wrong password -> Video-accurate red V-string sag & upward parabolic launch
    const dots = Math.min(Math.max(password.length || 8, 6), 14);
    setEjectedCount(dots);
    setRejectPhase("sag");

    setTimeout(() => {
      playSubtleSound("eject");
      setRejectPhase("launch");
      setPassword("");
      setErrorMsg("Hatalı kullanıcı adı veya şifre. Lütfen tekrar deneyin.");
    }, 360);

    setTimeout(() => {
      setRejectPhase("idle");
      setEjectedCount(0);
    }, 1220);
  };

  // Precompute V-string dot positions for wrong password sag
  const sagDots = useMemo(() => {
    if (ejectedCount === 0) return [];
    const list: {
      idx: number;
      sagX: number;
      sagY: number;
      flyX: number;
      flyY: number;
    }[] = [];
    for (let i = 0; i < ejectedCount; i++) {
      const t = (i + 1) / (ejectedCount + 1); // 0..1 across the input width (320px viewBox)
      const sagX = 28 + t * 264;
      // V-shape depth: deepest at center (t = 0.5)
      const distFromCenter = Math.abs(t - 0.5) * 2; // 0 at center, 1 at edges
      const sagY = 44 + (1 - distFromCenter) * 34; // sags down to y=78 in center
      // Parabolic fan launch upward & outward over the top of the card
      const spread = (t - 0.5) * 460;
      const peakHeight = -230 - (1 - distFromCenter) * 95;
      list.push({ idx: i, sagX, sagY, flyX: spread, flyY: peakHeight });
    }
    return list;
  }, [ejectedCount]);

  // Precompute emerald green smile arc dot positions for success
  const smileDots = useMemo(() => {
    const list: { idx: number; x: number; y: number }[] = [];
    for (let i = 0; i < successDotCount; i++) {
      const t = 0.1 + (i / Math.max(successDotCount - 1, 1)) * 0.8;
      const [x, y] = quadPoint(t, [34, 66], [160, 178], [286, 66]);
      list.push({ idx: i, x, y });
    }
    return list;
  }, [successDotCount]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: stage === "exiting" ? 0 : 1 }}
      transition={{ duration: 0.36, ease: "easeInOut" }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-hidden bg-[#060E1A]"
    >
      {/* Ambient Blurred Dashboard Backdrop (matches video aesthetic) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full bg-[#1C4E80]/30 blur-[120px]" />
        <div className="absolute -bottom-32 -right-24 w-[540px] h-[540px] rounded-full bg-[#C5A059]/18 blur-[130px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(29,78,137,0.22),rgba(6,14,26,0.94))]" />
        {/* Subtle blurred dashboard skeleton silhouettes in background */}
        <div className="max-w-5xl mx-auto mt-16 px-8 opacity-25 blur-xl scale-105 select-none">
          <div className="h-10 w-64 rounded-xl bg-sky-400/30 mb-6" />
          <div className="h-56 w-full rounded-3xl bg-gradient-to-br from-sky-500/30 to-indigo-600/20 mb-6" />
          <div className="grid grid-cols-3 gap-5">
            <div className="h-36 rounded-2xl bg-sky-400/20" />
            <div className="h-36 rounded-2xl bg-amber-400/20" />
            <div className="h-36 rounded-2xl bg-indigo-400/20" />
          </div>
        </div>
      </div>

      {/* Main Frosted Glass Card */}
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{
          opacity: stage === "exiting" ? 0 : 1,
          scale: stage === "exiting" ? 0.96 : 1,
          y: 0,
        }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[390px] rounded-[28px] p-7 sm:p-8 border border-white/[0.14] shadow-[0_30px_90px_rgba(0,0,0,0.65)] backdrop-blur-2xl overflow-visible"
        style={{
          background:
            "linear-gradient(165deg, rgba(16, 40, 72, 0.84) 0%, rgba(10, 24, 44, 0.92) 55%, rgba(8, 18, 34, 0.96) 100%)",
        }}
      >
        <AnimatePresence mode="wait">
          {/* ==================== STAGE 1: WELCOME GATE ==================== */}
          {stage === "welcome" && (
            <motion.div
              key="welcome"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.28 }}
              className="space-y-6 text-center"
            >
              <div className="flex flex-col items-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#D7E834] to-[#B7D61E] text-[#091626] flex items-center justify-center shadow-[0_12px_32px_rgba(215,232,52,0.28)]">
                  <Sparkles className="w-7 h-7 stroke-[2.2]" />
                </div>
                <div className="space-y-1">
                  <h1 className="text-xl font-bold text-white tracking-tight">
                    BROWNİE Yönetim
                  </h1>
                  <p className="text-xs text-sky-200/70">
                    Mağaza, ürün, sipariş ve tema kontrol merkezi.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStage("form")}
                className="w-full py-3.5 px-5 rounded-xl font-semibold text-sm text-[#081424] bg-gradient-to-r from-[#D9EA33] to-[#C8DF24] hover:brightness-105 active:scale-[0.985] transition-all shadow-[0_10px_28px_rgba(217,234,51,0.25)] flex items-center justify-center gap-2"
              >
                <span>Panele Giriş Yap</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-1">
                <Link
                  href="/"
                  className="text-xs text-sky-200/55 hover:text-white transition-colors"
                >
                  ← Mağaza Vitrinine Dön
                </Link>
              </div>
            </motion.div>
          )}

          {/* ==================== STAGE 2: LOGIN FORM ==================== */}
          {stage === "form" && (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.3 }}
              className="space-y-5"
            >
              {/* Brand Header (matches video top-left icon + title/subtitle) */}
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#D7E834] to-[#B7D61E] text-[#091626] flex items-center justify-center font-extrabold text-lg shrink-0 shadow-[0_8px_22px_rgba(215,232,52,0.25)]">
                  B
                </div>
                <div className="min-w-0">
                  <h1 className="text-base font-bold text-white leading-tight">
                    BROWNİE Panel
                  </h1>
                  <p className="text-xs text-sky-200/65 mt-0.5">
                    Yönetici hesabınızla güvenli giriş yapın.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Username / Email */}
                <div>
                  <label className="block text-xs font-medium text-sky-100/75 mb-1.5">
                    Kullanıcı Adı veya E-posta
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="admin"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#071527]/80 border border-white/15 text-white text-sm outline-none focus:border-sky-400/60 transition-colors"
                  />
                </div>

                {/* Password with Video-Accurate Elastic Bottom Cord */}
                <div className="relative overflow-visible">
                  <label className="block text-xs font-medium text-sky-100/75 mb-1.5">
                    Şifre
                  </label>

                  <div className="relative h-11 overflow-visible">
                    {/* Actual Input (hidden text while sagging/launching so dots take over cleanly) */}
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      placeholder="••••••••"
                      className={`w-full h-11 pl-3.5 pr-10 rounded-xl bg-[#071527]/80 text-sm outline-none transition-all ${
                        rejectPhase !== "idle"
                          ? "border border-white/10 border-b-transparent text-transparent caret-transparent"
                          : "border border-white/15 focus:border-sky-400/60 text-white"
                      }`}
                    />

                    {/* Eye Toggle */}
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-sky-200/50 hover:text-white transition-colors z-20"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>

                    {/* Red Elastic Bottom Cord SVG (sags down into V-shape then snaps up!) */}
                    {rejectPhase !== "idle" && (
                      <svg
                        viewBox="0 0 320 96"
                        className="pointer-events-none absolute top-0 left-0 w-full h-24 overflow-visible z-20"
                        preserveAspectRatio="none"
                      >
                        <motion.path
                          initial={{ d: "M 10,44 L 160,44 L 310,44" }}
                          animate={
                            rejectPhase === "sag"
                              ? { d: "M 10,44 L 160,82 L 310,44" }
                              : { d: "M 10,44 L 160,42 L 310,44" }
                          }
                          transition={
                            rejectPhase === "sag"
                              ? { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
                              : { type: "spring", stiffness: 650, damping: 14 }
                          }
                          fill="none"
                          stroke="#F87171"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}

                    {/* White Password Dots resting on V-cord, then launched UPWARD out of card */}
                    {rejectPhase !== "idle" && (
                      <div className="pointer-events-none absolute top-0 left-0 w-full h-24 overflow-visible z-30">
                        {sagDots.map((dot) => (
                          <motion.span
                            key={dot.idx}
                            initial={{
                              left: `${(dot.sagX / 320) * 100}%`,
                              top: 20,
                              opacity: 1,
                              scale: 1,
                            }}
                            animate={
                              rejectPhase === "sag"
                                ? {
                                    left: `${(dot.sagX / 320) * 100}%`,
                                    top: dot.sagY - 9,
                                    opacity: 1,
                                    scale: 1,
                                  }
                                : {
                                    x: dot.flyX,
                                    y: [0, dot.flyY, dot.flyY + 180],
                                    opacity: [1, 1, 0],
                                    scale: [1, 1.35, 0.8],
                                  }
                            }
                            transition={
                              rejectPhase === "sag"
                                ? { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
                                : {
                                    duration: 0.78,
                                    delay: dot.idx * 0.015,
                                    ease: [0.16, 1, 0.3, 1],
                                  }
                            }
                            className="absolute w-2.5 h-2.5 -ml-1.5 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)]"
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Subtle Premium Error Message */}
                  <div className="min-h-[20px] mt-2">
                    <AnimatePresence>
                      {errorMsg && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="text-xs text-[#F87171] font-medium"
                        >
                          {errorMsg}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Submit Button (vibrant accent like video) */}
                <button
                  type="submit"
                  disabled={submitting || rejectPhase !== "idle"}
                  className="w-full py-3 rounded-xl font-semibold text-sm text-[#081424] bg-gradient-to-r from-[#D9EA33] to-[#C8DF24] hover:brightness-105 active:scale-[0.985] disabled:opacity-70 transition-all shadow-[0_10px_28px_rgba(217,234,51,0.22)]"
                >
                  {submitting ? "Doğrulanıyor..." : "Giriş Yap"}
                </button>
              </form>

              <div className="pt-1 flex items-center justify-between text-[11px] text-sky-200/50">
                <button
                  type="button"
                  onClick={() => setStage("welcome")}
                  className="hover:text-white transition-colors"
                >
                  ← Geri
                </button>
                <span>
                  Varsayılan: <code className="text-sky-200/80">admin</code> /{" "}
                  <code className="text-sky-200/80">brownie2026</code>
                </span>
              </div>
            </motion.div>
          )}

          {/* ==================== STAGE 3 & 4: GREEN SMILE ARC -> CIRCLE CHECK ==================== */}
          {(stage === "success_smile" ||
            stage === "success_circle" ||
            stage === "exiting") && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="space-y-6 py-2"
            >
              <div className="relative h-52 flex items-center justify-center">
                <svg
                  viewBox="0 0 320 200"
                  className="w-full h-full overflow-visible"
                >
                  {/* Green Smile Arc (Stage 3) */}
                  <AnimatePresence>
                    {stage === "success_smile" && (
                      <motion.path
                        key="smile-arc"
                        d="M 34,66 Q 160,178 286,66"
                        fill="none"
                        stroke="#22C55E"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        initial={{ pathLength: 0, opacity: 0.4 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        exit={{ opacity: 0, scale: 0.6 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      />
                    )}
                  </AnimatePresence>

                  {/* White dots riding the green smile curve, then converging to center */}
                  {smileDots.map((dot) => (
                    <motion.circle
                      key={dot.idx}
                      r={stage === "success_smile" ? 4.5 : 0}
                      fill="#FFFFFF"
                      initial={{ cx: dot.x, cy: 30, opacity: 0 }}
                      animate={
                        stage === "success_smile"
                          ? { cx: dot.x, cy: dot.y - 7, opacity: 1 }
                          : { cx: 160, cy: 100, opacity: 0 }
                      }
                      transition={{
                        duration: 0.42,
                        delay:
                          stage === "success_smile" ? dot.idx * 0.018 : 0,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  ))}

                  {/* Glowing Green Circle + Checkmark (Stage 4) */}
                  {(stage === "success_circle" || stage === "exiting") && (
                    <g>
                      <motion.circle
                        cx="160"
                        cy="100"
                        r="48"
                        fill="rgba(34, 197, 94, 0.16)"
                        stroke="#22C55E"
                        strokeWidth="3.5"
                        initial={{ scale: 0.45, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{
                          type: "spring",
                          stiffness: 340,
                          damping: 20,
                        }}
                        style={{ transformOrigin: "160px 100px" }}
                      />
                      <motion.path
                        d="M 139,101 L 154,115 L 182,85"
                        fill="none"
                        stroke="#4ADE80"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{
                          duration: 0.36,
                          delay: 0.12,
                          ease: "easeOut",
                        }}
                      />
                    </g>
                  )}
                </svg>
              </div>

              <div className="w-full py-3 rounded-xl font-semibold text-sm text-[#081424] bg-gradient-to-r from-[#D9EA33] to-[#C8DF24] text-center shadow-[0_10px_28px_rgba(217,234,51,0.22)]">
                {stage === "success_smile" ? "Doğrulandı..." : "Giriş Yapıldı"}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
