import { useEffect, useRef, useState } from "react";
import {
  ADEGAN,
  alasanOpsi,
  cuacaHari,
  babDariMinggu,
  BARANG,
  DAERAH,
  diagnosis,
  dUTBK,
  faseDari,
  lokasiTokoh,
  rataSubtes,
  GILIRAN_ISTIRAHAT_SEKOLAH,
  hargaStok,
  hariSekolah,
  jamPelajaran,
  ketAlat,
  ketimpangan,
  KONDISI,
  labelFase,
  labelHari,
  LATAR,
  MAKS_TAS,
  MAKS_TIKET,
  momenMinggu,
  namaStok,
  pratinjauOpsi,
  rutinP,
  SIFAT,
  SUBTES,
  subtesGiliran,
  TEMPAT,
  teksHadiahMisi,
  teksMisi,
  teksTarget,
  TOKOH,
  uangMingguanP,
  type Aksi,
  type DefOpsi,
  type RingkasanHari,
  type Soal,
  type Stats,
  type Subtes,
  type TempatId,
  type TokohId,
} from "../engine";
import { Avatar } from "../components/Wajah";
import {
  ikonOpsi,
  Panggung,
  poseAksi,
  type AdeganAksi,
  type PoseKarakter,
} from "../components/Panggung";
import type { Sesi } from "../game/sesi";
import { bunyi, getar } from "../lib/suara";
import {
  agendaBerikut,
  bulat,
  labelBulan,
  rupiah,
  SUBTES_PENDEK,
} from "../lib/teks";
import { Istilah, useDialogA11y, usePengaturan } from "../components/ui";
import { KotaSiswa } from "../components/KotaSiswa";
import {
  GAYA_OTO,
  pilihOpsiOto,
  pilihTempatOto,
  type GayaOto,
} from "../game/otomatis";
import { AngkaHidup } from "../components/AngkaHidup";
import { Karakter } from "../components/Karakter";

const DURASI_AKSI = 1000;
const DURASI_JALAN = 650;

// ---------------------------------------------------------------- komponen kecil

function Meter({
  ikon,
  label,
  nilai,
  buruk = false,
}: {
  ikon: string;
  label: string;
  nilai: number;
  buruk?: boolean;
}) {
  const bahaya = buruk ? nilai > 70 : nilai < 30;
  return (
    <div
      className={`min-w-0 rounded-2xl border-2 border-navy px-2 py-1 ${bahaya ? "bg-koral-muda" : "bg-white"}`}
      title={label}
    >
      <p className="flex items-center justify-between gap-1 text-xs font-extrabold">
        <span aria-hidden>{ikon}</span>
        <span className="sr-only">{label}</span>
        <AngkaHidup nilai={nilai} naikBaik={!buruk} />
      </p>
      <div
        className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-abu"
        aria-hidden
      >
        <div
          className={`h-full w-full origin-left rounded-full transition-transform duration-500 ${bahaya ? "bg-koral" : buruk ? "bg-kuning" : "bg-tosca"}`}
          style={{
            transform: `scaleX(${Math.max(0.03, Math.min(1, nilai / 100))})`,
          }}
        />
      </div>
    </div>
  );
}

function Lipat({
  judul,
  children,
  awal = false,
}: {
  judul: string;
  children: React.ReactNode;
  awal?: boolean;
}) {
  const [buka, setBuka] = useState(awal);
  return (
    <section className="overflow-hidden rounded-2xl border-[3px] border-navy">
      <button
        type="button"
        aria-expanded={buka}
        onClick={() => setBuka(!buka)}
        className="flex w-full items-center justify-between px-4 py-2.5 text-left font-display text-base font-extrabold"
      >
        {judul}
        <span aria-hidden className="text-sm">
          {buka ? "▲" : "▼"}
        </span>
      </button>
      {buka && (
        <div className="border-t-2 border-navy/10 px-4 pb-3 pt-2">
          {children}
        </div>
      )}
    </section>
  );
}

// Warna jenis aksi pada ubin pilihan.
const WARNA_AKSI: Record<string, string> = {
  belajar: "#3D7BE8",
  bimbel: "#3D7BE8",
  tugas: "#3D7BE8",
  kelompok: "#3D7BE8",
  olimpiade: "#3D7BE8",
  istirahat: "#2EC4B6",
  santai: "#2EC4B6",
  olahraga: "#7BC24F",
  hiburan: "#FF6B57",
  kerja: "#E8A33D",
  bantuOrtu: "#E8A33D",
  berkarya: "#6A3FC9",
};

function Sheet({
  label,
  children,
  onTutup,
}: {
  label: string;
  children: React.ReactNode;
  onTutup?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogA11y(ref, onTutup);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className="fixed inset-0 z-40 flex items-end justify-center bg-navy/50"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={(e) => e.target === e.currentTarget && onTutup?.()}
    >
      <div className="anim-naik max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-[3px] border-b-0 border-navy bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </div>
  );
}

function JudulSheet({
  judul,
  onTutup,
  label = "Tutup",
}: {
  judul: string;
  onTutup: () => void;
  label?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="font-display text-xl font-extrabold">{judul}</h2>
      <button
        type="button"
        className="tombol-sekunder min-h-10 shrink-0 px-3"
        onClick={onTutup}
      >
        {label}
      </button>
    </div>
  );
}

const LANGKAH_TUTORIAL = [
  {
    target: "panggung",
    judul: "Waktu berjalan per giliran",
    teks: "Satu hari = 8 giliran: pagi, sore, malam. Pagi kamu otomatis di sekolah atau rumah; sore dan malam kamu memilih tujuan di peta Kota Siswa.",
  },
  {
    target: "aksi",
    judul: "Cukup pilih 1 kotak",
    teks: "Setiap kotak menunjukkan apa yang berubah. ⚡ adalah energi; energi habis = pingsan. Garis warna di kiri kotak: biru belajar, tosca istirahat, hijau olahraga, oranye cari uang, merah hiburan, ungu berkarya.",
  },
  {
    target: "target",
    judul: "Ikuti target minggu ini",
    teks: "Capai target mingguan beruntun untuk hadiah yang makin besar.",
  },
  {
    target: "detail",
    judul: "Detail kalau perlu",
    teks: "Nilai, kemampuan UTBK, teman, dan keuangan ada di tombol Detail. Tidak perlu dibuka setiap saat.",
  },
];

const NAMA_EFEK: Record<string, string> = {
  mapel: "Nilai",
  prestasi: "Prestasi",
  portofolio: "Portofolio",
  stres: "Stres",
  kesehatan: "Sehat",
  motivasi: "Motivasi",
  relTeman: "Teman",
  relKeluarga: "Keluarga",
  uang: "Uang",
  nadia: "Nadia",
  bima: "Bima",
  buRatna: "Bu Ratna",
};
const namaEfek = (k: string, materiPilihan: boolean) =>
  NAMA_EFEK[k] ?? (materiPilihan ? "Materi" : k);
const baik = (e: { kunci: string; nilai: number }) =>
  e.kunci === "stres" ? e.nilai < 0 : e.nilai > 0;
function formatEfek(e: { kunci: string; nilai: number }): string {
  const t = e.nilai > 0 ? "+" : "−";
  const v = Math.abs(e.nilai);
  if (e.kunci === "uang") return `${t}${Math.max(1, Math.round(v / 1000))}rb`;
  return `${t}${v >= 1 ? Math.round(v) : v.toFixed(1).replace(".", ",")}`;
}

// Perubahan terbesar antara dua keadaan (untuk animasi aksi).
function selisihUtama(a: Stats, b: Stats, energi: number): AdeganAksi["efek"] {
  const daftar: { kunci: string; nilai: number }[] = [
    ...SUBTES.map((k) => ({ kunci: k, nilai: b.subtes[k] - a.subtes[k] })),
    ...(
      [
        "mapel",
        "prestasi",
        "stres",
        "kesehatan",
        "motivasi",
        "relTeman",
        "relKeluarga",
        "uang",
      ] as const
    ).map((k) => ({ kunci: k, nilai: b[k] - a[k] })),
  ];
  const bobot = (e: { kunci: string; nilai: number }) =>
    e.kunci === "uang"
      ? Math.abs(e.nilai) / 5_000
      : e.kunci === "mapel" || e.kunci === "prestasi"
        ? Math.abs(e.nilai) * 4
        : Math.abs(e.nilai);
  const top = daftar
    .filter((e) => bobot(e) >= 0.3)
    .sort((x, y) => bobot(y) - bobot(x))
    .slice(0, 2);
  const out = top.map((e) => ({
    label: namaEfek(e.kunci, false),
    nilai: formatEfek(e),
    baik: baik(e),
  }));
  if (Math.round(energi) !== 0)
    out.push({
      label: "⚡",
      nilai: `${energi > 0 ? "+" : "−"}${Math.abs(Math.round(energi))}`,
      baik: energi > 0,
    });
  return out;
}

