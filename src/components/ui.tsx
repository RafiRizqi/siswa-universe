// Komponen UI bersama: pengaturan global, tombol kembali, istilah bertooltip, angka melayang,
// konfeti, grafik garis, dan transisi minggu.
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { PENGATURAN_AWAL, type Pengaturan } from "../game/profil";

// Manajemen fokus & tombol Escape untuk modal/dialog/sheet.
export function useDialogA11y(
  ref: RefObject<HTMLElement | null>,
  onTutup?: () => void,
) {
  const tutupRef = useRef(onTutup);
  useEffect(() => {
    tutupRef.current = onTutup;
  });

  useEffect(() => {
    const pemicu = document.activeElement as HTMLElement | null;
    const el = ref.current;
    if (el && !el.contains(document.activeElement)) {
      el.focus({ preventScroll: true });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") tutupRef.current?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (pemicu && typeof pemicu.focus === "function" && pemicu.isConnected) {
        pemicu.focus({ preventScroll: true });
      }
    };
  }, [ref]);
}

export const PengaturanCtx = createContext<Pengaturan>(PENGATURAN_AWAL);
export const usePengaturan = () => useContext(PengaturanCtx);

// Tombol kembali: di header biasanya; di mode satu tangan pindah ke pojok kiri bawah.
export function Kembali({
  onClick,
  label = "Kembali",
}: {
  onClick: () => void;
  label?: string;
}) {
  const { satuTangan } = usePengaturan();
  if (satuTangan)
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className="fixed bottom-[max(6.5rem,calc(env(safe-area-inset-bottom)+6rem))] left-4 z-[35] grid size-14 place-items-center rounded-full border-[3px] border-navy bg-white font-display text-2xl font-extrabold shadow-[3px_3px_0_var(--color-navy)]"
      >
        ←
      </button>
    );
  return (
    <button
      type="button"
      className="tombol-sekunder min-h-10"
      onClick={onClick}
    >
      ← {label}
    </button>
  );
}

export function Kepala({
  judul,
  onKembali,
  kanan,
}: {
  judul: string;
  onKembali: () => void;
  kanan?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Kembali onClick={onKembali} />
        {kanan}
      </div>
      <h1 className="font-display text-3xl font-extrabold leading-tight">
        {judul}
      </h1>
    </header>
  );
}

// Kamus istilah untuk tooltip.
export const ISTILAH: Record<string, string> = {
  SNBP: "Seleksi Nasional Berdasarkan Prestasi: memakai nilai rapor, TKA, dan prestasi. Hanya untuk siswa eligible (sekitar 30% teratas rapor).",
  SNBT: "Seleksi Nasional Berdasarkan Tes: memakai skor UTBK. Semua siswa boleh ikut.",
  UTBK: "Ujian Tulis Berbasis Komputer, 7 subtes. Skornya dipakai di SNBT dan Mandiri.",
  TKA: "Tes Kemampuan Akademik: memvalidasi rapor untuk SNBP.",
  Eligible:
    "Masuk kuota siswa yang boleh mendaftar SNBP, ditentukan dari nilai rapor semester 5.",
  Mandiri:
    "Seleksi oleh kampus sendiri memakai skor UTBK. Biayanya lebih mahal.",
  Jenuh:
    "Mengulang aksi atau materi yang sama membuat efeknya makin kecil. Variasikan pilihanmu agar kejenuhan turun.",
  Sinergi:
    "Kombinasi aksi tertentu dalam satu minggu memberi bonus (minggu yang dijalankan sekaligus). Di sistem harian, gantinya adalah kombo: belajar materi sama 3× sehari.",
  Energi:
    "Setiap aksi memakai energi. Tidur malam memulihkan sebagian; energi habis berarti pingsan dan sisa hari hilang. Olahraga rutin membuat aksi lebih hemat energi.",
  Kondisi:
    "Kondisimu minggu ini, diundi dari stres, kesehatan, motivasi, dan relasi. Sesuaikan pilihanmu.",
  "Batas sementara":
    "Skor terendah yang lolos jika seleksi dilakukan sekarang, dihitung dari semua pendaftar angkatanmu.",
  Rapor:
    "Nilai rapor semester 5 = nilai harian (tugas) 40% + PTS 30% + PAS 30%. Ujian sekolah butuh pemahaman materi, bukan hanya rajin mengerjakan tugas.",
  KIPK: "KIP Kuliah: bantuan biaya kuliah untuk keluarga kurang mampu. Membuat biaya jalur Mandiri dan PTS lebih terjangkau.",
};

