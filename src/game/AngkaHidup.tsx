// Angka yang "berhitung" ke nilai barunya, dengan denyut kecil saat naik/turun.
// Menghormati pengaturan animasi & prefers-reduced-motion (langsung berganti).
import { useEffect, useRef, useState } from "react";

function geraknyaDikurangi() {
  if (typeof window === "undefined") return true;
  return (
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.classList.contains("tanpa-animasi")
  );
}

export function AngkaHidup({
  nilai,
  format = (v) => String(Math.round(v)),
  durasi = 650,
  className = "",
  naikBaik = true,
}: {
  nilai: number;
  format?: (v: number) => string;
  durasi?: number;
  className?: string;
  naikBaik?: boolean; // untuk stres: naik = buruk (merah)
}) {
  const [arah, setArah] = useState<"naik" | "turun" | null>(null);
  const dari = useRef(nilai);
  const spanRef = useRef<HTMLSpanElement>(null);
  const formatRef = useRef(format);
  useEffect(() => {
    formatRef.current = format;
  });

  useEffect(() => {
    const awal = dari.current;
    dari.current = nilai;
    const fmt = formatRef.current;
    if (fmt(awal) === fmt(nilai) || geraknyaDikurangi()) {
      if (spanRef.current) spanRef.current.textContent = fmt(nilai);
      setArah(null);
      return;
    }
    setArah(nilai > awal ? "naik" : "turun");
    const mulai = performance.now();
    let id = 0;
    const langkah = (t: number) => {
      const f = Math.min(1, (t - mulai) / durasi);
      const e = 1 - (1 - f) ** 3;
      if (spanRef.current) {
        spanRef.current.textContent = formatRef.current(awal + (nilai - awal) * e);
      }
      if (f < 1) id = requestAnimationFrame(langkah);
      else setArah(null);
    };
    id = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(id);
  }, [nilai, durasi]);

  return (
    <span
      ref={spanRef}
      className={`inline-block tabular-nums transition-transform duration-200 ${arah ? `scale-125 ${(arah === "naik") === naikBaik ? "text-tosca-tua" : "text-koral"}` : ""} ${className}`}
    >
      {format(nilai)}
    </span>
  );
}
