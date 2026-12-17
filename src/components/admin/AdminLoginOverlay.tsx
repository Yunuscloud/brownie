"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, ArrowRight, Sparkles } from "lucide-react";

interface AdminLoginOverlayProps {
  onAuthenticate: (identifier: string, password: string) => Promise<boolean>;
  onSuccessComplete: () => void;
}

type LoginStage =
  | "welcome"
  | "form"
  | "success_smile"
  | "success_check"
  | "exiting";
type RejectPhase = "idle" | "drop" | "launch";

// Lightweight Web Audio API sound effects (0 KB external assets)
function playTone(kind: "key" | "eject" | "success") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (kind === "key") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.045);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    } else if (kind === "eject") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.13);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.28);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.31);
    } else {
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.055, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.32);
      });
    }
  } catch {
    // ignore audio policy blocks
  }
}

// Quadratic Bezier helper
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

// Point along a checkmark path: P0(124,102) -> P1(150,128) -> P2(198,74)
function checkmarkPoint(t: number): [number, number] {
  if (t <= 0.36) {
    const u = t / 0.36;
    return [124 + (150 - 124) * u, 102 + (128 - 102) * u];
  }
  const u = (t - 0.36) / 0.64;
  return [150 + (198 - 150) * u, 128 + (74 - 128) * u];
}

