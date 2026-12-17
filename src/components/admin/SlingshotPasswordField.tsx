"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";

interface SlingshotPasswordFieldProps {
  value: string;
  onChange: (val: string) => void;
  rejectTrigger: number; // Increment to fire the slingshot rejection animation
  onAfterEject?: () => void;
  placeholder?: string;
}

export function SlingshotPasswordField({
  value,
  onChange,
  rejectTrigger,
  onAfterEject,
  placeholder = "••••••••",
}: SlingshotPasswordFieldProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [phase, setPhase] = useState<"idle" | "pulling" | "snapping">("idle");
  const [flyingChars, setFlyingChars] = useState<
    { id: number; char: string; idx: number }[]
  >([]);

  useEffect(() => {
    if (rejectTrigger === 0) return;

    const snapshot = value || "••••••";
    // Step 1: Pull back like a slingshot
    setPhase("pulling");

    const snapTimer = setTimeout(() => {
      // Step 2: Snap forward & launch the characters off the page
      setPhase("snapping");
      const chars = snapshot.split("").map((ch, idx) => ({
        id: Date.now() + idx,
        char: showPassword ? ch : "•",
        idx,
      }));
      setFlyingChars(chars);
      onChange("");
      if (onAfterEject) onAfterEject();
    }, 340);

    const resetTimer = setTimeout(() => {
      setPhase("idle");
    }, 620);

    const clearFlyingTimer = setTimeout(() => {
      setFlyingChars([]);
    }, 1150);

    return () => {
      clearTimeout(snapTimer);
      clearTimeout(resetTimer);
      clearTimeout(clearFlyingTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rejectTrigger]);

  // Elastic band path coordinates: pulls left when phase === "pulling"
  const pullX = phase === "pulling" ? -34 : phase === "snapping" ? 12 : 0;

  return (
    <div className="relative py-1 overflow-visible">
      {/* Slingshot SVG Elastic Band (GPU-lightweight inline SVG) */}
      <svg
        className="pointer-events-none absolute -inset-x-3 inset-y-0 w-[calc(100%+24px)] h-full overflow-visible z-0"
        viewBox="0 0 400 52"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {/* Left anchor pin */}
        <circle cx="8" cy="26" r="3.5" fill="#635BFF" opacity={phase === "idle" ? 0.35 : 1} />
        {/* Right anchor pin */}
        <circle cx="392" cy="26" r="3.5" fill="#635BFF" opacity={phase === "idle" ? 0.35 : 1} />

        {/* Stretched elastic cords during pull/snap */}
        {phase !== "idle" && (
          <>
            <motion.line
              x1="8"
              y1="26"
              x2={phase === "pulling" ? -14 : 26}
              y2="26"
              stroke={phase === "pulling" ? "#EF4444" : "#635BFF"}
              strokeWidth="2.5"
              strokeLinecap="round"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.9 }}
            />
            <motion.line
              x1="392"
              y1="26"
              x2={phase === "pulling" ? 365 : 406}
              y2="26"
              stroke={phase === "pulling" ? "#EF4444" : "#635BFF"}
              strokeWidth="2.5"
              strokeLinecap="round"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.9 }}
            />
          </>
        )}
      </svg>

      {/* Slingshot Input Container */}
      <motion.div
        animate={{
          x: pullX,
          rotate: phase === "pulling" ? -1.8 : phase === "snapping" ? 1.2 : 0,
          scaleX: phase === "pulling" ? 0.97 : phase === "snapping" ? 1.03 : 1,
        }}
        transition={
          phase === "pulling"
            ? { duration: 0.32, ease: [0.22, 1, 0.36, 1] }
            : { type: "spring", stiffness: 520, damping: 18 }
        }
        className="relative z-10"
      >
        <input
          type={showPassword ? "text" : "password"}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#0C0C0E] border text-white text-sm outline-none transition-colors ${
            phase === "pulling"
              ? "border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.35)]"
              : "border-white/10 focus:border-indigo-500"
          }`}
        />

        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-200 transition-colors"
        >
          {showPassword ? (
            <EyeOff className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
        </button>

        {/* Flying Ejected Characters */}
        <AnimatePresence>
          {flyingChars.length > 0 && (
            <div className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center gap-0.5 z-20 overflow-visible">
              {flyingChars.map((item) => (
                <motion.span
                  key={item.id}
                  initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
                  animate={{
                    x: 260 + item.idx * 24,
                    y: [-10 - (item.idx % 3) * 14, 70 + (item.idx % 4) * 16],
                    opacity: [1, 1, 0],
                    rotate: (item.idx % 2 === 0 ? 1 : -1) * (140 + item.idx * 25),
                    scale: 0.7,
                  }}
                  transition={{
                    duration: 0.72,
                    delay: item.idx * 0.018,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="inline-block text-red-400 font-bold text-base select-none"
                >
                  {item.char}
                </motion.span>
              ))}
            </div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