export function Istilah({
  kata,
  children,
}: {
  kata: keyof typeof ISTILAH | string;
  children?: ReactNode;
}) {
  const [buka, setBuka] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; lebar: number } | null>(
    null,
  );
  const wadahRef = useRef<HTMLSpanElement>(null);
  const tombolRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const isi = ISTILAH[kata];

  useEffect(() => {
    if (!buka) return;
    const perbarui = () => {
      const r = tombolRef.current?.getBoundingClientRect();
      if (!r) return;
      const vw = window.innerWidth;
      const lebar = Math.min(256, vw - 24);
      const left = Math.max(12, Math.min(r.left, vw - lebar - 12));
      const top = Math.min(r.bottom + 6, window.innerHeight - 140);
      setPos({ left, top, lebar });
    };
    perbarui();
    const onPointer = (e: PointerEvent) => {
      if (wadahRef.current && !wadahRef.current.contains(e.target as Node)) {
        setBuka(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setBuka(false);
        tombolRef.current?.focus();
      }
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", perbarui);
    window.addEventListener("scroll", perbarui, true);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", perbarui);
      window.removeEventListener("scroll", perbarui, true);
    };
  }, [buka]);

  if (!isi) return <>{children ?? kata}</>;
  return (
    <span ref={wadahRef} className="relative inline-flex items-center">
      <button
        ref={tombolRef}
        type="button"
        aria-expanded={buka}
        aria-describedby={buka ? id : undefined}
        onClick={(e) => {
          e.stopPropagation();
          setBuka(!buka);
        }}
        className="inline-flex items-center gap-0.5 underline decoration-dotted underline-offset-2"
      >
        {children ?? kata}
        <span
          aria-hidden
          className="grid size-4 place-items-center rounded-full border border-current text-[10px] font-extrabold no-underline"
        >
          i
        </span>
        <span className="sr-only">(penjelasan)</span>
      </button>
      {buka && pos && (
        <span
          id={id}
          role="tooltip"
          style={{ left: pos.left, top: pos.top, width: pos.lebar }}
          className="fixed z-[55] rounded-2xl border-[3px] border-navy bg-white p-3 text-left text-xs font-semibold normal-case leading-snug tracking-normal text-navy shadow-[3px_3px_0_var(--color-navy)]"
          onClick={() => setBuka(false)}
        >
          <span className="block font-extrabold">{kata}</span>
          {isi}
        </span>
      )}
    </span>
  );
}

// Angka melayang setelah minggu berjalan.
export interface Delta {
  label: string;
  nilai: number;
  baik: boolean;
}
export function AngkaMelayang({
  delta,
  onSelesai,
}: {
  delta: Delta[];
  onSelesai: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onSelesai, 2200);
    return () => clearTimeout(t);
  }, [onSelesai]);
  if (!delta.length) return null;
  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-28 z-[38] mx-auto flex max-w-md flex-wrap justify-center gap-2 px-4"
      aria-hidden="true"
    >
      {delta.map((d, i) => (
        <span
          key={d.label}
          className={`anim-melayang rounded-full border-2 border-navy px-3 py-1 font-display text-lg font-extrabold shadow-[2px_2px_0_var(--color-navy)] ${d.baik ? "bg-tosca" : "bg-koral"}`}
          style={{ animationDelay: `${i * 0.12}s` }}
        >
          {d.nilai > 0 ? "+" : "−"}
          {Math.abs(Math.round(d.nilai * 10) / 10).toLocaleString("id-ID")}{" "}
          {d.label}
        </span>
      ))}
    </div>
  );
}

