// Panggung: adegan kecil yang menunjukkan waktu (pagi/sore/malam), tempat, dan karakter
// yang bereaksi sesuai keadaan & aksi yang sedang dikerjakan.
import { useState } from "react";
import {
  TEMPAT,
  TOKOH,
  type AksiId,
  type Cuaca,
  type DefOpsi,
  type FaseId,
  type TempatId,
  type TokohId,
} from "../engine";
import { Avatar } from "./Wajah";
import { GAMBAR_TEMPAT } from "../lib/asetGambar";
import { Karakter, type Pose } from "./Karakter";
import { Latar, LATAR_LENGKAP, type IsiKamar } from "./Latar";

export type PoseKarakter = Pose;

// Aksi yang sedang dimainkan di panggung.
export interface AdeganAksi {
  ikon: string;
  teks: string; // mis. "Belajar mandiri · PK"
  pose: PoseKarakter;
  efek: { label: string; nilai: string; baik: boolean }[];
  durasi: number; // ms
  jenis: "aksi" | "jalan";
  tokoh?: TokohId; // tokoh yang ikut di adegan ini
  dialog?: string;
}

const LANGIT: Record<FaseId, [string, string]> = {
  pagi: ["#BFE6FF", "#FFF6D6"],
  sore: ["#FFB27A", "#FFE3B3"],
  malam: ["#1B2150", "#3C4486"],
};

const LANTAI: Partial<Record<TempatId, string>> = {
  kelas: "#E8C79A",
  perpus: "#D9C2A3",
  kantin: "#FFD9A8",
  bk: "#D6E0FF",
  lab: "#CFE0EE",
  lapangan: "#8BCB6A",
  rumah: "#F2D7B6",
  bimbel: "#E3DCF5",
  kafe: "#C89F7A",
  taman: "#9ED37A",
  kerja: "#D2D2DC",
  tokoBuku: "#E9D3B5",
  pameran: "#FFD3DC",
  klinik: "#DDF2EE",
  lokasiUtbk: "#E1E3EE",
  kampung: "#B9DE8C",
};

// Properti latar per tempat (emoji besar transparan).
const PROPS: Partial<Record<TempatId, string[]>> = {
  kelas: ["🧑‍🏫", "📐"],
  perpus: ["📚", "📖"],
  kantin: ["🍜", "🥤"],
  bk: ["🗂️", "🪴"],
  lab: ["💻", "🖥️"],
  lapangan: ["⚽", "🥅"],
  rumah: ["🛋️", "🪴"],
  bimbel: ["📝", "🧑‍🏫"],
  kafe: ["☕", "🧁"],
  taman: ["🌳", "🌷"],
  kerja: ["🧾", "📦"],
  tokoBuku: ["📖", "📚"],
  pameran: ["🎓", "🎪"],
  klinik: ["🩺", "💊"],
  lokasiUtbk: ["🖥️", "⏱️"],
  kampung: ["🌾", "🐔"],
};

export function ikonOpsi(
  o: Pick<DefOpsi, "id" | "aksi"> & { energi?: number },
): string {
  const id = o.id;
  if (id.includes("tidur") || o.aksi === "istirahat") return "😴";
  if (id.includes("makan") || id.includes("jajan") || id.includes("sarapan"))
    return "🍜";
  if (id.endsWith(".hp")) return "📱";
  if (id.endsWith(".vc")) return "📞";
  if (
    id.includes("konsul") ||
    id.includes("curhat") ||
    id.includes("tanya") ||
    id.includes("tips")
  )
    return "💬";
  const peta: Record<AksiId, string> = {
    belajar: "📖",
    bimbel: "📝",
    tugas: "✏️",
    kelompok: "👥",
    istirahat: "😴",
    hiburan: "🎉",
    bantuOrtu: "🏠",
    kerja: "💼",
    olahraga: "⚽",
    olimpiade: "🏆",
    berkarya: "🎨",
    santai: "☕",
  };
  return peta[o.aksi];
}

export function poseAksi(
  o: Pick<DefOpsi, "id" | "aksi"> & { energi?: number },
): PoseKarakter {
  const id = o.id;
  if (id.includes("tidur") || o.aksi === "istirahat") return "tidur";
  if (id.includes("makan") || id.includes("jajan") || id.includes("sarapan"))
    return "makan";
  switch (o.aksi) {
    case "olahraga":
      return "olahraga";
    case "kerja":
    case "bantuOrtu":
      return "kerja";
    case "belajar":
    case "bimbel":
    case "tugas":
    case "kelompok":
    case "olimpiade":
      return "baca";
    case "berkarya":
      return "semangat";
    case "hiburan":
    case "santai":
      return (o.energi ?? 0) < 0 ? "tidur" : "senang";
    default:
      return "biasa";
  }
}

