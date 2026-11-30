// Kota Siswa: peta lingkungan tempat pemain memilih tujuan sore & malam.
// Kota ikut waktu (pagi/sore/malam), cuaca, dan kalender (17-an, Ramadan, Lebaran, tryout).
// Nadia & Bima terlihat di tempat mereka berada; ke sana = aksi bersama mereka pasti muncul.
import { useEffect, useRef, useState } from "react";
import {
  bulanRamadan,
  MINGGU_17AN,
  MINGGU_LEBARAN,
  TEMPAT,
  type Cuaca,
  type FaseId,
  type TempatId,
} from "../engine";
import { Avatar } from "./AdeganLayar";
import { rupiah } from "./teks";

// Posisi tempat di peta (persen lebar/tinggi).
const POS: Partial<Record<TempatId, [number, number]>> = {
  perpus: [15, 21],
  lapangan: [39, 21],
  bimbel: [64, 21],
  kafe: [87, 21],
  pameran: [15, 52],
  kerja: [39, 52],
  tokoBuku: [64, 52],
  klinik: [87, 52],
  taman: [15, 83],
  kampung: [50, 83],
  rumah: [85, 83],
};
const ATAP: Partial<Record<TempatId, string>> = {
  perpus: "#3D7BE8",
  lapangan: "#7BC24F",
  bimbel: "#6A3FC9",
  kafe: "#8E5340",
  pameran: "#FF6B57",
  kerja: "#E8A33D",
  tokoBuku: "#2EC4B6",
  klinik: "#2EC4B6",
  taman: "#7BC24F",
  kampung: "#B9DE8C",
  rumah: "#FF6B57",
  kelas: "#3D7BE8",
  kantin: "#E8A33D",
  bk: "#6A3FC9",
  lab: "#3D7BE8",
  lokasiUtbk: "#13183A",
};

const SINGKAT: Partial<Record<TempatId, string>> = {
  lapangan: "Lapangan",
  bimbel: "Bimbel",
  kerja: "Kerja sif",
  pameran: "Pameran",
  kampung: "Kampung",
  perpus: "Perpustakaan",
};

const LANGIT: Record<FaseId, string> = {
  pagi: "rgba(255,255,255,0)",
  sore: "rgba(255,140,60,0.16)",
  malam: "rgba(19,24,58,0.5)",
};

export interface TokohDiKota {
  siapa: "nadia" | "bima";
  tempat: TempatId;
}