// Konfeti CSS, intensitas & warna sesuai tier hasil.
export function Konfeti({
  jumlah = 40,
  warna = ["#FFD43B", "#FF6B57", "#2EC4B6", "#6A3FC9", "#FFFFFF"],
}: {
  jumlah?: number;
  warna?: string[];
}) {
  const [aktif, setAktif] = useState(true);
  const [potong] = useState(() =>
    Array.from({ length: jumlah }, (_, i) => ({
      kiri: Math.random() * 100,
      tunda: Math.random() * 0.8,
      durasi: 2.2 + Math.random() * 1.8,
      warna: warna[i % warna.length],
      putar: Math.random() * 360,
      bentuk: i % 3,
    })),
  );
  useEffect(() => {
    const t = setTimeout(() => setAktif(false), 4800);
    return () => clearTimeout(t);
  }, []);
  if (!aktif) return null;
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[55] overflow-hidden"
      aria-hidden="true"
    >
      {potong.map((k, i) => (
        <span
          key={i}
          className="anim-konfeti absolute top-[-5%] block"
          style={
            {
              left: `${k.kiri}%`,
              width: k.bentuk === 2 ? 8 : 10,
              height: k.bentuk === 0 ? 16 : 10,
              background: k.warna,
              borderRadius: k.bentuk === 1 ? "50%" : 2,
              border: "1.5px solid #13183A",
              animationDelay: `${k.tunda}s`,
              animationDuration: `${k.durasi}s`,
              "--putar": `${k.putar}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

// Grafik garis sederhana (SVG), beberapa seri.
export function GrafikGaris({
  seri,
  tinggi = 140,
  label,
  penanda = [],
}: {
  seri: {
    nama: string;
    warna: string;
    data: number[];
    skala?: [number, number];
  }[];
  tinggi?: number;
  label: string;
  penanda?: { x: number; teks: string }[];
}) {
  const lebar = 320;
  const pad = 8;
  const n = Math.max(...seri.map((s) => s.data.length), 2);
  const x = (i: number) => pad + (i / (n - 1)) * (lebar - pad * 2);
  return (
    <figure className="w-full">
      <svg
        viewBox={`0 0 ${lebar} ${tinggi}`}
        className="w-full"
        role="img"
        aria-label={label}
      >
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={pad}
            x2={lebar - pad}
            y1={tinggi * f}
            y2={tinggi * f}
            stroke="#13183A"
            strokeOpacity="0.08"
          />
        ))}
        {penanda.map((m) => (
          <g key={m.teks + m.x}>
            <line
              x1={x(m.x)}
              x2={x(m.x)}
              y1={4}
              y2={tinggi - 4}
              stroke="#13183A"
              strokeOpacity="0.25"
              strokeDasharray="3 3"
            />
          </g>
        ))}
        {seri.map((s) => {
          const [lo, hi] = s.skala ?? [
            Math.min(...s.data),
            Math.max(...s.data),
          ];
          const y = (v: number) =>
            tinggi -
            pad -
            ((v - lo) / Math.max(1e-9, hi - lo)) * (tinggi - pad * 2);
          const d = s.data
            .map(
              (v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`,
            )
            .join(" ");
          return (
            <path
              key={s.nama}
              d={d}
              fill="none"
              stroke={s.warna}
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          );
        })}
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs font-bold">
        {seri.map((s) => (
          <span key={s.nama} className="flex items-center gap-1">
            <span
              className="inline-block h-1.5 w-4 rounded-full"
              style={{ background: s.warna }}
            />{" "}
            {s.nama}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

// Transisi pergantian minggu: lembar kalender disobek.
export function TransisiMinggu({
  dari,
  bulan,
  onSelesai,
}: {
  dari: number;
  bulan: string;
  onSelesai: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onSelesai, 900);
    return () => clearTimeout(t);
  }, [onSelesai]);
  return (
    // menangkap semua klik selama transisi agar minggu tidak terjalankan dua kali
    <div
      className="fixed inset-0 z-[48] grid place-items-center bg-navy/40"
      aria-hidden="true"
    >
      <div className="relative h-56 w-48">
        <div className="absolute inset-0 grid place-items-center rounded-2xl border-[3px] border-navy bg-white shadow-[5px_5px_0_var(--color-navy)]">
          <span className="text-center">
            <span className="block text-sm font-extrabold tracking-widest text-redup">
              MINGGU
            </span>
            <span className="block font-display text-7xl font-extrabold">
              {dari + 1}
            </span>
          </span>
        </div>
        <div className="anim-sobek absolute inset-0 grid place-items-center rounded-2xl border-[3px] border-navy bg-kuning-muda">
          <span className="text-center">
            <span className="block text-sm font-extrabold tracking-widest text-koral">
              {bulan.toUpperCase()}
            </span>
            <span className="block font-display text-7xl font-extrabold">
              {dari}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
