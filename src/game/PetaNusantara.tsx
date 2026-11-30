// Peta Kampus Nusantara: titik kampus yang menyala saat pernah kamu tembus di run mana pun.
// Bentuk pulau sengaja disederhanakan (gaya ilustrasi), cukup untuk mengenali wilayah.
import { useState } from "react";
import { namaKampus, type Kampus } from "../engine";

type Titik = [number, number]; // [bujur, lintang]

const PULAU: Titik[][] = [
  // Sumatra
  [
    [95.3, 5.6],
    [97.5, 5.2],
    [100.4, 2.3],
    [103.8, -1.0],
    [106.0, -3.2],
    [105.8, -5.8],
    [104.5, -5.9],
    [102.3, -4.0],
    [100.3, -1.0],
    [98.6, 1.6],
    [96.0, 4.0],
  ],
  // Jawa
  [
    [105.2, -6.8],
    [106.8, -6.0],
    [108.3, -6.3],
    [110.4, -6.9],
    [112.6, -6.9],
    [114.4, -7.7],
    [114.4, -8.6],
    [112.0, -8.3],
    [110.0, -8.1],
    [108.0, -7.8],
    [106.4, -7.4],
  ],
  // Bali, Nusa Tenggara
  [
    [114.5, -8.1],
    [115.7, -8.4],
    [115.2, -8.85],
  ],
  [
    [116.0, -8.3],
    [119.0, -8.4],
    [119.0, -8.8],
    [116.0, -8.9],
  ],
  [
    [119.8, -8.4],
    [123.0, -8.3],
    [122.9, -8.8],
    [119.8, -8.8],
  ],
  [
    [123.5, -10.2],
    [125.2, -9.2],
    [124.7, -9.9],
  ],
  // Kalimantan
  [
    [109.0, 1.5],
    [109.6, -1.0],
    [110.3, -2.9],
    [113.0, -3.2],
    [114.6, -4.0],
    [116.4, -3.0],
    [116.0, -1.0],
    [117.6, 0.5],
    [118.9, 1.2],
    [117.8, 4.2],
    [116.5, 6.9],
    [115.4, 5.0],
    [113.0, 3.2],
    [111.5, 2.4],
  ],
  // Sulawesi
  [
    [118.8, -2.6],
    [119.4, -5.5],
    [120.4, -5.6],
    [120.5, -3.0],
    [121.0, -2.6],
    [122.0, -4.6],
    [123.2, -4.4],
    [122.2, -3.0],
    [121.3, -1.5],
    [123.0, -0.9],
    [121.6, -0.9],
    [121.5, 0.5],
    [124.9, 1.6],
    [125.0, 1.1],
    [120.8, 0.3],
    [119.8, -0.7],
  ],
  // Maluku
  [
    [127.5, 1.8],
    [128.6, 1.3],
    [128.0, 0.0],
    [128.8, -0.8],
    [127.7, -0.5],
  ],
  [
    [127.9, -3.0],
    [130.8, -3.4],
    [130.5, -3.9],
    [128.0, -3.6],
  ],
  // Papua
  [
    [130.9, -1.0],
    [132.5, -0.4],
    [134.2, -0.8],
    [135.9, -2.0],
    [137.9, -1.5],
    [141.0, -2.6],
    [141.0, -9.1],
    [139.0, -8.1],
    [137.8, -5.2],
    [135.3, -4.4],
    [133.3, -4.0],
    [132.0, -2.9],
  ],
];