export function Panggung({
  fase,
  giliran,
  tempat,
  judul,
  poseDiam,
  emosi,
  adegan,
  gaya,
  selesaiHari,
  cuaca,
  sisa,
  kamar,
  wajah,
  foto = false,
}: {
  fase: FaseId;
  giliran: number; // 0..8
  tempat: TempatId;
  judul: string;
  poseDiam: PoseKarakter;
  emosi?: string; // emoji kondisi di pojok (🔥, 🥱, ...)
  adegan: AdeganAksi | null;
  gaya: { seragam?: string[]; aksesori?: string };
  selesaiHari?: boolean;
  cuaca?: Cuaca;
  sisa?: number; // giliran tersisa hari ini (tidak ditampilkan bila undefined)
  kamar?: IsiKamar; // isi kamar (latar rumah)
  wajah?: { kantung?: boolean; kacamata?: boolean };
  foto?: boolean; // mode foto (Album SMA): tanpa label & penanda antarmuka
}) {
  const [atas, bawah] = LANGIT[fase];
  const malam = fase === "malam";
  // matahari/bulan bergerak sepanjang hari: 8 giliran = satu busur
  const f = Math.min(1, (giliran + 0.5) / 8.5);
  const kiri = 10 + 80 * f;
  const tinggi = 46 - 32 * Math.sin(Math.PI * f);
  const props = PROPS[tempat] ?? ["✨"];
  const pose = adegan ? adegan.pose : poseDiam;
  const hujan = !!cuaca?.hujan;
  const gelap = !!cuaca?.matiLampu && malam && tempat === "rumah";
  const gambarLatar = GAMBAR_TEMPAT[tempat];
  const [gagalUrl, setGagalUrl] = useState<string | null>(null);
  const tampilGambar = !!gambarLatar && gagalUrl !== gambarLatar;
  return (
    <section
      className="relative h-56 overflow-hidden rounded-3xl border-[3px] border-navy shadow-[5px_5px_0_var(--color-navy)]"
      style={{
        background: `linear-gradient(180deg, ${atas}, ${bawah})`,
        containerType: "size",
      }}
      aria-label={`${judul}${adegan ? `: ${adegan.teks}` : ""}`}
    >
      {tampilGambar ? (
        <>
          <img
            src={gambarLatar}
            alt=""
            aria-hidden
            width={960}
            height={536}
            loading={foto ? "lazy" : "eager"}
            fetchPriority={foto ? "low" : "high"}
            decoding="async"
            onError={() => setGagalUrl(gambarLatar)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />
          {fase === "sore" && (
            <div
              className="pointer-events-none absolute inset-0 bg-[#FF8A3D]/20 mix-blend-multiply"
              aria-hidden
            />
          )}
          {malam && !gelap && (
            <div
              className="pointer-events-none absolute inset-0 bg-[#0E153A]/55"
              aria-hidden
            />
          )}
        </>
      ) : (
        <>
          {/* bintang malam */}
          {malam &&
            [12, 28, 47, 66, 81, 90, 36, 58].map((x, i) => (
              <span
                key={i}
                className={`${foto ? "" : "anim-kedip "}absolute size-1 rounded-full bg-white`}
                style={{
                  left: `${x}%`,
                  top: `${8 + ((i * 17) % 34)}%`,
                  animationDelay: `${i * 0.35}s`,
                }}
                aria-hidden
              />
            ))}
          {/* matahari / bulan */}
          <span
            className={`absolute left-0 top-0 text-3xl ${foto ? "" : "transition-transform duration-700 ease-out"}`}
            style={{
              transform: `translate3d(calc(${kiri}cqw - 50%), calc(${tinggi}cqh - 50%), 0)`,
            }}
            aria-hidden
          >
            {malam ? "🌙" : "☀️"}
          </span>
          {/* dinding ruangan (berjendela) untuk tempat di dalam ruangan */}
          <Latar
            tempat={tempat}
            fase={fase}
            giliran={giliran}
            judul={judul}
            kamar={kamar}
          />
          {/* lantai & properti tempat */}
          <div
            className="absolute inset-x-0 bottom-0 h-14 border-t-[3px] border-navy/20"
            style={{ background: LANTAI[tempat] ?? "#E8E8EE" }}
            aria-hidden
          />
          {!LATAR_LENGKAP.has(tempat) && (
            <>
              <span
                className="absolute bottom-10 left-4 text-5xl opacity-80"
                aria-hidden
              >
                {props[0]}
              </span>
              <span
                className="absolute bottom-9 right-5 text-4xl opacity-80"
                aria-hidden
              >
                {props[1] ?? props[0]}
              </span>
            </>
          )}
        </>
      )}
      {/* judul tempat & waktu */}
      {hujan && (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {Array.from({ length: 18 }, (_, i) => (
            <span
              key={i}
              className={`${foto ? "" : "anim-hujan "}absolute h-4 w-0.5 rounded-full bg-[#5BC0EB]`}
              style={{
                left: `${(i * 37) % 100}%`,
                top: foto ? `${(i * 29) % 85}%` : "-10%",
                animationDelay: `${(i % 6) * 0.17}s`,
              }}
            />
          ))}
        </div>
      )}
      {gelap && (
        <div
          className="pointer-events-none absolute inset-0 bg-[#05071a]/55"
          aria-hidden
        />
      )}
      {gelap && (
        <span className="absolute bottom-12 left-[30%] text-2xl" aria-hidden>
          🕯️
        </span>
      )}
      {(hujan || gelap) && !adegan && !foto && (
        <span className="absolute bottom-2 right-2 rounded-full border-2 border-navy bg-white/90 px-2 py-0.5 text-[10px] font-extrabold">
          {gelap ? "🕯️ Mati lampu" : "🌧️ Hujan · taman & lapangan tutup"}
        </span>
      )}
      {!adegan && !foto && (
        <p className="absolute left-3 top-3 max-w-[78%] truncate rounded-full border-2 border-navy bg-white/90 px-3 py-1 text-xs font-extrabold">
          {TEMPAT[tempat].ikon} {judul}
        </p>
      )}
      {emosi && !foto && (
        <span
          className="absolute right-3 top-3 grid size-9 place-items-center rounded-full border-2 border-navy bg-white/90 text-lg"
          aria-hidden
        >
          {emosi}
        </span>
      )}
      {/* sisa giliran sebelum hari berganti */}
      {sisa !== undefined && (
        <div
          className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full border-2 border-navy bg-white/90 px-2 py-0.5"
          aria-label={`Sisa ${sisa} giliran hari ini`}
        >
          <span className="flex gap-0.5" aria-hidden>
            {Array.from({ length: 8 }, (_, i) => (
              <span
                key={i}
                className={`h-2 w-1.5 rounded-full ${i < 8 - sisa ? "bg-navy/25" : i === 8 - sisa ? "bg-koral" : "bg-navy"} ${i === 3 || i === 5 ? "mr-0.5" : ""}`}
              />
            ))}
          </span>
          <span className="text-[10px] font-extrabold">
            {sisa === 0 ? "hari selesai" : `sisa ${sisa}`}
          </span>
        </div>
      )}
      {/* karakter */}
      <div
        className={`absolute bottom-3 left-1/2 -translate-x-1/2 ${foto ? "" : adegan?.jenis === "jalan" ? "anim-jalan" : adegan ? "anim-kerja" : "anim-bob"}`}
      >
        <Karakter
          pose={pose}
          seragam={gaya.seragam}
          aksesori={gaya.aksesori}
          wajah={wajah}
          className={`h-40 w-32 ${selesaiHari && !adegan ? "opacity-90" : ""}`}
        />
        {((!adegan && (poseDiam === "lelah" || poseDiam === "tidur")) ||
          adegan?.pose === "tidur") && (
          <span
            className={`${foto ? "" : "anim-zzz "}absolute -right-2 top-2 text-xl`}
            aria-hidden
          >
            💤
          </span>
        )}
      </div>
      {/* aksi berjalan: ikon, efek melayang, dan bar waktu */}
      {adegan && (
        <>
          {adegan.tokoh ? (
            <div
              className="anim-pop absolute bottom-10 left-3 flex max-w-[46%] flex-col items-start gap-1"
              aria-hidden
            >
              {adegan.dialog && (
                <span className="rounded-2xl rounded-bl-none border-2 border-navy bg-white px-2 py-1 text-[11px] font-bold leading-tight">
                  “{adegan.dialog}”
                </span>
              )}
              <span className="flex items-center gap-1 rounded-full border-2 border-navy bg-white/90 py-0.5 pl-0.5 pr-2 text-[11px] font-extrabold">
                <Avatar siapa={adegan.tokoh} kecil />
                {TOKOH[adegan.tokoh].nama}
              </span>
            </div>
          ) : (
            <span
              className="anim-lompat absolute bottom-16 left-[22%] text-4xl"
              aria-hidden
            >
              {adegan.ikon}
            </span>
          )}
          <div
            className="absolute left-[62%] top-16 flex flex-col items-start gap-1"
            aria-hidden
          >
            {adegan.efek.map((e, i) => (
              <span
                key={e.label}
                className={`anim-melayang rounded-full border-2 border-navy px-2 py-0.5 text-xs font-extrabold ${e.baik ? "bg-tosca-muda" : "bg-koral-muda"}`}
                style={{ animationDelay: `${0.15 + i * 0.12}s` }}
              >
                {e.label} {e.nilai}
              </span>
            ))}
          </div>
          <div
            className="absolute inset-x-3 top-3 rounded-2xl border-2 border-navy bg-white/95 px-3 py-1"
            role="status"
          >
            <p className="truncate text-xs font-extrabold">
              {adegan.ikon} {adegan.teks}…
            </p>
            <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-abu">
              <div
                className="anim-isi h-full rounded-full bg-navy"
                style={{ animationDuration: `${adegan.durasi}ms` }}
              />
            </div>
          </div>
        </>
      )}
    </section>
  );
}