export function KotaSiswa({
  tersedia,
  sekarang,
  fase,
  minggu,
  tryout,
  cuaca,
  uang,
  tokoh,
  sibuk,
  label,
  onPilih,
}: {
  tersedia: TempatId[];
  sekarang: TempatId;
  fase: FaseId;
  minggu: number;
  tryout: boolean;
  cuaca?: Cuaca;
  uang: number;
  tokoh: TokohDiKota[];
  sibuk: boolean;
  label: string;
  onPilih: (t: TempatId) => void;
}) {
  const [tujuan, setTujuan] = useState<TempatId | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const malam = fase === "malam";
  const hujan = !!cuaca?.hujan;
  const gelap = !!cuaca?.matiLampu && malam;
  const ramadan = bulanRamadan(minggu);
  // posisi pejalan: di samping tempat sekarang (dari sekolah: di depan gerbang sekolah)
  const dekat = (t: TempatId): [number, number] | null => {
    const q = POS[t];
    return q ? [q[0] + 7, q[1] - 9] : null;
  };
  const posJalan: [number, number] = (tujuan ? dekat(tujuan) : null) ??
    dekat(sekarang) ?? [27, 37];

  const pergi = (t: TempatId) => {
    if (sibuk || tujuan) return;
    const kurangiGerak =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
        document.documentElement.classList.contains("tanpa-animasi"));
    if (kurangiGerak || t === sekarang) {
      onPilih(t);
      return;
    }
    setTujuan(t);
    timer.current = setTimeout(() => {
      setTujuan(null);
      onPilih(t);
    }, 420);
  };

  return (
    <div aria-label="Pilih tempat">
      <p className="mb-1.5 flex items-center justify-between text-xs font-extrabold tracking-wider text-redup">
        <span>{label.toUpperCase()} · MAU KE MANA?</span>
        <span className="truncate pl-2 tracking-normal">
          {gelap
            ? "🕯️ Mati lampu"
            : hujan
              ? "🌧️ Hujan: taman & lapangan tutup"
              : minggu === MINGGU_17AN
                ? "🇮🇩 Pekan 17 Agustus"
                : ramadan
                  ? "🌙 Bulan Ramadan"
                  : minggu === MINGGU_LEBARAN
                    ? "🕌 Lebaran"
                    : "ketuk tempat"}
        </span>
      </p>
      <div
        className="relative aspect-[360/290] w-full overflow-hidden rounded-3xl border-[3px] border-navy shadow-[4px_4px_0_var(--color-navy)]"
        style={{ background: "#BFE3A0", containerType: "size" }}
      >
        {/* jalan, sungai, pepohonan */}
        <svg
          viewBox="0 0 360 290"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
          aria-hidden
        >
          <rect x="0" y="0" width="360" height="290" fill="#BFE3A0" />
          <path
            d="M0 236 C80 226 120 252 200 244 C270 238 320 252 360 246 L360 262 C320 268 270 254 200 260 C120 268 80 242 0 252 Z"
            fill="#7CC6F0"
            opacity="0.8"
          />
          {[106, 196].map((y) => (
            <g key={y}>
              <rect x="0" y={y - 9} width="360" height="18" fill="#E9E4D8" />
              <path
                d={`M0 ${y} H360`}
                stroke="#fff"
                strokeWidth="2"
                strokeDasharray="10 9"
              />
            </g>
          ))}
          {[96, 186, 276].map((x) => (
            <g key={x}>
              <rect x={x - 8} y="0" width="16" height="290" fill="#E9E4D8" />
              <path
                d={`M${x} 0 V290`}
                stroke="#fff"
                strokeWidth="2"
                strokeDasharray="10 9"
              />
            </g>
          ))}
          {/* gedung sekolah di ujung atas */}
          <rect
            x="62"
            y="0"
            width="70"
            height="22"
            fill="#FFFFFF"
            stroke="#13183A"
            strokeWidth="2.5"
          />
          <rect x="62" y="0" width="70" height="7" fill="#3D7BE8" />
          <text
            x="97"
            y="18"
            textAnchor="middle"
            fontSize="8"
            fontWeight="800"
            fill="#13183A"
          >
            {tryout ? "TRYOUT AKBAR" : "SMA NEGERI"}
          </text>
          {[
            [8, 136],
            [182, 140],
            [356, 128],
            [140, 226],
            [234, 222],
            [330, 160],
            [52, 160],
          ].map(([x, y], i) => (
            <g key={i}>
              <circle
                cx={x}
                cy={y}
                r="9"
                fill="#5FA845"
                stroke="#13183A"
                strokeWidth="2"
              />
              <rect x={x - 1.5} y={y + 7} width="3" height="6" fill="#8E5340" />
            </g>
          ))}
          {/* lampu jalan menyala saat malam */}
          {malam &&
            !gelap &&
            [
              [96, 106],
              [186, 106],
              [276, 106],
              [96, 196],
              [186, 196],
              [276, 196],
            ].map(([x, y], i) => (
              <circle
                key={i}
                cx={x}
                cy={y}
                r="16"
                fill="#FFE68A"
                opacity="0.35"
              />
            ))}
          {/* bendera merah putih saat 17-an */}
          {minggu === MINGGU_17AN &&
            Array.from({ length: 18 }, (_, i) => (
              <g key={i}>
                <rect
                  x={i * 20 + 4}
                  y="88"
                  width="8"
                  height="5"
                  fill="#E8352F"
                />
                <rect
                  x={i * 20 + 4}
                  y="93"
                  width="8"
                  height="5"
                  fill="#FFFFFF"
                  stroke="#13183A"
                  strokeWidth="0.6"
                />
              </g>
            ))}
          {/* Ramadan & Lebaran: lampion dan ketupat di sepanjang jalan */}
          {(ramadan || minggu === MINGGU_LEBARAN) &&
            Array.from({ length: 9 }, (_, i) => (
              <g key={i} transform={`translate(${i * 40 + 18} 178)`}>
                <path
                  d="M0 0 L6 -6 L12 0 L6 6 Z"
                  fill={i % 2 ? "#7BC24F" : "#E8A33D"}
                  stroke="#13183A"
                  strokeWidth="1.2"
                />
                <path d="M6 6 L6 10" stroke="#13183A" strokeWidth="1" />
              </g>
            ))}
        </svg>

        {/* cahaya waktu & cuaca */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: LANGIT[fase] }}
          aria-hidden
        />
        {gelap && (
          <div
            className="pointer-events-none absolute inset-0 bg-[#05071a]/35"
            aria-hidden
          />
        )}
        {malam && (
          <span
            className="pointer-events-none absolute right-2 top-1 text-xl"
            aria-hidden
          >
            🌙
          </span>
        )}
        {hujan && (
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {Array.from({ length: 22 }, (_, i) => (
              <span
                key={i}
                className="anim-hujan absolute h-4 w-0.5 rounded-full bg-[#2F8FD0]"
                style={{
                  left: `${(i * 41) % 100}%`,
                  top: "-10%",
                  animationDelay: `${(i % 6) * 0.17}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* pin tempat */}
        {(Object.keys(POS) as TempatId[])
          .filter((t) => tersedia.includes(t))
          .map((t) => {
            const [x, y] = POS[t]!;
            const dt = TEMPAT[t];
            const ongkos = t === sekarang ? 0 : dt.ongkos;
            const kurang = ongkos > uang;
            const disini = tokoh.filter((k) => k.tempat === t);
            return (
              <button
                key={t}
                type="button"
                disabled={kurang || sibuk || !!tujuan}
                onClick={() => pergi(t)}
                aria-label={`${dt.nama}, ${t === sekarang ? "tetap di sini" : ongkos ? rupiah(ongkos) : "gratis"}${disini.length ? `, ${disini.map((k) => (k.siapa === "nadia" ? "Nadia" : "Bima")).join(" dan ")} ada di sini` : ""}${kurang ? ", uang kurang" : ""}`}
                className="absolute flex w-[23%] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 disabled:opacity-50"
                style={{ left: `${x}%`, top: `${y}%` }}
              >
                <span
                  className={`relative grid size-11 place-items-center rounded-xl border-[3px] border-navy text-xl shadow-[2px_2px_0_var(--color-navy)] ${t === sekarang ? "bg-kuning" : "bg-white"} ${dt.kejadian ? "anim-kedip-pelan" : ""}`}
                  style={{ borderTop: `7px solid ${ATAP[t] ?? "#13183A"}` }}
                >
                  <span aria-hidden>{dt.ikon}</span>
                  {malam && t !== "taman" && t !== "lapangan" && !gelap && (
                    <span
                      className="absolute bottom-0.5 right-0.5 size-1.5 rounded-sm bg-[#FFD43B]"
                      aria-hidden
                    />
                  )}
                  {disini.length > 0 && (
                    <span
                      className="absolute -right-3 -top-3 flex -space-x-2"
                      aria-hidden
                    >
                      {disini.map((k) => (
                        <Avatar key={k.siapa} siapa={k.siapa} kecil />
                      ))}
                    </span>
                  )}
                </span>
                <span className="w-full truncate rounded-md bg-white/90 px-1 text-center text-[10px] font-extrabold leading-tight text-navy">
                  {SINGKAT[t] ?? dt.nama}
                  <span className="block text-[9px] font-bold text-redup">
                    {t === sekarang
                      ? "kamu di sini"
                      : kurang
                        ? "uang kurang"
                        : ongkos
                          ? rupiah(ongkos)
                          : "gratis"}
                  </span>
                </span>
              </button>
            );
          })}

        {/* pejalan (kamu) */}
        <span
          className="pointer-events-none absolute left-0 top-0 z-10 grid size-6 place-items-center rounded-full border-[3px] border-navy bg-koral text-[11px] shadow-[2px_2px_0_var(--color-navy)] transition-transform duration-[400ms] ease-in-out"
          style={{
            transform: `translate3d(calc(${posJalan[0]}cqw - 50%), calc(${posJalan[1]}cqh - 50%), 0)`,
          }}
          aria-hidden
        >
          🚶
        </span>
      </div>
      {tersedia.some((t) => !POS[t]) && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {tersedia
            .filter((t) => !POS[t])
            .map((t) => (
              <button
                key={t}
                type="button"
                disabled={sibuk || TEMPAT[t].ongkos > uang}
                onClick={() => pergi(t)}
                className="chip bg-white disabled:opacity-50"
              >
                {TEMPAT[t].ikon} {TEMPAT[t].nama}
              </button>
            ))}
        </div>
      )}
      {tokoh.length > 0 && (
        <p className="mt-1.5 text-xs font-bold text-redup">
          {tokoh
            .map(
              (k) =>
                `${k.siapa === "nadia" ? "Nadia" : "Bima"} sedang di ${TEMPAT[k.tempat].nama.toLowerCase()}`,
            )
            .join(" · ")}
          . Datangi untuk aksi bersama.
        </p>
      )}
    </div>
  );
}