// Lokasi kota kampus (perkiraan).
const LOKASI: Record<string, Titik> = {
  UI: [106.83, -6.36],
  UGM: [110.38, -7.77],
  ITB: [107.61, -6.89],
  UNAIR: [112.78, -7.27],
  IPB: [106.73, -6.56],
  ITS: [112.8, -7.28],
  UNPAD: [107.77, -6.93],
  UNDIP: [110.44, -7.05],
  UB: [112.61, -7.95],
  UNS: [110.86, -7.56],
  UNHAS: [119.48, -5.13],
  USU: [98.65, 3.56],
  UNAND: [100.46, -0.91],
  UPI: [107.59, -6.86],
  UNY: [110.39, -7.77],
  UM: [112.62, -7.96],
  UNESA: [112.72, -7.3],
  UNJ: [106.88, -6.19],
  UNSRI: [104.65, -3.22],
  UNILA: [105.24, -5.36],
  UDAYANA: [115.17, -8.8],
  UNRAM: [116.1, -8.59],
  UNTAN: [109.35, -0.06],
  UNMUL: [117.15, -0.47],
  UNRI: [101.38, 0.48],
  UNJA: [103.52, -1.61],
  UNM: [119.43, -5.17],
  UNP: [100.35, -0.9],
  UNIMA: [124.89, 1.31],
  UNG: [123.06, 0.55],
  UNIMED: [98.71, 3.6],
  UNNES: [110.39, -7.05],
  UNSOED: [109.25, -7.43],
  "UPN Veteran Jakarta": [106.79, -6.32],
  "UPN Veteran Yogyakarta": [110.41, -7.76],
  "UPN Veteran Jawa Timur": [112.79, -7.33],
  ITERA: [105.31, -5.36],
  "PTN Regional": [128.18, -3.7],
  BINUS: [106.78, -6.2],
  "Telkom University": [107.63, -6.97],
  UPH: [106.62, -6.23],
  "Atma Jaya": [106.81, -6.22],
  Trisakti: [106.79, -6.17],
  UNTAR: [106.79, -6.17],
  UII: [110.41, -7.69],
  UMY: [110.32, -7.81],
  UMM: [112.59, -7.92],
  UNPAR: [107.61, -6.87],
  Gunadarma: [106.84, -6.37],
  "Mercu Buana": [106.74, -6.21],
  "Esa Unggul": [106.78, -6.19],
  Pancasila: [106.83, -6.34],
  Bakrie: [106.83, -6.22],
  UMN: [106.62, -6.26],
  UAD: [110.38, -7.83],
  "Sanata Dharma": [110.41, -7.78],
  Petra: [112.74, -7.34],
  UBAYA: [112.77, -7.32],
  UNPAM: [106.72, -6.34],
  "Budi Luhur": [106.75, -6.23],
  UNINDRA: [106.85, -6.27],
  UNAS: [106.84, -6.28],
  UNISBA: [107.61, -6.9],
  UMJ: [106.75, -6.3],
  UHAMKA: [106.84, -6.24],
  UNIKOM: [107.62, -6.89],
  Widyatama: [107.65, -6.9],
  "PTS Regional": [116.85, -1.24],
  "ISI Yogyakarta": [110.35, -7.85],
  "ISI Surakarta": [110.86, -7.57],
  "ISI Denpasar": [115.24, -8.65],
  PNJ: [106.82, -6.37],
  POLBAN: [107.57, -6.87],
  POLINEMA: [112.61, -7.94],
  PENS: [112.79, -7.28],
  POLINES: [110.43, -7.05],
};

const K = 20;
const xy = ([lon, lat]: Titik) => [(lon - 94.5) * K, (7.5 - lat) * K] as const;

export type StatusKampus = "tembus" | "dicoba" | "belum";
const URUT: StatusKampus[] = ["belum", "dicoba", "tembus"];
const KET: Record<StatusKampus, string> = {
  tembus: "sudah ditembus",
  dicoba: "pernah dicoba",
  belum: "belum dicoba",
};

