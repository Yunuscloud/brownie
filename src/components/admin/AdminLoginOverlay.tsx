"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  EyeOff,
  ArrowRight,
  Lock,
  User,
  Check,
  Loader2,
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

interface AdminLoginOverlayProps {
  onAuthenticate: (identifier: string, password: string) => Promise<boolean>;
  onSuccessComplete: () => void;
}

type LoginPhase = "idle" | "success" | "exiting";

export function AdminLoginOverlay({
  onAuthenticate,
  onSuccessComplete,
}: AdminLoginOverlayProps) {
  const { getBrandTheme, settings } = useStore();
  const theme = getBrandTheme("brownie");

  const [identifier, setIdentifier] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState(0);
  const [phase, setPhase] = useState<LoginPhase>("idle");

  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const onSuccessCompleteRef = useRef(onSuccessComplete);

  useEffect(() => {
    onSuccessCompleteRef.current = onSuccessComplete;
  }, [onSuccessComplete]);

  useEffect(() => {
    passwordInputRef.current?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || phase !== "idle") return;

    if (!identifier.trim() || !password) {
      setErrorMsg("Lütfen kullanıcı adı ve şifrenizi girin.");
      setShakeCount((c) => c + 1);
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    try {
      const ok = await onAuthenticate(identifier.trim(), password);
      if (ok) {
        setPhase("success");
        setTimeout(() => {
          setPhase("exiting");
        }, 680);
        setTimeout(() => {
          onSuccessCompleteRef.current();
        }, 980);
      } else {
        setErrorMsg("Kullanıcı adı veya şifre hatalı. Lütfen tekrar deneyin.");
        setShakeCount((c) => c + 1);
        setPassword("");
        passwordInputRef.current?.focus();
      }
    } catch {
      setErrorMsg("Giriş sırasında bir hata oluştu. Lütfen tekrar deneyin.");
      setShakeCount((c) => c + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: phase === "exiting" ? 0 : 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      style={{
        backgroundColor: theme.bg,
        color: theme.text,
      }}
    >
      {/* Subtle Architectural Luxury Ambient Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute -top-40 -left-32 w-[480px] h-[480px] rounded-full blur-[140px] opacity-25"
          style={{ backgroundColor: theme.accent }}
        />
        <div
          className="absolute -bottom-44 -right-32 w-[520px] h-[520px] rounded-full blur-[150px] opacity-20"
          style={{ backgroundColor: theme.accent }}
        />
        <div
          className="absolute inset-4 sm:inset-8 pointer-events-none rounded-3xl"
          style={{ border: `1px solid ${theme.border}` }}
        />
      </div>

      {/* Main Luxury Login Card */}
      <motion.div
        key={`card-${shakeCount}`}
        initial={shakeCount > 0 ? { x: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
        animate={
          shakeCount > 0
            ? { x: [0, -8, 8, -5, 5, -2, 0] }
            : { opacity: 1, y: 0, scale: 1 }
        }
        transition={
          shakeCount > 0
            ? { duration: 0.36, ease: "easeInOut" }
            : { duration: 0.42, ease: [0.22, 1, 0.36, 1] }
        }
        className="relative z-10 w-full max-w-[420px] rounded-[28px] p-6 sm:p-9 shadow-[0_32px_90px_rgba(0,0,0,0.55)] backdrop-blur-xl"
        style={{
          backgroundColor: `${theme.surface}F2`,
          border: `1px solid ${theme.border}`,
        }}
      >
        <AnimatePresence mode="wait">
          {phase === "success" || phase === "exiting" ? (
            <motion.div
              key="success-state"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="py-10 flex flex-col items-center text-center space-y-5"
            >
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 360, damping: 24 }}
                className="w-20 h-20 rounded-full flex items-center justify-center shadow-2xl"
                style={{
                  backgroundColor: theme.bg,
                  border: `2px solid ${theme.accent}`,
                  color: theme.accent,
                }}
              >
                <Check className="w-9 h-9 stroke-[2.4]" />
              </motion.div>

              <div className="space-y-1.5">
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold tracking-wide">
                  Hoş Geldiniz
                </h2>
                <p className="text-xs opacity-75">
                  Yönetim paneli hazırlanıyor...
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="login-form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Brand Emblem & Heading */}
              <div className="flex flex-col items-center text-center space-y-3.5">
                <div
                  className="h-14 w-44 rounded-2xl overflow-hidden flex items-center justify-center shadow-inner"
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

                <div className="space-y-1">
                  <span
                    className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.24em]"
                    style={{ color: theme.accent }}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Yönetim Merkezi</span>
                  </span>
                  <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight">
                    Yönetici Girişi
                  </h1>
                  <p className="text-xs opacity-70">
                    {settings.storeName || theme.displayName} mağaza kontrol paneli
                  </p>
                </div>
              </div>

              {/* Error Banner */}
              {errorMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2.5"
                  style={{
                    backgroundColor: "rgba(220, 38, 38, 0.14)",
                    border: "1px solid rgba(248, 113, 113, 0.35)",
                    color: "#FCA5A5",
                  }}
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </motion.div>
              )}

              {/* Smooth Native Form (Zero Lag, 120fps typing) */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-identifier"
                    className="block text-[11px] font-semibold uppercase tracking-[0.14em] opacity-80"
                  >
                    Kullanıcı Adı veya E-posta
                  </label>
                  <div className="relative">
                    <User
                      className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-60 pointer-events-none"
                      style={{ color: theme.accent }}
                    />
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
                      className="w-full h-12 pl-10 pr-4 rounded-xl text-sm outline-none transition-all duration-200 focus:ring-2"
                      style={{
                        backgroundColor: theme.bg,
                        border: `1px solid ${theme.border}`,
                        color: theme.text,
                        // @ts-expect-error CSS custom ring color
                        "--tw-ring-color": `${theme.accent}66`,
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-password"
                    className="block text-[11px] font-semibold uppercase tracking-[0.14em] opacity-80"
                  >
                    Şifre
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-60 pointer-events-none"
                      style={{ color: theme.accent }}
                    />
                    <input
                      id="admin-password"
                      ref={passwordInputRef}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      placeholder="Şifrenizi girin"
                      className="w-full h-12 pl-10 pr-11 rounded-xl text-sm outline-none transition-all duration-200 focus:ring-2"
                      style={{
                        backgroundColor: theme.bg,
                        border: `1px solid ${theme.border}`,
                        color: theme.text,
                        // @ts-expect-error CSS custom ring color
                        "--tw-ring-color": `${theme.accent}66`,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg opacity-65 hover:opacity-100 transition-opacity"
                      style={{ color: theme.accent }}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 mt-2 rounded-xl font-semibold text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-all duration-200 hover:brightness-110 active:scale-[0.985] disabled:opacity-60 shadow-xl"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.isDark ? "#241608" : "#F9F2E7",
                  }}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Giriş Yapılıyor...</span>
                    </>
                  ) : (
                    <>
                      <span>Panele Giriş Yap</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Back to Storefront */}
              <div
                className="pt-4 border-t text-center"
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
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