// Pesan singkat untuk toast (detailnya tetap ada di ringkasan hari).
function ringkasPesan(t: string): string {
  if (t.startsWith("Kombo"))
    return `🔥 ${t.split(".")[0].replace(" hari ini, pemahamanmu melonjak", "")}`;
  if (t.startsWith("Target minggu ini tercapai"))
    return "🎯 Target minggu ini tercapai!";
  if (t.startsWith("Misi dadakan")) return "⚡ Misi dadakan muncul";
  if (t.startsWith("Misi selesai")) return `✅ ${t.replace(/\.$/, "")}`;
  if (t.startsWith("Sifat")) return `★ ${t.split(".")[0]}`;
  return t;
}

const salin = (s: Stats): Stats => ({ ...s, subtes: { ...s.subtes } });
const EMOJI_KONDISI = {
  normal: "🙂",
  semangat: "🔥",
  lelah: "🥱",
  galau: "🌧️",
  fokus: "🎯",
} as const;

// ---------------------------------------------------------------- layar utama

export function MainLayar({
  sesi,
  onUbah,
  onAkhiriMinggu,
  onJalani,
  onLanjutTunggu,
  onDaftar,
  onMenu,
  onHp,
  onStatistik,
  onToast,
  belumDibaca,
  gaya,
  tutorial,
  onTutorialSelesai,
  adaLapisan = false,
}: {
  sesi: Sesi;
  onUbah: () => void; // setelah giliran/pilih tempat/belanja: simpan & segarkan
  onAkhiriMinggu: () => void;
  onJalani: (r: Aksi[]) => void; // minggu sekaligus (wajib istirahat / lewati)
  onLanjutTunggu: () => void; // setelah UTBK: lompati minggu sampai kejadian berikutnya
  onDaftar: () => void;
  onMenu: () => void;
  onHp: () => void;
  onStatistik: () => void;
  onToast: (t: string) => void;
  belumDibaca: number;
  gaya: { seragam?: string[]; aksesori?: string };
  tutorial: boolean;
  onTutorialSelesai: () => void;
  adaLapisan?: boolean; // laporan/transisi/ponsel sedang terbuka di atas layar ini
}) {
  const pengaturan = usePengaturan();
  const p = sesi.pemain;
  const s = p.stats;
  const h = sesi.harian;
  const w = sesi.minggu;
  const cfg = sesi.cfg;
  const [pilihSubtes, setPilihSubtes] = useState<DefOpsi | null>(null);
  const [sheet, setSheet] = useState<null | "koperasi" | "detail" | "otomatis">(
    null,
  );
  const [oto, setOto] = useState<GayaOto | null>(null);
  const otoAwal = useRef<{ hari: number; minggu: number; misi: boolean }>({
    hari: 0,
    minggu: 0,
    misi: false,
  });
  const [ringkasDilihat, setRingkasDilihat] = useState<
    RingkasanHari | undefined
  >(h.catatanSebelum);
  const [langkah, setLangkah] = useState(0);
  const [adegan, setAdegan] = useState<AdeganAksi | null>(null);
  const [naikTerakhir, setNaikTerakhir] = useState<Subtes[]>([]);
  const [hasilKilat, setHasilKilat] = useState<{
    q: Soal;
    pilih: number;
    benar: boolean;
  } | null>(null);
  const [introAmnesia, setIntroAmnesia] = useState(
    () =>
      sesi.mode === "sebulan" &&
      !!p.flags.amnesia &&
      !sesi.log.some((l) => l.t === "g" || l.t === "w" || l.t === "m"),
  );
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mundurDitutup, setMundurDitutup] = useState<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const butuh = sesi.butuhPilihan();
  const paksa = sesi.mingguPaksa;
  const agenda = agendaBerikut(w);
  const d = dUTBK(p, cfg, w, Math.min(h.hari, 6));
  const opsi = sesi.opsiGiliran();
  const fase = h.selesaiMinggu ? "malam" : faseDari(h.giliran);
  const sekolah = hariSekolah(p, cfg, w, h.hari);
  const tm = ketimpangan(p);
  const kondisi = KONDISI[p.kondisi ?? "normal"];
  const sibuk = adegan !== null;
  const kilat = !sibuk && !hasilKilat ? h.soalKilat : undefined;
  const ringkas =
    !sibuk &&
    !h.soalKilat &&
    !hasilKilat &&
    h.catatanSebelum &&
    h.catatanSebelum !== ringkasDilihat
      ? h.catatanSebelum
      : null;
  const tut =
    tutorial &&
    w <= sesi.mingguMulai + 2 &&
    !paksa &&
    !ringkas &&
    !sibuk &&
    !introAmnesia &&
    !h.soalKilat &&
    !hasilKilat
      ? LANGKAH_TUTORIAL[langkah]
      : null;
  const sorot = (t: string) =>
    tut?.target === t ? "anim-sorot ring-4 ring-koral" : "";
  const poseDiam: PoseKarakter =
    paksa || h.energi < 25 || s.stres > 75 || s.kesehatan < 30
      ? "lelah"
      : p.kondisi === "semangat" || s.motivasi > 75
        ? "semangat"
        : p.kondisi === "fokus"
          ? "senang"
          : "biasa";

  // hitung mundur sinematik: muncul sekali di awal minggu yang melewati D-100, D-60, D-30, D-7
  const dAwal = dUTBK(p, cfg, w, 0);
  const mundur =
    !paksa &&
    !sesi.masaTunggu &&
    h.hari === 0 &&
    h.giliran === 0 &&
    w !== sesi.mingguMulai &&
    !introAmnesia &&
    !tut &&
    !adaLapisan &&
    !sibuk
      ? [100, 60, 30, 7].find(
          (t) =>
            dAwal >= t &&
            dAwal - 7 < t &&
            !sesi.momenMundur.has(t) &&
            mundurDitutup !== t,
        )
      : undefined;

  // jejak perjalanan yang terlihat: kamar & wajah karakter
  const rata = rataSubtes(s);
  const kamar = {
    buku: rata < 170 ? 0 : rata < 230 ? 1 : rata < 300 ? 2 : 3,
    piala: s.prestasi >= 5,
    sertifikat: s.prestasi >= 10,
    fotoNadia: p.relasi.nadia >= 70,
    catatan: d <= 60 ? `D-${d}` : "PTN!",
  };
  const wajah = {
    kantung: h.utangTidur > 0 || s.stres >= 70,
    kacamata: h.akademikTotal >= 80,
  };

  // animasi singkat: karakter mengerjakan aksi, waktu berjalan, efek melayang
  const mainkan = (a: Omit<AdeganAksi, "durasi">, durasi: number) => {
    const kurangiGerak =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!pengaturan.animasi || kurangiGerak || durasi <= 0) return;
    setAdegan({ ...a, durasi });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdegan(null), durasi);
  };

  const jalankan = (fn: () => string | void): boolean => {
    try {
      const pesan = fn();
      if (pesan) onToast(pesan);
      onUbah();
      return true;
    } catch (e) {
      onToast(e instanceof Error ? e.message : "Tidak bisa dilakukan");
      onUbah();
      return false;
    }
  };

  const pilih = (o: DefOpsi, sub?: Subtes) => {
    if (sibuk) return;
    bunyi("klik");
    setPilihSubtes(null);
    const sebelum = salin(s);
    const energiAwal = h.energi;
    const subtes = sub ?? subtesGiliran(o, p, sesi.seed, w);
    // perubahan energi dihitung sebelum aksi (pingsan memotong energi sampai 0)
    const dEnergi = Math.max(
      -energiAwal,
      Math.min(
        100 - energiAwal,
        pratinjauOpsi(p, cfg, w, o, subtes, sesi.seed).energi,
      ),
    );
    const teks = `${o.label}${subtes && o.subtes !== "jadwal" && ["belajar", "bimbel", "kelompok"].includes(o.aksi) ? ` · ${subtes}` : ""}`;
    let pingsan = false;
    let aha = false;
    let penting: string | undefined;
    const ok = jalankan(() => {
      const nCatatan = h.catatanHari.length;
      const r = sesi.jalankanGiliran(o.id, sub);
      pingsan = r.pingsan;
      // catatan baru dari giliran ini (bila hari berganti, catatannya ada di ringkasan hari)
      const baru = r.hariSelesai
        ? (h.catatanSebelum?.catatan.slice(nCatatan) ?? [])
        : h.catatanHari.slice(nCatatan);
      aha = baru.some((x) => x.startsWith("Momen Aha"));
      penting = baru.find((x) =>
        /^(Momen Aha|Kombo|Misi selesai|Misi dadakan|Target minggu ini tercapai|Sifat)/.test(
          x,
        ),
      );
      if (penting && !r.hariSelesai) return ringkasPesan(penting);
    });
    if (!ok) return;
    if (penting && !pingsan) {
      bunyi(
        aha
          ? "meriah"
          : /^(Kombo|Misi selesai)/.test(penting)
            ? "koin"
            : /^Target/.test(penting)
              ? "sukses"
              : "notif",
      );
      getar(40);
    }
    setNaikTerakhir(
      SUBTES.filter(
        (k) => sesi.pemain.stats.subtes[k] - sebelum.subtes[k] >= 0.05,
      ),
    );
    if (pingsan) {
      bunyi("gagal");
      getar([90, 60, 90]);
    }
    mainkan(
      {
        ikon: pingsan ? "😵" : aha ? "💡" : ikonOpsi(o),
        teks: pingsan ? "Pingsan kelelahan" : aha ? `Momen Aha! ${teks}` : teks,
        pose: pingsan ? "lelah" : poseAksi(o),
        efek: selisihUtama(sebelum, sesi.pemain.stats, dEnergi),
        jenis: "aksi",
        tokoh: pingsan ? undefined : o.tokoh,
        dialog: pingsan ? undefined : o.dialog,
      },
      DURASI_AKSI,
    );
  };

  const pergi = (t: TempatId) => {
    if (sibuk) return;
    bunyi("klik");
    const ok = jalankan(() => sesi.pilihTempat(t));
    if (ok && t !== h.tempat)
      mainkan(
        {
          ikon: "🚶",
          teks: `Menuju ${TEMPAT[t].nama.toLowerCase()}`,
          pose: "biasa",
          efek: [],
          jenis: "jalan",
        },
        DURASI_JALAN,
      );
  };

  // ---------------------------------------------------------- jalani hari ini otomatis
  const hentikanOto = (alasan?: string) => {
    setOto(null);
    if (alasan) onToast(alasan);
  };
  const aksiOtoRef = useRef({ pilih, pergi, hentikanOto });
  useEffect(() => {
    aksiOtoRef.current = { pilih, pergi, hentikanOto };
  });
  useEffect(() => {
    if (!oto) return;
    const a = otoAwal.current;
    const { pilih: pilihOto, pergi: pergiOto, hentikanOto: stop } =
      aksiOtoRef.current;
    if (sesi.selesai || paksa || sesi.masaTunggu || h.selesaiMinggu)
      return stop("Otomatis berhenti: hari selesai.");
    if (h.hari !== a.hari || w !== a.minggu)
      return stop("Otomatis berhenti: hari berganti.");
    if (h.soalKilat)
      return stop("⚡ Ada soal kilat untukmu. Otomatis berhenti.");
    if (h.misi && !a.misi)
      return stop("Misi dadakan muncul. Otomatis berhenti.");
    if (sibuk || ringkas || hasilKilat || adaLapisan || sheet) return;
    const t = setTimeout(
      () => {
        if (h.pilihTempat) pergiOto(pilihTempatOto(sesi, oto));
        else {
          const r = pilihOpsiOto(sesi, oto);
          if (!r) stop("Tidak ada aksi yang bisa dipilih otomatis.");
          else pilihOto(r.o, r.sub);
        }
      },
      pengaturan.animasi ? 300 : 120,
    );
    return () => clearTimeout(t);
  }, [
    oto,
    sesi,
    sesi.selesai,
    sesi.masaTunggu,
    paksa,
    h.selesaiMinggu,
    h.hari,
    h.giliran,
    h.pilihTempat,
    h.soalKilat,
    h.misi,
    w,
    sibuk,
    ringkas,
    hasilKilat,
    adaLapisan,
    sheet,
    pengaturan.animasi,
  ]);

  const judulTempat = (): string => {
    if (h.selesaiMinggu) return "Minggu ini selesai";
    if (h.pilihTempat)
      return `${TEMPAT[h.tempat].nama} · ${labelFase(p, cfg, w, h.hari, h.giliran)}`;
    if (h.tempat === "kelas" && fase === "pagi" && sekolah) {
      if (h.giliran === GILIRAN_ISTIRAHAT_SEKOLAH)
        return "Sekolah · jam istirahat";
      return `Kelas · ${jamPelajaran(p, sesi.seed, w, h.hari, h.giliran).nama}`;
    }
    return `${TEMPAT[h.tempat].nama} · ${labelFase(p, cfg, w, h.hari, h.giliran)}`;
  };

  // ------------------------------------------------------------- area pilihan (fokus utama)
  let pilihan: React.ReactNode;
  if (sesi.masaTunggu && !paksa) {
    const sudah = sesi.sudahDaftar();
    pilihan = (
      <div className="kartu p-4">
        <p className="font-display text-lg font-extrabold">
          ⏳ Menunggu pengumuman
        </p>
        <p className="mt-1 text-sm font-semibold text-redup">
          UTBK sudah lewat. Hari-hari berjalan santai di rumah sampai kejadian
          penting berikutnya{agenda ? `: ${agenda.nama}` : ""}.
        </p>
        {butuh.length > 0 && !sudah ? (
          <button
            type="button"
            className="tombol mt-3 w-full"
            onClick={onDaftar}
          >
            Isi pendaftaran {butuh.join(" & ")}
          </button>
        ) : (
          <button
            type="button"
            className="tombol mt-3 w-full"
            onClick={onLanjutTunggu}
          >
            {agenda ? `Lanjut ke ${agenda.nama}` : "Lanjut"}
          </button>
        )}
      </div>
    );
  } else if (paksa) {
    pilihan = (
      <div className="kartu p-4">
        <p className="font-display text-xl font-extrabold">
          {p.burnoutSisa > 0 ? "😵 Burnout" : "🤒 Sakit"}
        </p>
        <p className="mt-1 text-sm font-semibold text-redup">
          Minggu ini wajib istirahat di rumah.
        </p>
        {butuh.length > 0 && !sesi.sudahDaftar() ? (
          <button
            type="button"
            className="tombol mt-3 w-full"
            onClick={onDaftar}
          >
            Isi pendaftaran {butuh.join(" & ")} dulu
          </button>
        ) : (
          <button
            type="button"
            className="tombol mt-3 w-full"
            onClick={() =>
              onJalani([
                { id: "istirahat" },
                { id: "istirahat" },
                { id: "istirahat" },
              ])
            }
          >
            Istirahat seminggu
          </button>
        )}
      </div>
    );
  } else if (h.selesaiMinggu) {
    pilihan = (
      <div className="kartu p-4">
        <p className="font-display text-lg font-extrabold">
          {butuh.length
            ? `📝 Pendaftaran ${butuh.join(" & ")}`
            : sesi.butuhHariH
              ? "📝 Hari H UTBK"
              : `✅ Minggu ${w} selesai`}
        </p>
        <p className="mt-1 text-sm font-semibold text-redup">
          {butuh.length
            ? "Isi pendaftaran dulu, lalu minggu ditutup."
            : sesi.butuhHariH
              ? "Hari ini kamu sendiri yang mengerjakan soalnya. Jawabanmu menentukan 30% skor."
              : "Lihat laporan, peristiwa, dan hadiah target."}
        </p>
        <button
          type="button"
          className="tombol mt-3 w-full"
          onClick={butuh.length ? onDaftar : onAkhiriMinggu}
        >
          {butuh.length
            ? `Isi pendaftaran ${butuh.join(" & ")}`
            : sesi.butuhHariH
              ? "Masuk ruang ujian"
              : "Tutup minggu"}
        </button>
      </div>
    );
  } else if (h.pilihTempat) {
    const faseKota = faseDari(h.giliran);
    const lok = lokasiTokoh(p, cfg, sesi.seed, w, h.hari, faseKota);
    pilihan = (
      <KotaSiswa
        tersedia={sesi.tempatPilihan()}
        sekarang={h.tempat}
        fase={faseKota}
        minggu={w}
        tryout={cfg.mingguTryout.includes(w)}
        cuaca={cuacaHari(sesi.seed, w, h.hari)}
        uang={s.uang}
        tokoh={(Object.keys(lok) as ("nadia" | "bima")[]).map((k) => ({
          siapa: k,
          tempat: lok[k]!.tempat,
        }))}
        sibuk={sibuk}
        label={labelFase(p, cfg, w, h.hari, h.giliran)}
        onPilih={pergi}
      />
    );
  } else {
    pilihan = (
      <div aria-label={`Aksi di ${TEMPAT[h.tempat].nama}`}>
        <p className="mb-1.5 text-xs font-extrabold tracking-wider text-redup">
          PILIH SATU
        </p>
        <div
          id="opsi"
          className={`grid grid-cols-2 gap-2 transition-opacity ${sibuk ? "pointer-events-none opacity-50" : ""}`}
        >
          {opsi.map((o) => {
            const alasan = alasanOpsi(p, cfg, w, o);
            const sub = subtesGiliran(o, p, sesi.seed, w);
            const pr = pratinjauOpsi(p, cfg, w, o, sub, sesi.seed);
            const efek = pr.efek.slice(0, 2);
            const belajar = ["belajar", "bimbel", "kelompok"].includes(o.aksi);
            const kombo =
              sub && belajar && o.subtes !== "pilih" ? (h.kombo[sub] ?? 0) : 0;
            const suf =
              o.subtes &&
              o.subtes !== "pilih" &&
              o.subtes !== "jadwal" &&
              belajar
                ? sub
                : "";
            return (
              <button
                key={o.id}
                type="button"
                disabled={!!alasan || sibuk}
                onClick={() =>
                  o.subtes === "pilih" ? setPilihSubtes(o) : pilih(o)
                }
                title={o.ket}
                className={`anim-pop relative flex min-h-[5.5rem] flex-col justify-between gap-1 rounded-2xl border-[3px] border-navy py-2 pl-4 pr-2.5 text-left shadow-[3px_3px_0_var(--color-navy)] transition active:translate-y-[2px] active:shadow-none disabled:opacity-45 disabled:shadow-none ${pr.habis ? "bg-koral-muda" : o.tokoh ? "bg-ungu-muda" : "bg-white"}`}
              >
                {/* garis warna = jenis aksi (belajar, pulih, uang, ...) agar mudah dipindai */}
                <span
                  className="absolute bottom-2 left-1.5 top-2 w-1 rounded-full"
                  style={{ background: WARNA_AKSI[o.aksi] }}
                  aria-hidden
                />
                {kombo > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 rounded-full border-2 border-navy bg-ungu px-1.5 text-[10px] font-extrabold text-white">
                    Kombo {kombo}/3
                  </span>
                )}
                <span className="flex items-start gap-1.5">
                  {o.tokoh ? (
                    <Avatar siapa={o.tokoh} kecil />
                  ) : (
                    <span className="text-lg leading-none" aria-hidden>
                      {ikonOpsi(o)}
                    </span>
                  )}
                  <span className="text-sm font-extrabold leading-snug">
                    {o.label}
                    {suf && (
                      <span className="ml-1 inline-block rounded-md bg-navy px-1 align-[1px] text-[10px] font-extrabold leading-4 text-white">
                        {suf}
                      </span>
                    )}
                  </span>
                </span>
                <span className="flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] font-bold leading-tight">
                  {alasan ? (
                    <span className="text-koral">{alasan}</span>
                  ) : (
                    <>
                      {efek.map((e) => (
                        <span
                          key={e.kunci}
                          className={baik(e) ? "text-tosca-tua" : "text-koral"}
                        >
                          {namaEfek(e.kunci, o.subtes === "pilih")}{" "}
                          {formatEfek(e)}
                        </span>
                      ))}
                      <span
                        className={
                          pr.energi > 0
                            ? "text-tosca-tua"
                            : pr.habis
                              ? "text-koral"
                              : "text-redup"
                        }
                      >
                        ⚡{pr.energi > 0 ? "+" : "−"}
                        {Math.abs(pr.energi)}
                        {pr.pingsan
                          ? " pingsan!"
                          : pr.habis
                            ? " habis, tidur"
                            : ""}
                      </span>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const bisaAlat = !paksa && !h.selesaiMinggu && !sesi.masaTunggu;

  return (
    <main
      className="mx-auto flex min-h-dvh max-w-md flex-col gap-2.5 px-4 pb-24 pt-4"
    >
      {/* kepala: satu baris */}
      <header className="flex items-center gap-2">
        <button
          type="button"
          onClick={onMenu}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-navy font-extrabold text-kuning"
          aria-label="Simpan dan kembali ke beranda"
        >
          ☰
        </button>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-display text-base font-extrabold">
            {labelHari(p, cfg, w, Math.min(h.hari, 6))} · {labelBulan(w)}
          </p>
          <p className="truncate text-xs font-bold text-redup">
            Minggu {w}/{cfg.totalMinggu}
            {d > 0 ? ` · D-${d} UTBK` : d === 0 ? " · Hari-H UTBK" : ""}
            {sesi.mode === "sebulan" ? " · mode sebulan" : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={onStatistik}
          className="grid size-10 shrink-0 place-items-center rounded-full border-[3px] border-navy bg-white"
          aria-label="Statistik"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onHp}
          className="relative grid size-10 shrink-0 place-items-center rounded-full border-[3px] border-navy bg-white"
          aria-label={`Buka ponsel${belumDibaca ? `, ${belumDibaca} pesan baru` : ""}`}
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            aria-hidden
          >
            <rect x="6" y="2" width="12" height="20" rx="3" />
            <path d="M11 18h2" />
          </svg>
          {belumDibaca > 0 && (
            <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full border-2 border-navy bg-koral px-1 text-[11px] font-extrabold">
              {belumDibaca}
            </span>
          )}
        </button>
      </header>

      {/* agenda penting saja: minggu ini atau minggu depan */}
      {agenda && agenda.minggu - w <= 1 && (
        <p className="rounded-full border-2 border-navy bg-koral px-3 py-1 text-center text-xs font-extrabold">
          {agenda.minggu === w
            ? `📌 Minggu ini: ${agenda.nama}`
            : `📌 Minggu depan: ${agenda.nama}`}
        </p>
      )}

      {/* panggung: waktu, tempat, karakter */}
      <div id="panggung" className={`rounded-3xl ${sorot("panggung")}`}>
        <Panggung
          fase={fase}
          giliran={h.selesaiMinggu ? 8 : h.giliran}
          tempat={paksa || sesi.masaTunggu ? "rumah" : h.tempat}
          judul={
            paksa
              ? "Rumah · istirahat"
              : sesi.masaTunggu
                ? "Rumah · menunggu pengumuman"
                : judulTempat()
          }
          poseDiam={poseDiam}
          kamar={kamar}
          wajah={wajah}
          emosi={EMOJI_KONDISI[p.kondisi ?? "normal"]}
          adegan={adegan}
          gaya={gaya}
          selesaiHari={h.selesaiMinggu}
          sisa={
            paksa || sesi.masaTunggu || h.selesaiMinggu
              ? undefined
              : 8 - h.giliran
          }
          cuaca={
            paksa || sesi.masaTunggu
              ? undefined
              : cuacaHari(sesi.seed, w, h.hari)
          }
        />
      </div>

      {/* 4 status inti */}
      <div className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] items-stretch gap-1.5">
        <Meter ikon="⚡" label="Energi" nilai={h.energi} />
        <Meter ikon="😣" label="Stres" nilai={s.stres} buruk />
        <Meter ikon="❤️" label="Kesehatan" nilai={s.kesehatan} />
        <Meter ikon="🔥" label="Motivasi" nilai={s.motivasi} />
        <div
          className="grid place-items-center rounded-2xl border-2 border-navy bg-white px-2 text-xs font-extrabold tabular-nums"
          title="Uang"
        >
          {s.uang >= 1_000_000
            ? `${(s.uang / 1_000_000).toFixed(1).replace(".", ",")}jt`
            : `${Math.round(s.uang / 1000)}rb`}
        </div>
      </div>

      {/* nilai UTBK: satu baris ringkas */}
      <NilaiUTBK
        sesi={sesi}
        naik={naikTerakhir}
        onBuka={() => setSheet("detail")}
      />

      {/* target & misi: satu baris masing-masing */}
      {!paksa && (h.target || h.misi) && (
        <div
          id="target"
          className={`flex flex-col gap-1.5 rounded-2xl ${sorot("target")}`}
        >
          {h.target && (
            <div
              className={`flex items-center gap-2 rounded-2xl border-2 border-navy px-3 py-1.5 ${h.target.selesai ? "bg-tosca-muda" : "bg-white"}`}
            >
              <span aria-hidden>🎯</span>
              <span className="min-w-0 flex-1 truncate text-xs font-extrabold">
                {teksTarget(h.target)}
              </span>
              {h.target.selesai ? (
                <span className="shrink-0 text-xs font-extrabold">✓</span>
              ) : h.target.jenis === "stres" ? (
                <span className="shrink-0 text-xs font-bold text-redup">
                  sekarang {Math.round(s.stres)}
                </span>
              ) : (
                <span
                  className="h-1.5 w-14 shrink-0 overflow-hidden rounded-full bg-abu"
                  title={`${Math.floor(h.target.progres * 10) / 10}/${h.target.butuh}`}
                >
                  <span
                    className="block h-full rounded-full bg-tosca"
                    style={{
                      width: `${Math.min(100, (h.target.progres / h.target.butuh) * 100)}%`,
                    }}
                  />
                </span>
              )}
              {h.streakTarget > 0 && (
                <span className="shrink-0 rounded-full bg-navy px-1.5 text-[10px] font-extrabold text-kuning">
                  ×{h.streakTarget}
                </span>
              )}
            </div>
          )}
          {h.misi && (
            <div className="anim-pop flex items-center gap-2 rounded-2xl border-2 border-navy bg-kuning-muda px-3 py-1.5">
              <span aria-hidden>⚡</span>
              <span className="min-w-0 flex-1 text-xs font-extrabold">
                {teksMisi(h.misi)}{" "}
                <span className="font-bold text-redup">
                  ({h.misi.progres}/{h.misi.butuh})
                </span>
              </span>
              <span className="shrink-0 text-[10px] font-bold text-redup">
                {teksHadiahMisi(h.misi)}
              </span>
            </div>
          )}
        </div>
      )}

      {/* pilihan: fokus utama */}
      <section id="aksi" className={`rounded-3xl ${sorot("aksi")}`}>
        {pilihan}
      </section>

      {bisaAlat &&
        (oto ? (
          <div
            className="flex items-center justify-between gap-2 rounded-2xl border-[3px] border-navy bg-tosca-muda px-3 py-2"
            role="status"
          >
            <span className="text-sm font-extrabold">
              ⏩ Otomatis: {GAYA_OTO[oto].nama}
            </span>
            <button
              type="button"
              className="rounded-full border-2 border-navy bg-white px-3 py-1 text-xs font-extrabold"
              onClick={() => hentikanOto()}
            >
              Hentikan
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="w-full rounded-2xl border-2 border-dashed border-navy/50 px-3 py-2 text-sm font-bold text-navy/80 disabled:opacity-40"
            disabled={sibuk || !!h.soalKilat}
            onClick={() => setSheet("otomatis")}
          >
            ⏩ Jalani sisa hari ini otomatis
          </button>
        ))}

      {/* alat: acak, koperasi, detail */}
      <div
        id="detail"
        className={`grid ${bisaAlat ? "grid-cols-3" : "grid-cols-1"} gap-2 rounded-2xl ${sorot("detail")}`}
      >
        {bisaAlat && (
          <>
            <button
              type="button"
              className="tombol-sekunder min-h-11 px-2 text-sm"
              disabled={!bisaAlat || h.pilihTempat || h.tiket <= 0 || sibuk}
              onClick={() => jalankan(() => sesi.acakUlang())}
            >
              🎲 Acak {h.tiket}/{MAKS_TIKET}
            </button>
            <button
              type="button"
              className="tombol-sekunder min-h-11 px-2 text-sm"
              disabled={!bisaAlat || sibuk}
              onClick={() => setSheet("koperasi")}
            >
              🛒 Koperasi
            </button>
          </>
        )}
        <button
          type="button"
          className="tombol-sekunder relative min-h-11 px-2 text-sm"
          onClick={() => setSheet("detail")}
        >
          📋 Detail
          {(h.sifat.length > 0 || tm.aktif) && (
            <span
              className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-navy bg-koral"
              aria-hidden
            />
          )}
        </button>
      </div>

      {/* ---------------------------------------------------------- sheet: pilih materi */}
      {pilihSubtes && (
        <Sheet label="Pilih materi" onTutup={() => setPilihSubtes(null)}>
          <JudulSheet
            judul={`${pilihSubtes.label}: materi apa?`}
            onTutup={() => setPilihSubtes(null)}
            label="Batal"
          />
          <div className="mt-3 grid grid-cols-2 gap-2">
            {SUBTES.map((k) => {
              const pr = pratinjauOpsi(p, cfg, w, pilihSubtes, k, sesi.seed);
              const naik = pr.efek.find((e) => e.kunci === k)?.nilai ?? 0;
              const kombo = h.kombo[k] ?? 0;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => pilih(pilihSubtes, k)}
                  className="min-h-14 rounded-xl border-2 border-navy bg-abu px-3 py-1.5 text-left text-sm font-bold"
                >
                  {k} · {SUBTES_PENDEK[k]}
                  <span className="block text-xs text-redup">
                    {bulat(s.subtes[k])}{" "}
                    <span className="text-tosca-tua">
                      +{naik.toFixed(1).replace(".", ",")}
                    </span>
                    {kombo > 0 ? ` · kombo ${kombo}/3` : ""}
                    {tm.aktif && k === tm.kuat ? " · timpang" : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </Sheet>
      )}

      {/* ---------------------------------------------------------- sheet: koperasi */}
      {sheet === "koperasi" && (
        <Sheet label="Koperasi" onTutup={() => setSheet(null)}>
          <JudulSheet judul="🛒 Koperasi" onTutup={() => setSheet(null)} />
          <p className="mt-1 text-sm font-semibold text-redup">
            Saldo {rupiah(s.uang)} · stok baru tiap minggu. Beli alat yang sama
            di tier sama untuk menaikkan tier.
          </p>
          {h.koperasi.length === 0 && (
            <p className="mt-3 rounded-xl bg-abu p-3 text-sm font-bold">
              Stok minggu ini habis.
            </p>
          )}
          <ul className="mt-3 flex flex-col gap-2">
            {h.koperasi.map((st, i) => {
              const b = BARANG[st.id];
              const harga = hargaStok(st, p);
              const sama =
                b.alat &&
                h.tas.some((a) => a.id === st.id && a.subtes === st.subtes);
              const penuh = b.alat && !sama && h.tas.length >= MAKS_TAS;
              return (
                <li
                  key={`${st.id}-${i}`}
                  className="flex items-center gap-3 rounded-2xl border-[3px] border-navy p-2.5"
                >
                  <span className="text-2xl" aria-hidden>
                    {b.ikon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-extrabold">
                      {namaStok(st)}
                    </span>
                    <span className="block text-xs font-semibold text-redup">
                      {b.alat
                        ? ketAlat({
                            id: st.id,
                            subtes: st.subtes,
                            tier: st.tier ?? 1,
                          })
                        : b.ket}
                      {sama ? " · bisa digabung" : ""}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="tombol min-h-10 shrink-0 px-3 text-sm"
                    disabled={harga > s.uang || penuh}
                    onClick={() => jalankan(() => sesi.beli(i))}
                  >
                    {penuh ? "Tas penuh" : rupiah(harga)}
                  </button>
                </li>
              );
            })}
          </ul>
          <h3 className="mt-4 font-display text-lg font-extrabold">
            🎒 Tas ({h.tas.length}/{MAKS_TAS})
          </h3>
          {h.tas.length === 0 ? (
            <p className="text-sm font-semibold text-redup">
              Belum ada alat tulis terpasang.
            </p>
          ) : (
            <ul className="mt-1 flex flex-col gap-1.5">
              {h.tas.map((a, i) => (
                <li
                  key={`${a.id}-${a.subtes}-${i}`}
                  className="flex items-center gap-2 rounded-xl bg-abu px-3 py-2 text-sm font-bold"
                >
                  <span aria-hidden>{BARANG[a.id].ikon}</span>
                  <span className="flex-1">
                    {namaStok(a)}{" "}
                    <span className="font-semibold text-redup">
                      · {ketAlat(a)}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="text-xs font-extrabold text-koral underline"
                    onClick={() => jalankan(() => sesi.lepas(i))}
                  >
                    Lepas
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      )}

      {/* ---------------------------------------------------------- sheet: detail */}
      {sheet === "otomatis" && (
        <Sheet label="Jalani otomatis" onTutup={() => setSheet(null)}>
          <JudulSheet
            judul="⏩ Jalani sisa hari ini"
            onTutup={() => setSheet(null)}
          />
          <p className="mt-1 text-sm font-semibold text-redup">
            Aksi & tempat dipilih sesuai gayamu. Berhenti sendiri saat hari
            berganti, ada soal kilat, misi dadakan, atau kamu menekan Hentikan.
          </p>
          <div className="mt-3 flex flex-col gap-2">
            {(Object.keys(GAYA_OTO) as GayaOto[]).map((g) => (
              <button
                key={g}
                type="button"
                className="rounded-2xl border-[3px] border-navy bg-white px-4 py-3 text-left shadow-[3px_3px_0_var(--color-navy)] active:translate-y-[2px] active:shadow-none"
                onClick={() => {
                  otoAwal.current = { hari: h.hari, minggu: w, misi: !!h.misi };
                  setSheet(null);
                  setOto(g);
                }}
              >
                <span className="block font-extrabold">{GAYA_OTO[g].nama}</span>
                <span className="block text-sm font-semibold text-redup">
                  {GAYA_OTO[g].ket}
                </span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {sheet === "detail" && (
        <SheetDetail sesi={sesi} onTutup={() => setSheet(null)} />
      )}

      {/* ---------------------------------------------------------- hitung mundur sinematik */}
      {mundur !== undefined && (
        <div
          className="fixed inset-0 z-[46] flex flex-col items-center justify-center gap-3 bg-navy px-6 text-center text-white"
          role="dialog"
          aria-modal="true"
          aria-labelledby="judul-mundur"
        >
          <p className="anim-pop text-sm font-extrabold tracking-[0.3em] text-kuning">
            HITUNG MUNDUR UTBK
          </p>
          <h2
            id="judul-mundur"
            className="anim-stamp font-display text-8xl font-extrabold leading-none"
            style={{ textShadow: "5px 5px 0 #FF6B57" }}
          >
            D-{dAwal}
          </h2>
          <div className="anim-bob">
            <Karakter
              pose="semangat"
              seragam={gaya.seragam}
              aksesori={gaya.aksesori}
              wajah={wajah}
              className="h-40 w-32"
            />
          </div>
          <p className="max-w-xs font-semibold text-white/90">
            {
              {
                100: "Sekitar seratus hari lagi. Masih cukup waktu untuk mengejar yang tertinggal.",
                60: "Sekitar dua bulan lagi. Saatnya rutin latihan soal dan menambal subtes terlemah.",
                30: "Sebulan lagi. Fokus, jaga tidur, jangan memaksakan diri.",
                7: "Tinggal sekitar seminggu. Ulang yang sudah dikuasai, cek lokasi ujian, istirahat cukup.",
              }[mundur]
            }
          </p>
          <p className="rounded-full bg-white/10 px-3 py-1 text-sm font-bold">
            Subtes terlemahmu sekarang:{" "}
            {
              [...SUBTES].sort(
                (a, b) => p.stats.subtes[a] - p.stats.subtes[b],
              )[0]
            }
          </p>
          <button
            type="button"
            className="tombol mt-2 bg-kuning text-navy"
            onClick={() => {
              sesi.momenMundur.add(mundur);
              setMundurDitutup(mundur);
            }}
          >
            Siap!
          </button>
        </div>
      )}

      {/* ---------------------------------------------------------- sheet: soal kilat */}
      {kilat && (
        <Sheet label="Soal kilat">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold tracking-wider text-koral">
                ⚡ SOAL KILAT · {kilat.subtes}{" "}
                {SUBTES_PENDEK[kilat.subtes].toUpperCase()}
              </p>
              <p className="mt-0.5 text-xs font-bold text-redup">
                Jawab benar: {kilat.subtes} naik lebih banyak.
              </p>
            </div>
            <button
              type="button"
              className="shrink-0 rounded-full border-2 border-navy px-3 py-1 text-xs font-extrabold"
              onClick={() => jalankan(() => void sesi.jawabKilat(null))}
            >
              Lewati
            </button>
          </div>
          <p className="mt-3 whitespace-pre-line text-[15px] font-semibold leading-snug">
            {kilat.teks}
          </p>
          <div className="mt-3 flex flex-col gap-2">
            {kilat.opsi.map((t, i) => (
              <button
                key={i}
                type="button"
                className="flex items-center rounded-2xl border-[3px] border-navy bg-white px-3 py-2 text-left text-sm font-bold leading-snug shadow-[3px_3px_0_var(--color-navy)] active:translate-y-[2px] active:shadow-none"
                onClick={() => {
                  const q = kilat;
                  let benar: boolean | null = null;
                  if (!jalankan(() => void (benar = sesi.jawabKilat(i))))
                    return;
                  bunyi(benar ? "sukses" : "gagal");
                  getar(benar ? 40 : [30, 40, 30]);
                  setHasilKilat({ q, pilih: i, benar: !!benar });
                }}
              >
                <span className="mr-2 inline-grid size-6 shrink-0 place-items-center rounded-full bg-abu text-xs font-extrabold">
                  {"ABCD"[i]}
                </span>
                <span>{t}</span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {hasilKilat && (
        <Sheet label="Hasil soal kilat">
          <p
            className={`font-display text-2xl font-extrabold ${hasilKilat.benar ? "text-tosca-tua" : "text-koral"}`}
          >
            {hasilKilat.benar ? "✅ Benar!" : "❌ Belum tepat"}
          </p>
          <p className="mt-1 text-sm font-bold text-redup">
            {hasilKilat.benar
              ? `${hasilKilat.q.subtes} naik lebih banyak dari biasanya.`
              : `Pembahasan tetap menambah sedikit pemahaman ${hasilKilat.q.subtes}.`}
          </p>
          <ul className="mt-3 flex flex-col gap-1.5">
            {hasilKilat.q.opsi.map((t, i) =>
              i === hasilKilat.q.kunci || i === hasilKilat.pilih ? (
                <li
                  key={i}
                  className={`rounded-xl px-3 py-2 text-sm font-bold ${i === hasilKilat.q.kunci ? "bg-tosca-muda" : "bg-koral-muda"}`}
                >
                  {i === hasilKilat.q.kunci ? "✓" : "✗"} {"ABCD"[i]}. {t}
                </li>
              ) : null,
            )}
          </ul>
          {hasilKilat.q.bahas && (
            <p className="mt-3 rounded-2xl bg-kuning-muda p-3 text-sm font-semibold leading-snug">
              💡 {hasilKilat.q.bahas}
            </p>
          )}
          <button
            type="button"
            className="tombol mt-4 w-full"
            onClick={() => setHasilKilat(null)}
          >
            Lanjut
          </button>
        </Sheet>
      )}

      {/* ---------------------------------------------------------- sheet: hari selesai */}
      {ringkas && (
        <Sheet label="Hari selesai">
          <p className="text-sm font-bold text-redup">
            Minggu {w} · {labelBulan(w)}
          </p>
          <h2 className="font-display text-2xl font-extrabold">
            🌙 {ringkas.label} selesai
          </h2>
          <RingkasIsi r={ringkas} />
          <p className="mt-3 rounded-2xl bg-abu p-3 text-sm font-semibold">
            {ringkas.pingsan ? "😵 Kamu pingsan hari ini. " : ""}
            Tidur memulihkan energi: ⚡{Math.round(
              ringkas.energiSebelumTidur,
            )}{" "}
            → ⚡{Math.round(ringkas.energi)}
          </p>
          <button
            type="button"
            className="tombol mt-4 w-full"
            onClick={() => {
              setRingkasDilihat(h.catatanSebelum);
              if (h.selesaiMinggu && !paksa)
                (butuh.length ? onDaftar : onAkhiriMinggu)();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            {h.selesaiMinggu
              ? butuh.length
                ? `Isi pendaftaran ${butuh.join(" & ")}`
                : sesi.butuhHariH
                  ? "Masuk ruang ujian"
                  : "Tutup minggu"
              : `☀️ Lanjut: ${labelHari(p, cfg, w, h.hari)}`}
          </button>
        </Sheet>
      )}

      {/* ---------------------------------------------------------- pembuka mode sebulan */}
      {introAmnesia && (
        <Sheet label="D-30: amnesia">
          <p className="text-sm font-bold text-redup">
            Mode sebulan · D-{Math.max(0, d)}
          </p>
          <h2 className="font-display text-2xl font-extrabold">
            😵‍💫 Kamu kena amnesia!
          </h2>
          <p className="mt-2 text-[15px] font-semibold leading-snug">
            Sebulan sebelum UTBK, kepalamu terbentur pintu kelas. Semua materi
            UTBK yang sudah kamu pelajari menguap: kemampuanmu kembali ke titik
            awal.
          </p>
          <ul className="mt-3 flex flex-col gap-1.5 text-sm font-bold">
            <li>✅ Rapor, prestasi, dan status SNBP tetap tersimpan.</li>
            <li>
              ⚡ Otakmu sekarang menyerap materi berkali-kali lipat lebih cepat:
              setiap aksi jauh lebih berpengaruh.
            </li>
            <li>
              🎯 Kampus top tetap mungkin, asal 30 hari ini dipakai dengan
              cerdas.
            </li>
          </ul>
          <button
            type="button"
            className="tombol mt-4 w-full"
            onClick={() => setIntroAmnesia(false)}
          >
            Mulai D-30
          </button>
        </Sheet>
      )}

      {/* ---------------------------------------------------------- tutorial */}
      {tut && (
        <div
          className="fixed inset-x-0 bottom-4 z-[36] mx-auto max-w-md px-4"
          role="dialog"
          aria-label="Tutorial"
        >
          <div className="kartu anim-pop bg-white p-4">
            <p className="text-xs font-extrabold tracking-wider text-koral">
              TUTORIAL {langkah + 1}/{LANGKAH_TUTORIAL.length}
            </p>
            <p className="font-display text-lg font-extrabold">{tut.judul}</p>
            <p className="text-sm font-semibold text-redup">{tut.teks}</p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="tombol-sekunder flex-1"
                onClick={onTutorialSelesai}
              >
                Lewati
              </button>
              <button
                type="button"
                className="tombol flex-1"
                onClick={() => {
                  if (langkah + 1 >= LANGKAH_TUTORIAL.length)
                    onTutorialSelesai();
                  else {
                    setLangkah(langkah + 1);
                    document
                      .getElementById(LANGKAH_TUTORIAL[langkah + 1].target)
                      ?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }
                }}
              >
                {langkah + 1 >= LANGKAH_TUTORIAL.length ? "Mengerti" : "Lanjut"}
              </button>
            </div>
          </div>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {kondisi.nama}. {judulTempat()}.
      </p>
    </main>
  );
}

// ---------------------------------------------------------------- nilai UTBK ringkas

function NilaiUTBK({
  sesi,
  naik,
  onBuka,
}: {
  sesi: Sesi;
  naik: Subtes[];
  onBuka: () => void;
}) {
  const st = sesi.pemain.stats.subtes;
  const nilai = SUBTES.map((k) => st[k]);
  const maks = Math.max(1, ...nilai);
  const min = Math.min(...nilai);
  const lemah = SUBTES[nilai.indexOf(min)];
  return (
    <button
      type="button"
      onClick={onBuka}
      className="flex items-stretch gap-1.5 rounded-2xl border-2 border-navy bg-white p-1.5 text-left"
      aria-label={`Nilai UTBK: ${SUBTES.map((k) => `${k} ${Math.round(st[k])}`).join(", ")}. Ketuk untuk detail.`}
    >
      <span className="grid flex-1 grid-cols-7 gap-1" aria-hidden>
        {SUBTES.map((k) => {
          const v = st[k];
          const segar = naik.includes(k);
          return (
            <span
              key={k}
              className={`flex flex-col items-center rounded-lg px-0.5 py-0.5 transition-colors duration-700 ${segar ? "bg-tosca-muda" : k === lemah ? "bg-koral-muda" : ""}`}
            >
              <span className="text-[9px] font-extrabold text-redup">{k}</span>
              <span className="text-xs font-extrabold tabular-nums">
                <AngkaHidup nilai={v} />
              </span>
              <span className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-abu">
                <span
                  className={`block h-full rounded-full ${k === lemah ? "bg-koral" : "bg-navy"}`}
                  style={{ width: `${Math.max(8, (v / maks) * 100)}%` }}
                />
              </span>
            </span>
          );
        })}
      </span>
    </button>
  );
}

// ---------------------------------------------------------------- detail (dipindah dari layar utama)

function SheetDetail({ sesi, onTutup }: { sesi: Sesi; onTutup: () => void }) {
  const p = sesi.pemain;
  const s = p.stats;
  const h = sesi.harian;
  const w = sesi.minggu;
  const cfg = sesi.cfg;
  const kondisi = KONDISI[p.kondisi ?? "normal"];
  const momen = momenMinggu(w);
  const tm = ketimpangan(p);
  const diag = p.tryout.length ? diagnosis(p, cfg) : null;
  const bab = babDariMinggu(w);
  const judulBab = p.flags.alumni
    ? "Tahun Kedua"
    : ADEGAN.find((a) => a.bab === bab && a.judulBab)?.judulBab;
  const t = sesi.tryout();
  return (
    <Sheet label="Detail" onTutup={onTutup}>
      <JudulSheet judul="📋 Detail" onTutup={onTutup} />
      <p className="mt-1 text-xs font-extrabold tracking-wider text-redup">
        BAB {bab}
        {judulBab ? ` · ${judulBab.toUpperCase()}` : ""}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className="chip bg-abu text-xs">
          <Istilah kata="Kondisi">
            {EMOJI_KONDISI[p.kondisi ?? "normal"]} {kondisi.nama}
          </Istilah>
          : {kondisi.ket}
        </span>
        {momen && (
          <span className="chip bg-koral-muda text-xs">📅 {momen.nama}</span>
        )}
        {sesi.tantangan && (
          <span className="chip bg-ungu text-xs text-white">
            Tantangan: {sesi.tantangan.nama}
          </span>
        )}
        {sesi.namaModifier.map((m) => (
          <span key={m.id} className="chip bg-white text-xs" title={m.ket}>
            ⚑ {m.nama}
          </span>
        ))}
        {h.sifat.map((id) => (
          <span
            key={id}
            className={`chip text-xs ${SIFAT[id].baik ? "bg-tosca-muda" : "bg-koral-muda"}`}
            title={SIFAT[id].ket}
          >
            {SIFAT[id].baik ? "★" : "⚠"} {SIFAT[id].nama}
          </span>
        ))}
        {tm.aktif && (
          <span className="chip bg-koral-muda text-xs">
            ⚠ Timpang: belajar {tm.kuat} −30% sampai {tm.lemah} menyusul
          </span>
        )}
      </div>
      {h.sifat.length > 0 && (
        <ul className="mt-2 flex flex-col gap-0.5 text-xs font-semibold text-redup">
          {h.sifat.map((id) => (
            <li key={id}>
              • {SIFAT[id].nama}: {SIFAT[id].ket}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-col gap-2">
        {(h.bintang?.length ?? 0) > 0 && (
          <Lipat
            judul={`Kalender bintang · ${(h.bintang ?? []).reduce((a, b) => a + b, 0)}⭐`}
          >
            <p className="text-xs font-semibold text-redup">
              Satu kotak = satu hari main. Makin gelap = makin banyak bintang
              (tidak pingsan, belajar minimal 3 kali, stres terkendali).
            </p>
            <div
              className="mt-2 flex flex-wrap gap-1"
              aria-label="Riwayat bintang harian"
            >
              {(h.bintang ?? []).map((n, i) => (
                <span
                  key={i}
                  title={`Hari ke-${i + 1}: ${n} bintang`}
                  className="size-4 rounded-[4px] border border-navy/30"
                  style={{
                    background: ["#EDEAF5", "#FFE9A8", "#FFD43B", "#E8A33D"][n],
                  }}
                />
              ))}
            </div>
          </Lipat>
        )}
        <Lipat judul="Tryout & nilai" awal>
          <div className="flex items-end justify-between">
            <span className="font-display text-3xl font-extrabold">
              {bulat(t.skor)}
            </span>
            <span className="text-right">
              <span className="block font-display text-xl font-extrabold text-koral">
                P{Math.round(t.persentil * 100)}
              </span>
              <span className="text-xs text-redup">{t.acuan}</span>
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-bold">
            {!p.flags.alumni && (
              <span className="chip bg-abu px-2 py-0.5 text-xs">
                <Istilah kata="Rapor">Rapor</Istilah>&nbsp;
                {p.nilaiRapor
                  ? bulat(p.nilaiRapor)
                  : `harian ${bulat(s.mapel)}`}
              </span>
            )}
            {p.ujianSekolah.PTS !== undefined && (
              <span className="chip bg-abu px-2 py-0.5 text-xs">
                PTS {bulat(p.ujianSekolah.PTS)}
              </span>
            )}
            {p.ujianSekolah.PAS !== undefined && (
              <span className="chip bg-abu px-2 py-0.5 text-xs">
                PAS {bulat(p.ujianSekolah.PAS)}
              </span>
            )}
            {p.nilaiTKA !== undefined && (
              <span className="chip bg-abu px-2 py-0.5 text-xs">
                TKA {bulat(p.nilaiTKA)}
              </span>
            )}
            <span className="chip bg-abu px-2 py-0.5 text-xs">
              Prestasi {s.prestasi.toFixed(1)}
            </span>
            {p.eligibleSNBP !== undefined && (
              <span
                className={`chip px-2 py-0.5 text-xs ${p.eligibleSNBP ? "bg-tosca" : "bg-abu"}`}
              >
                {p.eligibleSNBP ? "Eligible SNBP" : "Tidak eligible SNBP"}
              </span>
            )}
          </div>
          {diag && (
            <p className="mt-2 rounded-xl bg-kuning-muda p-2 text-sm font-semibold">
              Fokuskan ke{" "}
              <b>
                {diag.fokus} · {SUBTES_PENDEK[diag.fokus]}
              </b>
              {diag.seringSalah.length > 0 &&
                ` (sering salah: ${diag.seringSalah.join(", ")})`}
              .
            </p>
          )}
        </Lipat>
        <Lipat judul="Kemampuan UTBK">
          {(() => {
            const maksSubtes = Math.max(1, ...SUBTES.map((x) => s.subtes[x]));
            return (
              <ul className="flex flex-col gap-1.5">
                {SUBTES.map((k) => (
                  <li
                    key={k}
                    className="grid grid-cols-[2.5rem_1fr_3rem] items-center gap-2 text-sm"
                  >
                    <span className="font-bold">{k}</span>
                    <span
                      className="h-3 overflow-hidden rounded-full bg-abu"
                      title={SUBTES_PENDEK[k]}
                    >
                      <span
                        className="block h-full rounded-full bg-navy"
                        style={{ width: `${(s.subtes[k] / maksSubtes) * 100}%` }}
                      />
                    </span>
                    <span className="text-right font-bold tabular-nums">
                      {bulat(s.subtes[k])}
                    </span>
                  </li>
                ))}
              </ul>
            );
          })()}
          <p className="mt-2 text-xs text-redup">
            Jenuh belajar {Math.round(p.jenuh.akademik ?? 0)}. Mengulang materi
            yang sama membuat efeknya makin kecil.
          </p>
        </Lipat>
        <Lipat judul="Orang-orang di sekitarmu">
          <p className="mb-2 text-xs font-semibold text-redup">
            {LATAR[p.latar].nama} · {DAERAH[p.daerah].nama}
            {p.flags.kipk ? " · KIP Kuliah" : ""}
          </p>
          <ul className="flex flex-col gap-2.5">
            {(
              [
                ["ibu", "Keluarga", "Ibu & Ayah", s.relKeluarga, "#E8A33D"],
                ...(["nadia", "bima", "buRatna"] as TokohId[]).map(
                  (x) =>
                    [
                      x,
                      TOKOH[x].nama,
                      TOKOH[x].peran,
                      p.relasi[x],
                      TOKOH[x].warna,
                    ] as const,
                ),
                [
                  "narasi",
                  "Teman sekelas",
                  "Relasi teman",
                  s.relTeman,
                  "#13183A",
                ],
              ] as const
            ).map(([id, nama, peran, v, warna]) => (
              <li key={nama} className="flex items-center gap-3">
                <Avatar siapa={id} kecil />
                <span className="flex-1">
                  <span className="flex justify-between gap-2 text-sm font-bold">
                    <span>
                      {nama}{" "}
                      <span className="font-semibold text-redup">
                        · {peran}
                      </span>
                    </span>
                    <span className="shrink-0">
                      {v >= 70
                        ? "Sangat dekat"
                        : v >= 50
                          ? "Dekat"
                          : v >= 30
                            ? "Biasa"
                            : "Renggang"}
                    </span>
                  </span>
                  <span className="mt-1 block h-2 overflow-hidden rounded-full bg-abu">
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${v}%`, background: warna }}
                    />
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-redup">
            Nadia sering di perpustakaan, Bima di kantin & tempat bimbel, Bu
            Ratna di ruang BK.
          </p>
        </Lipat>
        <Lipat judul="Keuangan">
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 text-sm">
            <dt className="text-redup">Saldo sekarang</dt>
            <dd className="text-right font-bold tabular-nums">
              {rupiah(s.uang)}
            </dd>
            <dt className="text-redup">
              Uang jajan − kebutuhan rutin / minggu
            </dt>
            <dd className="text-right font-bold tabular-nums">
              {rupiah(uangMingguanP(p, cfg))} − {rupiah(rutinP(p, cfg))}
            </dd>
            <dt className="text-redup">Pengeluaran minggu ini</dt>
            <dd className="text-right font-bold tabular-nums">
              {rupiah(h.biayaMinggu)}
            </dd>
          </dl>
        </Lipat>
      </div>
    </Sheet>
  );
}

function RingkasIsi({ r }: { r: RingkasanHari }) {
  const a = r.awal.stats;
  const b = r.akhirStats;
  const angka = (d: number) =>
    (Math.round(Math.abs(d) * 10) / 10).toLocaleString("id-ID");
  const naikSubtes = SUBTES.map((k) => ({
    k,
    d: b.subtes[k] - a.subtes[k],
  }));
  const adaSubtes = naikSubtes.some((x) => Math.abs(x.d) >= 0.1);
  const lain: { label: string; d: number; buruk?: boolean; uang?: boolean }[] =
    [
      { label: "Nilai harian", d: b.mapel - a.mapel },
      { label: "Prestasi", d: b.prestasi - a.prestasi },
      { label: "Stres", d: b.stres - a.stres, buruk: true },
      { label: "Kesehatan", d: b.kesehatan - a.kesehatan },
      { label: "Motivasi", d: b.motivasi - a.motivasi },
      { label: "Teman", d: b.relTeman - a.relTeman },
      { label: "Keluarga", d: b.relKeluarga - a.relKeluarga },
      { label: "Uang", d: b.uang - a.uang, uang: true },
    ].filter((x) => (x.uang ? Math.abs(x.d) >= 500 : Math.abs(x.d) >= 0.1));
  return (
    <>
      {r.bintang && (
        <div className="mt-3 flex items-center gap-3 rounded-2xl border-[3px] border-navy bg-kuning-muda px-3 py-2">
          <p
            className="shrink-0 text-2xl leading-none tracking-tight"
            aria-label={`${r.bintang.n} dari 3 bintang`}
          >
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`anim-pop inline-block ${i < r.bintang!.n ? "" : "opacity-25 grayscale"}`}
                style={{ animationDelay: `${0.15 + i * 0.18}s` }}
                aria-hidden
              >
                ⭐
              </span>
            ))}
          </p>
          <ul className="min-w-0 text-[11px] font-bold leading-snug">
            {r.bintang.kriteria.map((k) => (
              <li
                key={k.teks}
                className={k.ok ? "" : "text-redup line-through"}
              >
                {k.ok ? "✓" : "✗"} {k.teks}
              </li>
            ))}
          </ul>
        </div>
      )}
      {adaSubtes && (
        <div className="mt-3 grid grid-cols-7 rounded-2xl border-[3px] border-navy bg-white py-1.5 text-center">
          {naikSubtes.map(({ k, d }) => (
            <div key={k} className="flex flex-col">
              <span className="text-[10px] font-extrabold text-redup">{k}</span>
              <span
                className={`text-sm font-extrabold tabular-nums ${d >= 0.1 ? "text-tosca-tua" : d <= -0.1 ? "text-koral" : "text-navy/30"}`}
              >
                {Math.abs(d) < 0.1 ? "–" : `${d > 0 ? "+" : "−"}${angka(d)}`}
              </span>
            </div>
          ))}
        </div>
      )}
      {lain.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {lain.map((x) => {
            const ok = x.buruk ? x.d < 0 : x.d > 0;
            return (
              <li
                key={x.label}
                className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${ok ? "bg-tosca-muda" : "bg-koral-muda"}`}
              >
                {x.label}{" "}
                <span className="tabular-nums">
                  {x.d > 0 ? "+" : "−"}
                  {x.uang ? rupiah(Math.abs(x.d)) : angka(x.d)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {r.catatan.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5 border-t-2 border-dashed border-navy/15 pt-3 text-sm font-semibold leading-snug">
          {r.catatan.map((c, i) => (
            <li key={i} className="flex gap-2">
              <span aria-hidden className="text-koral">
                ●
              </span>
              <span>{c}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