export function AdminLoginOverlay({
  onAuthenticate,
  onSuccessComplete,
}: AdminLoginOverlayProps) {
  const [stage, setStage] = useState<LoginStage>("welcome");
  const [identifier, setIdentifier] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Live typing bounce on the elastic bottom cord
  const [typingBounce, setTypingBounce] = useState(0);
  const bounceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Wrong password drop -> launch state (uses the EXACT typed characters!)
  const [rejectPhase, setRejectPhase] = useState<RejectPhase>("idle");
  const [lockedChars, setLockedChars] = useState<string[]>([]);

  // Always keep latest callback in ref so setTimeout NEVER calls a stale closure
  const onSuccessCompleteRef = useRef(onSuccessComplete);
  useEffect(() => {
    onSuccessCompleteRef.current = onSuccessComplete;
  }, [onSuccessComplete]);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const handlePasswordChange = (nextVal: string) => {
    if (rejectPhase !== "idle") return;
    setPassword(nextVal);
    if (errorMsg) setErrorMsg(null);

    // Trigger elastic bottom string bounce on EVERY keystroke!
    playTone("key");
    setTypingBounce(1);
    if (bounceTimeoutRef.current) clearTimeout(bounceTimeoutRef.current);
    bounceTimeoutRef.current = setTimeout(() => {
      setTypingBounce(0);
    }, 150);
  };

  // Active chars being displayed as dots inside the input
  const activeChars = useMemo(() => {
    if (rejectPhase !== "idle" || stage === "success_smile" || stage === "success_check" || stage === "exiting") {
      return lockedChars;
    }
    return password.split("");
  }, [password, rejectPhase, stage, lockedChars]);

  // Dynamic elastic bottom cord sag during typing:
  // Every character adds slight weight + each keystroke gives a tactile downward bounce!
  const baseTypingSag = Math.min(password.length * 0.9, 10);
  const liveCordY =
    rejectPhase === "drop"
      ? 86
      : rejectPhase === "launch"
      ? 36
      : 44 + baseTypingSag + (typingBounce ? 7 : 0);

  const cordColor =
    rejectPhase !== "idle"
      ? "#F87171"
      : password.length === 0
      ? "rgba(255,255,255,0.18)"
      : password.length < 6
      ? "#F59E0B"
      : "#22C55E";

  // Precompute exact horizontal dot positions inside the 320px virtual box
  const dotMetrics = useMemo(() => {
    const count = activeChars.length;
    const maxVisible = Math.min(count, 22);
    const spacing = maxVisible > 14 ? 11 : 13;
    const startX = 16;

    return activeChars.slice(0, maxVisible).map((ch, idx) => {
      const inputX = startX + idx * spacing;
      const t = maxVisible <= 1 ? 0.5 : (idx + 1) / (maxVisible + 1);

      // Position along the V-shaped red cord during rejectPhase === "drop"
      const vX = 22 + t * 276;
      const distFromCenter = Math.abs(t - 0.5) * 2;
      const vY = 44 + (1 - distFromCenter) * 38; // sags down to y=82 at center

      // Parabolic upward launch trajectory off the top/sides of card
      const flyX = (t - 0.5) * 440;
      const flyY = -240 - (1 - distFromCenter) * 90;

      // Green smile curve position (success_smile)
      const smileT = 0.08 + (maxVisible <= 1 ? 0.42 : (idx / (maxVisible - 1)) * 0.84);
      const [smileX, smileY] = quadPoint(smileT, [34, 68], [160, 178], [286, 68]);

      // Exact checkmark position (success_check) — THE DOTS THEMSELVES FORM THE CHECKMARK!
      const checkT = maxVisible <= 1 ? 0.5 : idx / (maxVisible - 1);
      const [checkX, checkY] = checkmarkPoint(checkT);

      return {
        idx,
        ch,
        inputX,
        vX,
        vY,
        flyX,
        flyY,
        smileX,
        smileY,
        checkX,
        checkY,
      };
    });
  }, [activeChars]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || rejectPhase !== "idle" || stage !== "form") return;
    setErrorMsg(null);
    setSubmitting(true);

    const snapshotChars = password.length > 0 ? password.split("") : ["•", "•", "•", "•", "•", "•"];
    const ok = await onAuthenticate(identifier, password);
    setSubmitting(false);

    if (ok) {
      setLockedChars(snapshotChars);
      setStage("success_smile");
      playTone("success");

      // Phase 2: Dots themselves move to form the checkmark inside the green circle
      setTimeout(() => {
        setStage("success_check");
      }, 680);

      // Phase 3: Smooth fade out
      setTimeout(() => {
        setStage("exiting");
      }, 1550);

      // Phase 4: Guaranteed entry into the dashboard!
      setTimeout(() => {
        onSuccessCompleteRef.current();
      }, 1880);
      return;
    }

    // Wrong password:
    // 1) Freeze the EXACT typed dots and drop them ONE BY ONE onto the red sagging V-cord
    setLockedChars(snapshotChars);
    setRejectPhase("drop");

    const dropDuration = Math.min(340 + snapshotChars.length * 36, 760);

    // 2) Snap the red cord upward and fling those exact dots out of the card!
    setTimeout(() => {
      playTone("eject");
      setRejectPhase("launch");
      setPassword("");
      setErrorMsg("Hatalı kullanıcı adı veya şifre. Lütfen tekrar deneyin.");
    }, dropDuration);

    // 3) Reset cleanly ready for next attempt
    setTimeout(() => {
      setRejectPhase("idle");
      setLockedChars([]);
      inputRef.current?.focus();
    }, dropDuration + 820);
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: stage === "exiting" ? 0 : 1 }}
      transition={{ duration: 0.34, ease: "easeInOut" }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-hidden bg-[#060E1A]"
    >
      {/* Ambient Blurred Dashboard Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full bg-[#1C4E80]/30 blur-[120px]" />
        <div className="absolute -bottom-32 -right-24 w-[540px] h-[540px] rounded-full bg-[#C5A059]/18 blur-[130px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(29,78,137,0.22),rgba(6,14,26,0.94))]" />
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
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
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
                onClick={() => {
                  setStage("form");
                  setTimeout(() => inputRef.current?.focus(), 220);
                }}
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

          {/* ==================== STAGE 2: LIVE ELASTIC LOGIN FORM ==================== */}
          {stage === "form" && (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.28 }}
              className="space-y-5"
            >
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

                {/* Live Elastic Password Box */}
                <div className="relative overflow-visible">
                  <label className="block text-xs font-medium text-sky-100/75 mb-1.5">
                    Şifre
                  </label>

                  <div className="relative h-11 overflow-visible">
                    {/* Native input captures keyboard cleanly; text is transparent when masked so our REAL animated dots are 1:1 */}
                    <input
                      ref={inputRef}
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onFocus={() => setIsFocused(true)}
                      onBlur={() => setIsFocused(false)}
                      onChange={(e) => handlePasswordChange(e.target.value)}
                      placeholder={password.length === 0 ? "Şifrenizi yazın" : ""}
                      className={`w-full h-11 pl-3.5 pr-10 rounded-t-xl rounded-b-lg bg-[#071527]/85 border-x border-t border-white/15 border-b-0 text-sm outline-none transition-colors ${
                        showPassword && rejectPhase === "idle"
                          ? "text-white"
                          : "text-transparent caret-transparent placeholder:text-sky-200/35"
                      }`}
                    />

                    {/* Custom Real Password Dots inside the input (each keystroke spawns its exact dot, then THAT SAME DOT drops & launches!) */}
                    {(!showPassword || rejectPhase !== "idle") && (
                      <div
                        onClick={() => inputRef.current?.focus()}
                        className="pointer-events-none absolute top-0 left-0 w-full h-24 overflow-visible z-30"
                      >
                        {dotMetrics.map((dot) => {
                          const isDropping = rejectPhase === "drop";
                          const isLaunching = rejectPhase === "launch";
                          return (
                            <motion.span
                              key={`pwd-dot-${dot.idx}`}
                              initial={{
                                left: `${(dot.inputX / 320) * 100}%`,
                                top: 10,
                                opacity: 0,
                                scale: 0.4,
                              }}
                              animate={
                                isDropping
                                  ? {
                                      left: `${(dot.vX / 320) * 100}%`,
                                      top: dot.vY - 9,
                                      opacity: 1,
                                      scale: 1,
                                    }
                                  : isLaunching
                                  ? {
                                      left: `${(dot.vX / 320) * 100}%`,
                                      top: dot.vY - 9,
                                      x: dot.flyX,
                                      y: [0, dot.flyY, dot.flyY + 180],
                                      opacity: [1, 1, 0],
                                      scale: [1, 1.3, 0.75],
                                    }
                                  : {
                                      left: `${(dot.inputX / 320) * 100}%`,
                                      top: 18 + (typingBounce ? 2 : 0),
                                      x: 0,
                                      y: 0,
                                      opacity: 1,
                                      scale: 1,
                                    }
                              }
                              transition={
                                isDropping
                                  ? {
                                      duration: 0.32,
                                      delay: dot.idx * 0.035,
                                      ease: [0.34, 1.25, 0.64, 1],
                                    }
                                  : isLaunching
                                  ? {
                                      duration: 0.76,
                                      delay: dot.idx * 0.015,
                                      ease: [0.16, 1, 0.3, 1],
                                    }
                                  : {
                                      type: "spring",
                                      stiffness: 520,
                                      damping: 24,
                                    }
                              }
                              className="absolute w-2.5 h-2.5 -ml-1 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.75)]"
                            />
                          );
                        })}

                        {/* Blinking Caret right after last dot when typing */}
                        {isFocused && rejectPhase === "idle" && !showPassword && (
                          <motion.span
                            animate={{ opacity: [1, 0, 1] }}
                            transition={{
                              repeat: Infinity,
                              duration: 0.9,
                              ease: "easeInOut",
                            }}
                            style={{
                              left: `${((16 + dotMetrics.length * (dotMetrics.length > 14 ? 11 : 13)) / 320) * 100}%`,
                            }}
                            className="absolute top-[13px] w-[1.5px] h-4 bg-sky-300"
                          />
                        )}
                      </div>
                    )}

                    {/* Eye Toggle */}
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-sky-200/50 hover:text-white transition-colors z-40"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>

                    {/* ALWAYS-LIVE Elastic Bottom Cord SVG (reacts to EVERY keystroke + sags on wrong password!) */}
                    <svg
                      viewBox="0 0 320 96"
                      className="pointer-events-none absolute top-0 left-0 w-full h-24 overflow-visible z-20"
                      preserveAspectRatio="none"
                    >
                      <motion.path
                        animate={{
                          d:
                            rejectPhase === "drop"
                              ? "M 8,44 L 160,86 L 312,44"
                              : `M 8,44 Q 160,${liveCordY} 312,44`,
                          stroke: cordColor,
                        }}
                        transition={
                          rejectPhase === "drop"
                            ? { duration: 0.42, ease: [0.22, 1, 0.36, 1] }
                            : { type: "spring", stiffness: 520, damping: 14 }
                        }
                        fill="none"
                        strokeWidth={rejectPhase !== "idle" || typingBounce ? 2.6 : 2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>

                  {/* Subtle Error Message */}
                  <div className="min-h-[22px] mt-3">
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

                {/* Submit Button */}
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

          {/* ==================== STAGE 3 & 4: DOTS -> GREEN SMILE -> DOTS FORM CHECKMARK -> PANEL ==================== */}
          {(stage === "success_smile" ||
            stage === "success_check" ||
            stage === "exiting") && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.28 }}
              className="space-y-6 py-2"
            >
              <div className="relative h-52 flex items-center justify-center">
                <svg
                  viewBox="0 0 320 200"
                  className="w-full h-full overflow-visible"
                >
                  {/* Green Smile Arc in Stage 3 */}
                  <AnimatePresence>
                    {stage === "success_smile" && (
                      <motion.path
                        key="smile-arc"
                        d="M 34,68 Q 160,178 286,68"
                        fill="none"
                        stroke="#22C55E"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        initial={{ pathLength: 0, opacity: 0.4 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        exit={{ opacity: 0, scale: 0.65 }}
                        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                      />
                    )}
                  </AnimatePresence>

                  {/* Glowing Green Circle in Stage 4 */}
                  {(stage === "success_check" || stage === "exiting") && (
                    <motion.circle
                      cx="160"
                      cy="100"
                      r="52"
                      fill="rgba(34, 197, 94, 0.14)"
                      stroke="#22C55E"
                      strokeWidth="3.5"
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 320,
                        damping: 20,
                      }}
                      style={{ transformOrigin: "160px 100px" }}
                    />
                  )}

                  {/* THE EXACT PASSWORD DOTS THEMSELVES glide to the green smile, then physically assemble into the CHECKMARK (✓)! */}
                  {dotMetrics.map((dot) => (
                    <motion.circle
                      key={`success-dot-${dot.idx}`}
                      r={stage === "success_smile" ? 4.5 : 3.8}
                      fill={stage === "success_smile" ? "#FFFFFF" : "#4ADE80"}
                      initial={{ cx: dot.inputX, cy: 36, opacity: 0.9 }}
                      animate={
                        stage === "success_smile"
                          ? { cx: dot.smileX, cy: dot.smileY - 7, opacity: 1 }
                          : { cx: dot.checkX, cy: dot.checkY, opacity: 1 }
                      }
                      transition={{
                        duration: stage === "success_smile" ? 0.42 : 0.46,
                        delay: dot.idx * 0.018,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  ))}

                  {/* Connecting smooth green stroke right through the assembled dots */}
                  {(stage === "success_check" || stage === "exiting") && (
                    <motion.path
                      d="M 124,102 L 150,128 L 198,74"
                      fill="none"
                      stroke="#4ADE80"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{
                        duration: 0.34,
                        delay: 0.24,
                        ease: "easeOut",
                      }}
                    />
                  )}
                </svg>
              </div>

              <div className="w-full py-3 rounded-xl font-semibold text-sm text-[#081424] bg-gradient-to-r from-[#D9EA33] to-[#C8DF24] text-center shadow-[0_10px_28px_rgba(217,234,51,0.22)]">
                {stage === "success_smile" ? "Doğrulanıyor..." : "Giriş Yapıldı"}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