export function PetaNusantara({
  kampus,
  status,
}: {
  kampus: Kampus[];
  status: (k: Kampus) => StatusKampus;
}) {
  const [pilih, setPilih] = useState<Kampus | null>(null);
  const ada = kampus.filter((k) => LOKASI[k.nama]);
  const tembus = ada.filter((k) => status(k) === "tembus").length;
  // titik di Jawa saling bertumpuk: tampilkan semua kampus yang berdekatan dengan titik yang diketuk
  const sekitar = pilih
    ? ada
        .filter((k) => {
          const [a, b] = xy(LOKASI[k.nama]);
          const [c, d] = xy(LOKASI[pilih.nama]);
          return Math.hypot(a - c, b - d) <= 16;
        })
        .sort(
          (a, b) =>
            Number(b.id === pilih.id) - Number(a.id === pilih.id) ||
            URUT.indexOf(status(b)) - URUT.indexOf(status(a)),
        )
    : [];
  const urut = [...ada].sort(
    (a, b) =>
      ["belum", "dicoba", "tembus"].indexOf(status(a)) -
      ["belum", "dicoba", "tembus"].indexOf(status(b)),
  );
  return (
    <section className="kartu overflow-hidden p-0" aria-labelledby="judul-peta">
      <div className="flex items-end justify-between gap-2 px-4 pt-3">
        <div>
          <h2 id="judul-peta" className="font-display text-lg font-extrabold">
            🗺️ Peta Nusantara
          </h2>
          <p className="text-xs font-bold text-redup">
            {tembus}/{ada.length} kampus sudah kamu tembus
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-0.5 text-[10px] font-bold">
          <span>
            <span className="mr-1 inline-block size-2.5 rounded-full border border-navy bg-kuning align-middle" />
            tembus
          </span>
          <span>
            <span className="mr-1 inline-block size-2.5 rounded-full border-2 border-koral bg-white align-middle" />
            pernah dicoba
          </span>
        </div>
      </div>
      <svg
        viewBox="0 0 960 400"
        className="mt-1 w-full bg-[#BFE6FF]"
        role="group"
        aria-label={`Peta Indonesia: ${tembus} dari ${ada.length} kampus sudah ditembus`}
      >
        {PULAU.map((pl, i) => (
          <polygon
            key={i}
            points={pl.map((t) => xy(t).join(",")).join(" ")}
            fill="#FFF3C4"
            stroke="#13183A"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ))}
        {urut.map((k) => {
          const [x, y] = xy(LOKASI[k.nama]);
          const st = status(k);
          const aktif = pilih?.id === k.id;
          const labelStatus =
            st === "tembus"
              ? "sudah ditembus"
              : st === "dicoba"
                ? "pernah dicoba"
                : "belum dicoba";
          const toggle = () => setPilih(aktif ? null : k);
          return (
            <g
              key={k.id}
              role="button"
              tabIndex={0}
              aria-label={`${namaKampus(k.nama)} (${labelStatus})`}
              aria-pressed={aktif}
              onClick={toggle}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggle();
                }
              }}
              style={{ cursor: "pointer" }}
            >
              <circle cx={x} cy={y} r={18} fill="transparent" />
              <circle
                cx={x}
                cy={y}
                r={aktif ? 14 : st === "tembus" ? 11 : 8}
                fill={
                  st === "tembus"
                    ? "#FFD43B"
                    : st === "dicoba"
                      ? "#FFFFFF"
                      : "#9AA0B8"
                }
                stroke={st === "dicoba" ? "#FF6B57" : "#13183A"}
                strokeWidth={st === "dicoba" ? 3.5 : 2.5}
                className={st === "tembus" ? "anim-kedip-pelan" : ""}
              >
                <title>{namaKampus(k.nama)}</title>
              </circle>
            </g>
          );
        })}
      </svg>
      <div className="min-h-9 px-4 py-2 text-sm font-bold" aria-live="polite">
        {pilih ? (
          <>
            {sekitar.length > 1 && (
              <p className="mb-1 text-xs font-extrabold text-redup">
                {sekitar.length} kampus di sekitar sini
              </p>
            )}
            <ul className="flex max-h-40 flex-col gap-0.5 overflow-y-auto">
              {sekitar.map((k) => (
                <li key={k.id}>
                  {status(k) === "tembus"
                    ? "🟡"
                    : status(k) === "dicoba"
                      ? "⭕"
                      : "⚪"}{" "}
                  {namaKampus(k.nama)}
                  <span className="font-semibold text-redup">
                    {" "}
                    · {KET[status(k)]}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          "Ketuk titik kampus untuk melihat namanya."
        )}
      </div>
    </section>
  );
}
