import { adeganMinggu, type Adegan } from "../data/cerita";
import { momenMinggu } from "../kalender";
import type { Config } from "../config";
import {
  biayaBimbelP,
  catatJenuh,
  daerahAcak,
  deteksiSinergi,
  faktorJenuh,
  KONDISI,
  kunciJenuh,
  latarAcak,
  luruhkanJenuh,
  rutinP,
  tekananP,
  undiKondisi,
  uangMingguanP,
  upahKerjaP,
} from "./dinamika";
import { biayaOpsi, OPSI_BY_ID, TEMPAT } from "../data/tempat";
import { Rng } from "../rng";
import {
  SUBTES,
  type Aksi,
  type Bonus,
  type DaerahId,
  type EkonomiTier,
  type LatarId,
  type Pemain,
  type RencanaMinggu,
  type Rumpun,
  type Stats,
  type Subtes,
} from "../types";

export const clamp = (v: number, lo = 0, hi = 100) =>
  Math.max(lo, Math.min(hi, v));

// Diminishing returns: makin tinggi stat, makin kecil kenaikan, tanpa batas atas.
export const dr = (stat: number, K: number) =>
  Number.isFinite(K) ? 1 / (1 + stat / K) : 1;

export function efisiensi(s: Stats): number {
  // motivasi 0..100 → efisiensi 0,8..1,2 (dulu 0,6..1,6: santai terus jadi terlalu efisien)
  let e = 0.8 + s.motivasi / 250;
  if (s.stres > 70) e *= 0.75;
  if (s.kesehatan < 30) e *= 0.85;
  return e;
}

const HURUF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function idPublik(rng: Rng): string {
  let s = "SIM-";
  for (let i = 0; i < 6; i++) s += HURUF[Math.floor(rng.next() * HURUF.length)];
  return s;
}

export function buatPemain(
  rng: Rng,
  cfg: Config,
  opsi: {
    nama: string;
    ekonomi: EkonomiTier;
    minat: Rumpun;
    id?: string;
    bonus?: Bonus;
    latar?: LatarId;
    daerah?: DaerahId;
  },
): Pemain {
  const bonus = opsi.bonus ?? bonusKosong();
  const subtes = {} as Record<Subtes, number>;
  for (const k of SUBTES) subtes[k] = Math.round(rng.range(110, 190));
  const latar = opsi.latar ?? latarAcak(rng);
  const daerah = opsi.daerah ?? daerahAcak(rng);
  const p: Pemain = {
    id: opsi.id ?? idPublik(rng),
    nama: opsi.nama,
    bonus,
    ekonomi: opsi.ekonomi,
    minat: opsi.minat,
    minggu: 1,
    burnoutSisa: 0,
    sakitSisa: 0,
    beasiswaMinggu: 0,
    flags: {},
    relasi: { nadia: 55, bima: 30, buRatna: 40 },
    tryout: [],
    jenuh: {},
    kondisi: "normal",
    burnoutKe: 0,
    ujianSekolah: {},
    latar,
    daerah,
    log: [],
    stats: {
      subtes,
      mapel: Math.round(rng.range(65, 85)),
      prestasi: 0,
      portofolio: opsi.minat === "seni" ? Math.round(rng.range(30, 70)) : 0,
      stres: 20,
      kesehatan: 80,
      motivasi: clamp(cfg.motivasiAwal[opsi.ekonomi] + bonus.motivasiAwal),
      relKeluarga: 60,
      relTeman: Math.round(rng.range(40, 70)),
      uang: 100_000 * opsi.ekonomi + bonus.uangAwal,
    },
  };
  // pengaruh awal latar keluarga
  const st = p.stats;
  if (latar === "sulung")
    ((st.relKeluarga += 10), (st.motivasi = clamp(st.motivasi + 4)));
  if (latar === "ortuGuru") st.mapel += 6;
  if (latar === "tunggal") st.relTeman -= 5;
  if (latar === "pedagang") st.uang += 100_000;
  if (latar === "ramai") st.relTeman += 8;
  rapikan(p);
  return p;
}

export function bonusKosong(): Bonus {
  return {
    belajar: { PU: 0, PPU: 0, PBM: 0, PK: 0, LBI: 0, LBE: 0, PM: 0 },
    tugas: 0,
    prestasi: 0,
    ujian: 0,
    stres: 0,
    motivasiAwal: 0,
    uangAwal: 0,
  };
}

// Kenaikan stres diperlambat oleh bonus; penurunan stres tidak terpengaruh.
export function tambahStres(p: Pemain, v: number) {
  p.stats.stres +=
    v > 0 ? v * (1 - p.bonus.stres) * (p.latar === "merantau" ? 0.92 : 1) : v;
}

export function rataSubtes(s: Stats): number {
  return SUBTES.reduce((a, k) => a + s.subtes[k], 0) / SUBTES.length;
}

// Menjalankan satu aksi. Mengembalikan aksi yang benar-benar terjadi
// (mis. bimbel tanpa uang jatuh ke belajar mandiri).
// Efek dipengaruhi kejenuhan (mengulang hal sama = makin kecil), kondisi minggu ini, dan latar.
export function jalankanAksi(
  p: Pemain,
  aksi: Aksi,
  cfg: Config,
  keBerapa = 0,
): Aksi {
  // aksi dari sistem tempat: bayar ongkos/biaya, jalankan aksi dasar, lalu efek khusus opsi
  const o = aksi.opsi ? OPSI_BY_ID.get(aksi.opsi) : undefined;
  if (o) {
    const biaya = biayaOpsi(o.id);
    if (p.stats.uang < biaya) {
      p.log.push(
        `Uangmu tidak cukup untuk ke ${TEMPAT[o.tempat].nama.toLowerCase()}, jadi kamu beristirahat di rumah.`,
      );
      return jalankanAksi(p, { id: "istirahat" }, cfg, keBerapa);
    }
    p.stats.uang -= biaya;
    const dasar = jalankanAksiDasar(
      p,
      { id: aksi.id, subtes: aksi.subtes },
      cfg,
      keBerapa,
    );
    // efek khusus hanya jika aksi dasarnya benar-benar terjadi (tidak jatuh ke aksi lain)
    if (dasar.id === aksi.id) o.ekstra?.(p, cfg, dasar.subtes);
    return { ...dasar, opsi: dasar.id === aksi.id ? o.id : undefined };
  }
  return jalankanAksiDasar(p, aksi, cfg, keBerapa);
}

export function jalankanAksiDasar(
  p: Pemain,
  aksi: Aksi,
  cfg: Config,
  keBerapa = 0,
): Aksi {
  const s = p.stats;
  const e = efisiensi(s);
  const b = p.bonus;
  const kd = KONDISI[p.kondisi ?? "normal"];
  const jenuh = faktorJenuh(p, aksi);
  const naikSubtes = (k: Subtes, dasar: number) => {
    s.subtes[k] +=
      dasar * (1 + b.belajar[k]) * e * kd.belajar * dr(s.subtes[k], cfg.K[k]);
  };
  const st = (v: number) => tambahStres(p, v);
  const selesai = (a: Aksi) => {
    catatJenuh(p, a, keBerapa);
    return a;
  };
  switch (aksi.id) {
    case "belajar": {
      const k = aksi.subtes ?? "PU";
      naikSubtes(k, cfg.dasar.belajar * jenuh);
      st(3);
      return selesai({ id: "belajar", subtes: k });
    }
    case "bimbel": {
      const k = aksi.subtes ?? "PU";
      const gratis = p.beasiswaMinggu > 0;
      const biaya = biayaBimbelP(p, cfg);
      if (cfg.bimbelTerkunci) {
        p.log.push("Tidak ada bimbel di mode ini, jadi kamu belajar mandiri.");
        return jalankanAksi(p, { id: "belajar", subtes: k }, cfg, keBerapa);
      }
      if (!gratis && s.uang < biaya) {
        p.log.push(
          "Bimbel batal: uangmu tidak cukup, jadi kamu belajar mandiri.",
        );
        return jalankanAksi(p, { id: "belajar", subtes: k }, cfg, keBerapa);
      }
      if (!gratis) s.uang -= biaya;
      naikSubtes(k, cfg.dasar.bimbel * jenuh);
      for (const o of SUBTES) if (o !== k) naikSubtes(o, 0.3);
      st(4);
      return selesai({ id: "bimbel", subtes: k });
    }
    case "tugas": {
      if (p.flags.alumni) {
        p.log.push(
          "Kamu sudah lulus SMA: tidak ada tugas sekolah lagi. Waktumu dipakai belajar mandiri.",
        );
        return jalankanAksi(
          p,
          {
            id: "belajar",
            subtes: [...SUBTES].sort((a, b) => s.subtes[a] - s.subtes[b])[0],
          },
          cfg,
          keBerapa,
        );
      }
      const latar = p.latar === "ortuGuru" ? 1.15 : 1;
      s.mapel +=
        cfg.dasar.tugas *
        (1 + b.tugas) *
        e *
        kd.tugas *
        latar *
        jenuh *
        dr(s.mapel, cfg.Kmapel);
      st(2);
      return selesai(aksi);
    }
    case "kelompok": {
      const k = aksi.subtes ?? "PU";
      if (s.relTeman < 40) {
        p.log.push(
          "Belajar kelompok batal: belum ada teman yang mau diajak, jadi kamu belajar sendiri.",
        );
        return jalankanAksi(p, { id: "belajar", subtes: k }, cfg, keBerapa);
      }
      // sahabat dekat membuat belajar kelompok lebih efektif
      naikSubtes(
        k,
        cfg.dasar.kelompok * jenuh * (p.relasi.nadia >= 70 ? 1.2 : 1),
      );
      s.relTeman += 3;
      s.stres -= p.kondisi === "galau" ? 3 : 0;
      st(1);
      return selesai({ id: "kelompok", subtes: k });
    }
    case "istirahat": {
      const rumah = p.latar === "ramai" ? 0.8 : 1;
      s.stres -= 10 * kd.pulih * rumah;
      s.kesehatan += 6 * kd.pulih;
      return aksi;
    }
    case "hiburan":
      if (s.uang >= cfg.biayaHiburan) {
        s.uang -= cfg.biayaHiburan;
        s.stres -= 16 * jenuh * kd.santai * (p.latar === "ramai" ? 1.2 : 1);
        s.motivasi += 2.5 * jenuh;
      } else {
        p.log.push(
          "Uang tidak cukup untuk jalan-jalan, jadi kamu hanya bersantai di rumah.",
        );
        s.stres -= 8;
        s.motivasi += 1;
      }
      return selesai(aksi);
    case "bantuOrtu": {
      const f = p.latar === "sulung" ? 1.3 : p.latar === "merantau" ? 0.6 : 1;
      s.relKeluarga += 7 * f;
      s.stres -= 2;
      return aksi;
    }
    case "kerja":
      s.uang += upahKerjaP(p, cfg);
      if (p.latar === "pedagang") s.relKeluarga += 2;
      st(6);
      s.kesehatan -= 3;
      return selesai(aksi);
    case "olahraga":
      s.kesehatan += 8 * kd.pulih * jenuh;
      s.stres -= 7 * kd.pulih;
      return selesai(aksi);
    case "olimpiade": {
      const bakat = (s.subtes.PK + s.subtes.PM) / 2 / 200;
      s.prestasi +=
        cfg.dasar.olimpiade *
        (1 + b.prestasi) *
        e *
        bakat *
        jenuh *
        dr(s.prestasi, cfg.Kprestasi);
      naikSubtes("PK", 3 * jenuh);
      naikSubtes("PM", 3 * jenuh);
      st(5);
      return selesai(aksi);
    }
    case "berkarya":
      s.portofolio +=
        cfg.dasar.berkarya * e * jenuh * dr(s.portofolio, cfg.Kportofolio);
      st(2);
      return selesai(aksi);
    case "santai":
      s.stres -= 4 * jenuh * kd.santai;
      return selesai(aksi);
  }
}

// Efek sinergi di akhir minggu (sesudah semua aksi berjalan).
export function terapkanSinergi(
  p: Pemain,
  aksi: Aksi[],
  cfg: Config,
): string[] {
  const s = p.stats;
  const e = efisiensi(s);
  const naik = (k: Subtes, v: number) =>
    (s.subtes[k] +=
      v * (1 + p.bonus.belajar[k]) * e * dr(s.subtes[k], cfg.K[k]));
  const nama: string[] = [];
  for (const sn of deteksiSinergi(aksi)) {
    nama.push(sn.nama);
    switch (sn.id) {
      case "diskusi": {
        const k = aksi.find(
          (a) =>
            a.id === "kelompok" &&
            aksi.some((b) => b.id === "belajar" && b.subtes === a.subtes),
        )!.subtes!;
        naik(k, 4);
        break;
      }
      case "pendalaman": {
        const k = aksi.find(
          (a) =>
            a.id === "bimbel" &&
            aksi.some((b) => b.id === "belajar" && b.subtes === a.subtes),
        )!.subtes!;
        naik(k, 4);
        break;
      }
      case "konsep":
        s.mapel += 1.2 * e * dr(s.mapel, cfg.Kmapel);
        break;
      case "seimbang":
        s.motivasi += 2;
        break;
      case "metime":
        s.stres -= 5;
        break;
      case "keluarga":
        s.relKeluarga += 3;
        s.stres -= 2;
        break;
      case "tim":
        s.relTeman += 4;
        break;
    }
  }
  return nama;
}

// ---------------------------------------------------------------- event

export interface OpsiEvent {
  label: string;
  efek: (p: Pemain, rng: Rng) => void;
  risiko?: string; // keterangan peluang untuk pilihan berisiko
  syarat?: (p: Pemain) => boolean;
  alasan?: string;
}
export interface DefEvent {
  id: string;
  judul: string;
  teks: string;
  peluang: (p: Pemain, cfg: Config) => number;
  opsi: OpsiEvent[]; // 1 opsi = event otomatis
  sekali?: boolean;
  adegan?: Adegan; // ada = adegan cerita (ditampilkan sebagai dialog)
  media?: "hp"; // ditampilkan sebagai notifikasi ponsel
}

function adeganKeEvent(a: Adegan): DefEvent {
  return {
    id: a.id,
    judul: a.judul,
    teks: "",
    peluang: () => 0,
    opsi: a.opsi,
    sekali: true,
    adegan: a,
  };
}

export const EVENTS: DefEvent[] = [
  {
    id: "sakit",
    judul: "Demam",
    teks: "Badanmu panas sejak pagi. Minggu depan kamu harus istirahat total.",
    peluang: (p) => 0.02 + Math.max(0, 40 - p.stats.kesehatan) / 150,
    opsi: [
      {
        label: "Istirahat",
        efek: (p) => {
          p.sakitSisa = 1;
        },
      },
    ],
  },
  {
    id: "konflikOrtu",
    judul: "Bertengkar dengan orang tua",
    teks: "Orang tuamu merasa kamu jarang di rumah dan nilai tryout-mu tidak naik.",
    peluang: (p) => (p.stats.relKeluarga < 35 ? 0.15 : 0),
    opsi: [
      {
        label: "Minta maaf dan bantu di rumah",
        efek: (p) => {
          p.stats.relKeluarga += 12;
          p.stats.stres += 3;
        },
      },
      {
        label: "Mengurung diri di kamar",
        efek: (p) => {
          p.stats.stres += 10;
          p.stats.motivasi -= 6;
        },
      },
    ],
  },
  {
    id: "nongkrong",
    media: "hp",
    judul: "Diajak nongkrong",
    teks: 'Teman sekelas mengajak nongkrong sepulang sekolah, katanya sekalian "refreshing".',
    peluang: () => 0.07,
    opsi: [
      {
        label: "Ikut",
        efek: (p) => {
          p.stats.stres -= 10;
          p.stats.relTeman += 6;
          p.stats.uang = Math.max(0, p.stats.uang - 40_000);
        },
      },
      {
        label: "Tolak, lanjut belajar",
        efek: (p) => {
          p.stats.relTeman -= 4;
          p.stats.motivasi += 2;
        },
      },
    ],
  },
  {
    id: "infoTryout",
    media: "hp",
    judul: "Info tryout gratis",
    teks: "Temanmu membagikan link tryout gratis yang soalnya mirip UTBK.",
    peluang: (p) => (p.stats.relTeman >= 60 ? 0.06 : 0),
    opsi: [
      {
        label: "Kerjakan malam ini",
        efek: (p) => {
          const lemah = [...SUBTES].sort(
            (a, b) => p.stats.subtes[a] - p.stats.subtes[b],
          )[0];
          p.stats.subtes[lemah] += 6;
          p.stats.stres += 3;
        },
      },
      { label: "Lewati", efek: () => {} },
    ],
  },
  {
    id: "beasiswaBimbel",
    judul: "Beasiswa bimbel",
    teks: "Sebuah bimbel membuka beasiswa untuk siswa berprestasi dari keluarga sederhana.",
    peluang: (p) =>
      p.ekonomi <= 2 && rataSubtes(p.stats) > 170 && p.beasiswaMinggu === 0
        ? 0.05
        : 0,
    sekali: true,
    opsi: [
      {
        label: "Ambil beasiswanya",
        efek: (p) => {
          p.beasiswaMinggu = 10;
          p.stats.motivasi += 5;
        },
      },
      { label: "Belajar sendiri saja", efek: () => {} },
    ],
  },
  {
    id: "olimpiade",
    judul: "Seleksi olimpiade",
    teks: "Guru menawarimu ikut seleksi olimpiade sains tingkat kota.",
    peluang: (p) =>
      p.minggu >= 8 &&
      p.minggu <= 30 &&
      (p.stats.subtes.PK + p.stats.subtes.PM) / 2 > 180
        ? 0.06
        : 0,
    opsi: [
      {
        label: "Ikut seleksi",
        efek: (p) => {
          const bakat = (p.stats.subtes.PK + p.stats.subtes.PM) / 2;
          p.stats.prestasi += Math.max(0, (bakat - 150) / 10);
          p.stats.stres += 8;
        },
      },
      { label: "Fokus UTBK", efek: () => {} },
    ],
  },
  {
    id: "hpRusak",
    judul: "HP rusak",
    teks: "Layar HP-mu pecah. Servisnya Rp300.000.",
    peluang: () => 0.015,
    opsi: [
      {
        label: "Bayar servis",
        efek: (p) => {
          if (p.stats.uang >= 300_000) p.stats.uang -= 300_000;
          else p.stats.stres += 6;
        },
      },
    ],
  },
  {
    id: "begadang",
    judul: "Ulangan besok",
    teks: "Besok ada ulangan harian dan kamu belum belajar sama sekali.",
    peluang: (p) => (p.minggu <= 23 ? 0.06 : 0),
    opsi: [
      {
        label: "Begadang sampai subuh",
        risiko:
          "70%: nilai harian +4 · 30%: tertidur di kelas, nilai −1 & kesehatan −10",
        efek: (p, rng) => {
          if (rng.chance(0.7)) {
            p.stats.mapel += 4;
            p.stats.kesehatan -= 6;
            p.log.push("Begadangmu terbayar: ulangan lancar.");
          } else {
            p.stats.mapel -= 1;
            p.stats.kesehatan -= 10;
            tambahStres(p, 5);
            p.log.push(
              "Kamu tertidur saat ulangan. Begadang semalaman sia-sia.",
            );
          }
        },
      },
      {
        label: "Tidur cukup, pasrah",
        efek: (p) => {
          p.stats.mapel -= 1;
          p.stats.kesehatan += 3;
        },
      },
    ],
  },
  {
    id: "kebutTryout",
    media: "hp",
    judul: "Tryout dadakan besok",
    teks: "Bimbel temanmu mengadakan tryout terbuka besok pagi. Kamu bisa kebut belajar semalaman.",
    peluang: (p) => (p.minggu >= 24 && p.minggu <= 40 ? 0.05 : 0),
    opsi: [
      {
        label: "Kebut semalaman",
        risiko: "65%: subtes terlemah +8 · 35%: tumbang, sakit 1 minggu",
        efek: (p, rng) => {
          const lemah = [...SUBTES].sort(
            (a, b) => p.stats.subtes[a] - p.stats.subtes[b],
          )[0];
          if (rng.chance(0.65)) {
            p.stats.subtes[lemah] += 8;
            tambahStres(p, 4);
            p.log.push(
              "Kebut semalaman berhasil. Kamu paham materi yang selama ini bikin pusing.",
            );
          } else {
            p.sakitSisa = 1;
            p.stats.kesehatan -= 10;
            p.log.push("Badanmu tumbang. Minggu depan kamu harus istirahat.");
          }
        },
      },
      {
        label: "Ikut tryout tanpa kebut",
        efek: (p) => {
          const k = SUBTES[p.minggu % SUBTES.length];
          p.stats.subtes[k] += 2;
        },
      },
    ],
  },
  {
    id: "contekan",
    media: "hp",
    judul: "Bocoran soal beredar",
    teks: "Di grup kelas beredar file yang katanya bocoran soal ujian sekolah minggu depan.",
    peluang: (p) =>
      [9, 10, 20, 21].includes(p.minggu) && !p.flags.ev_contekan ? 0.25 : 0,
    sekali: true,
    opsi: [
      {
        label: "Buka dan hafalkan",
        risiko:
          "50%: nilai ujian sekolah naik · 50%: ketahuan, nilai ujian dipotong & Bu Ratna kecewa",
        efek: (p, rng) => {
          if (rng.chance(0.5)) {
            p.flags.contekLolos = true;
            p.log.push("Tidak ada yang tahu. Tapi kamu sendiri tahu.");
          } else {
            p.flags.contekKetahuan = true;
            p.relasi.buRatna -= 25;
            tambahStres(p, 12);
            p.log.push(
              "Ketahuan! Nilai ujianmu dipotong dan kamu dipanggil Bu Ratna.",
            );
          }
        },
      },
      {
        label: "Abaikan, belajar jujur",
        efek: (p) => {
          p.relasi.buRatna += 4;
          p.stats.motivasi += 2;
        },
      },
      {
        label: "Laporkan ke guru",
        efek: (p) => {
          p.relasi.buRatna += 8;
          p.stats.relTeman -= 6;
        },
      },
    ],
  },
  {
    id: "lombaEsai",
    media: "hp",
    judul: "Lomba esai nasional",
    teks: "Ada lomba esai tingkat nasional bertema pendidikan. Hadiahnya uang tunai dan sertifikat.",
    peluang: (p) => (p.minggu >= 5 && p.minggu <= 30 ? 0.04 : 0),
    sekali: true,
    opsi: [
      {
        label: "Ikut lomba",
        risiko:
          "Peluang menang tergantung PBM & LBI-mu · menang: prestasi +6 & Rp500.000",
        efek: (p, rng) => {
          tambahStres(p, 6);
          const peluang = Math.max(
            0.1,
            Math.min(
              0.75,
              ((p.stats.subtes.PBM + p.stats.subtes.LBI) / 2 - 140) / 200,
            ),
          );
          if (rng.chance(peluang)) {
            p.stats.prestasi += 6;
            p.stats.uang += 500_000;
            p.log.push("Esaimu juara! Sertifikatnya menambah poin prestasi.");
          } else
            p.log.push(
              "Esaimu belum menang. Tapi menulisnya melatih penalaranmu.",
            );
          p.stats.subtes.PBM += 2;
        },
      },
      { label: "Fokus belajar", efek: () => {} },
    ],
  },
  {
    id: "jualan",
    media: "hp",
    judul: "Jualan kecil-kecilan",
    teks: "Temanmu mengajak patungan modal Rp100.000 untuk jualan camilan di sekolah.",
    peluang: (p) => (p.stats.uang >= 100_000 && p.minggu <= 40 ? 0.04 : 0),
    opsi: [
      {
        label: "Ikut patungan",
        risiko: "60%: untung jadi Rp250.000 · 40%: rugi, modal hilang",
        efek: (p, rng) => {
          p.stats.uang -= 100_000;
          if (rng.chance(0.6)) {
            p.stats.uang += 250_000;
            p.stats.relTeman += 3;
            p.log.push("Dagangan laris! Modalmu kembali dua kali lipat lebih.");
          } else {
            tambahStres(p, 4);
            p.log.push("Camilannya tidak laku. Modalmu hilang.");
          }
        },
      },
      { label: "Tolak", efek: () => {} },
    ],
  },
  {
    id: "konser",
    media: "hp",
    judul: "Konser band favorit",
    teks: "Band favoritmu konser di kotamu, tepat seminggu sebelum UTBK. Tiketnya Rp150.000.",
    peluang: (p) =>
      p.minggu >= 36 && p.minggu <= 40 && p.stats.uang >= 150_000 ? 0.2 : 0,
    sekali: true,
    opsi: [
      {
        label: "Nonton konser",
        risiko: "Stres −20 · 30%: kecapekan, kesehatan −12",
        efek: (p, rng) => {
          p.stats.uang -= 150_000;
          p.flags.nontonKonser = true;
          p.stats.stres -= 20;
          p.stats.motivasi += 6;
          if (rng.chance(0.3)) {
            p.stats.kesehatan -= 12;
            p.log.push(
              "Konsernya luar biasa, tapi badanmu remuk keesokan harinya.",
            );
          }
        },
      },
      {
        label: "Tahan diri, belajar",
        efek: (p) => {
          p.stats.motivasi -= 2;
        },
      },
    ],
  },
  {
    id: "kipk",
    judul: "Pendaftaran KIP Kuliah",
    teks: "Sekolah mengumumkan pendaftaran KIP Kuliah: bantuan biaya kuliah dan biaya hidup untuk siswa dari keluarga kurang mampu.",
    peluang: (p, cfg) =>
      p.minggu >= 28 &&
      p.minggu <= 34 &&
      !p.flags.kipk &&
      (p.ekonomi <= cfg.batasKipk ||
        (p.daerah === "tigaT" && p.ekonomi <= 3) ||
        (!!p.krisis && p.ekonomi <= 3))
        ? p.flags.kipkPrioritas
          ? 1
          : 0.5
        : 0,
    sekali: true,
    opsi: [
      {
        label: "Urus berkasnya",
        efek: (p) => {
          p.flags.kipk = true;
          tambahStres(p, 3);
          p.log.push(
            "KIP Kuliah disetujui. Biaya kuliah tidak lagi jadi penghalang di jalur Mandiri dan PTS.",
          );
        },
      },
      { label: "Tidak usah", efek: () => {} },
    ],
  },
];

export function undiEvent(p: Pemain, rng: Rng, cfg: Config): DefEvent | null {
  for (const ev of rng.shuffle([...EVENTS])) {
    if (ev.sekali && p.flags[`ev_${ev.id}`]) continue;
    if (rng.chance(ev.peluang(p, cfg))) return ev;
  }
  return null;
}

export function terapkanEvent(
  p: Pemain,
  ev: DefEvent,
  opsiIdx: number,
  rng: Rng,
) {
  let o = ev.opsi[Math.max(0, Math.min(ev.opsi.length - 1, opsiIdx))];
  if (o.syarat && !o.syarat(p))
    o = ev.opsi.find((x) => !x.syarat || x.syarat(p)) ?? ev.opsi[0];
  o.efek(p, rng);
  if (ev.sekali) p.flags[`ev_${ev.id}`] = true;
  p.log.push(`${ev.judul}: ${o.label}`);
  rapikan(p);
}

export function rapikan(p: Pemain) {
  const s = p.stats;
  s.stres = clamp(s.stres);
  s.kesehatan = clamp(s.kesehatan);
  s.motivasi = clamp(s.motivasi);
  s.relKeluarga = clamp(s.relKeluarga);
  s.relTeman = clamp(s.relTeman);
  for (const k of Object.keys(p.relasi) as (keyof typeof p.relasi)[])
    p.relasi[k] = clamp(p.relasi[k]);
  s.mapel = Math.max(0, s.mapel);
  s.uang = Math.max(0, s.uang);
}

export interface Keuangan {
  awal: number;
  biayaAksi: number; // bimbel, hiburan
  hasilKerja: number;
  uangJajan: number;
  rutin: number; // makan, transport, pulsa
  kurang: number; // kebutuhan rutin yang tidak terbayar
  akhir: number;
}

export interface HasilMinggu {
  keuangan: Keuangan;
  aksi: Aksi[];
  paksaIstirahat: "burnout" | "sakit" | null;
  burnoutBaru: boolean;
  event: DefEvent | null; // event yang menunggu pilihan
  sinergi: string[];
}

// Aksi yang sudah dijalankan giliran demi giliran (sistem harian pemain manusia).
export interface MingguHarian {
  aksi: Aksi[];
  awal: number; // saldo awal minggu
  biaya: number; // ongkos, biaya aksi, belanja
  kerja: number; // upah kerja
}

// Satu minggu: aksi 3 slot + sinergi + efek pasif + undian event + undian kondisi minggu depan.
// Dengan `sudah`, aksi tidak dijalankan lagi (sudah diterapkan per giliran); hanya efek pasif mingguan.
export function jalankanMinggu(
  p: Pemain,
  rencana: RencanaMinggu | Aksi[],
  rng: Rng,
  cfg: Config,
  sudah?: MingguHarian,
): HasilMinggu {
  const s = p.stats;
  p.log = [];
  let paksa: HasilMinggu["paksaIstirahat"] = null;
  let r: Aksi[] = [...rencana];
  if (p.burnoutSisa > 0) {
    paksa = "burnout";
    p.burnoutSisa--;
  } else if (p.sakitSisa > 0) {
    paksa = "sakit";
    p.sakitSisa--;
  }
  if (paksa)
    r = [{ id: "istirahat" }, { id: "istirahat" }, { id: "istirahat" }];

  const harian = sudah && !paksa;
  const awal = harian ? sudah.awal : s.uang;
  const dipakai = new Map<string, number>();
  const terjadi = harian
    ? sudah.aksi
    : r.map((a) => {
        const k = kunciJenuh(a);
        const n = dipakai.get(k) ?? 0;
        dipakai.set(k, n + 1);
        return jalankanAksi(p, a, cfg, n);
      });
  const sinergi = paksa || harian ? [] : terapkanSinergi(p, terjadi, cfg);
  const upah = upahKerjaP(p, cfg);
  const hasilKerja = harian
    ? sudah.kerja
    : terjadi.filter((a) => a.id === "kerja").length * upah;
  const biayaAksi = harian ? sudah.biaya : awal + hasilKerja - s.uang;
  if (
    !terjadi.some((a) => a.id === "tugas") &&
    p.minggu <= cfg.mingguRapor &&
    !p.flags.alumni
  )
    s.mapel -= 0.8;
  if (paksa === "burnout") {
    // burnout: materi mulai terlupa
    for (const k of SUBTES) s.subtes[k] *= 0.985;
    s.mapel -= 1;
  }

  // efek pasif kelas 12
  tambahStres(p, 2 + tekananP(p, cfg) + KONDISI[p.kondisi ?? "normal"].stres);
  // uang jajan masuk, lalu kebutuhan rutin dibayar
  const jajan = uangMingguanP(p, cfg);
  s.uang += jajan;
  const rutin = rutinP(p, cfg);
  const kurang = Math.max(0, rutin - s.uang);
  s.uang -= rutin - kurang;
  if (kurang > 0) {
    tambahStres(p, 4);
    s.kesehatan -= 3;
    p.log.push(
      "Uangmu habis: beberapa hari kamu melewatkan makan siang dan jalan kaki ke sekolah.",
    );
  }
  if (s.stres > 70) s.kesehatan -= 2;
  s.motivasi += (cfg.motivasiAwal[p.ekonomi] - s.motivasi) * 0.05;
  if (s.relKeluarga > 70) s.motivasi += 0.5;
  s.relKeluarga -= p.latar === "merantau" ? 1.2 : 0.6;
  s.relTeman -= 0.5;
  if (p.beasiswaMinggu > 0) p.beasiswaMinggu--;
  // momen kalender (libur, hari raya, dst.)
  const momen = momenMinggu(p.minggu);
  if (momen?.efek) {
    const e = momen.efek;
    s.stres += e.stres ?? 0;
    s.motivasi += e.motivasi ?? 0;
    s.uang += e.uang ?? 0;
    s.relKeluarga += e.relKeluarga ?? 0;
    s.relTeman += e.relTeman ?? 0;
  }
  luruhkanJenuh(p, sinergi.includes("Minggu Variatif") ? 0.8 : 1);

  let burnoutBaru = false;
  if (s.stres >= 95) {
    // makin sering burnout, makin lama pulihnya
    p.burnoutKe = (p.burnoutKe ?? 0) + 1;
    const durasi = Math.min(4, 1 + p.burnoutKe);
    p.burnoutSisa = durasi;
    s.stres = 70;
    s.motivasi -= 10;
    burnoutBaru = true;
    p.log.push(
      `Burnout${p.burnoutKe > 1 ? ` ke-${p.burnoutKe}` : ""}! Kamu kehilangan ${durasi} minggu untuk pulih, dan sebagian materi mulai terlupa.`,
    );
  }
  rapikan(p);
  // adegan cerita terjadwal didahulukan; event acak hanya jika tidak ada adegan
  const adegan = adeganMinggu(p);
  const event = adegan
    ? adeganKeEvent(adegan)
    : paksa
      ? null
      : undiEvent(p, rng, cfg);
  // kondisi minggu depan diundi sekarang supaya terlihat sebelum pemain menyusun rencana
  p.kondisi = undiKondisi(p, rng);
  const keuangan: Keuangan = {
    awal,
    biayaAksi,
    hasilKerja,
    uangJajan: jajan,
    rutin,
    kurang,
    akhir: s.uang,
  };
  return {
    keuangan,
    aksi: terjadi,
    paksaIstirahat: paksa,
    burnoutBaru,
    event,
    sinergi,
  };
}

// ---------------------------------------------------------------- ujian

export function faktorKondisi(s: Stats): number {
  let f = 1 - 0.15 * clamp((s.stres - 70) / 30, 0, 1);
  if (s.kesehatan < 30) f -= 0.15;
  return f;
}

// "Pemahaman" materi dari stat subtes, disetarakan dengan skala nilai harian.
export const pemahaman = (s: Stats) => rataSubtes(s) * 0.55;

export function ujianTKA(p: Pemain, rng: Rng): number {
  const f = faktorKondisi(p.stats);
  return (
    (p.stats.mapel * 0.35 + pemahaman(p.stats) * 0.65) *
    f *
    (1 + p.bonus.ujian) *
    (1 + rng.range(-0.08, 0.08))
  );
}

// Ujian sekolah (PTS/PAS): setengah nilai harian, setengah pemahaman materi. Kondisi badan berpengaruh.
export function ujianSekolah(
  p: Pemain,
  rng: Rng,
  jenis: "PTS" | "PAS",
): number {
  const f =
    faktorKondisi(p.stats) *
    (p.kondisi === "fokus" ? 1.05 : p.kondisi === "lelah" ? 0.96 : 1);
  let v =
    (p.stats.mapel * 0.5 + pemahaman(p.stats) * 0.5) *
    f *
    (1 + p.bonus.ujian) *
    (1 + rng.range(-0.06, 0.06));
  if (p.flags.contekLolos && !p.flags[`contekPakai`]) {
    v *= 1.08;
    p.flags.contekPakai = true;
  }
  if (p.flags.contekKetahuan && !p.flags.contekHukum) {
    v *= 0.6;
    p.flags.contekHukum = true;
  }
  p.ujianSekolah[jenis] = v;
  return v;
}

// Nilai rapor semester 5: nilai harian (tugas) 40% + PTS 30% + PAS 30%.
export function hitungRapor(p: Pemain): number {
  const u = p.ujianSekolah;
  const pts = u.PTS ?? p.stats.mapel;
  const pas = u.PAS ?? p.stats.mapel;
  return p.stats.mapel * 0.4 + pts * 0.3 + pas * 0.3;
}

export function ujianUTBK(
  p: Pemain,
  rng: Rng,
  cfg?: Config,
): Record<Subtes, number> {
  const f = faktorKondisi(p.stats);
  const n = cfg?.utbkNoise ?? 0.08;
  const skala = cfg?.utbkSkala ?? 1;
  const out = {} as Record<Subtes, number>;
  for (const k of SUBTES)
    out[k] = Math.round(
      p.stats.subtes[k] *
        f *
        skala *
        (1 + p.bonus.ujian) *
        (1 + rng.range(-n, n)),
    );
  return out;
}

// UTBK Hari H: 30% skor ditentukan jawaban pemain sendiri.
// Semua benar = skor karakter +15%, setengah benar = sama dengan kemampuan karakter, semua salah = −15%.
export const PORSI_HARI_H = 0.3;
export function terapkanHariH(
  skor: Record<Subtes, number>,
  hariH?: Partial<Record<Subtes, number>>,
): Record<Subtes, number> {
  if (!hariH) return skor;
  const out = { ...skor };
  for (const k of SUBTES) {
    const acc = hariH[k];
    if (acc === undefined) continue;
    const a = Math.max(0, Math.min(1, acc));
    out[k] = Math.round(
      skor[k] * (1 - PORSI_HARI_H + PORSI_HARI_H * (0.5 + a)),
    );
  }
  return out;
}

export function skorBerbobot(
  skor: Record<Subtes, number>,
  rumpun: Rumpun,
  cfg: Config,
): number {
  const w = cfg.bobotRumpun[rumpun];
  return SUBTES.reduce((a, k) => a + skor[k] * w[k], 0);
}

// ---------------------------------------------------------------- anggaran (untuk UI)

export function biayaAksi(id: string, cfg: Config, p?: Pemain): number {
  return id === "bimbel"
    ? p
      ? biayaBimbelP(p, cfg)
      : cfg.biayaBimbel
    : id === "hiburan"
      ? cfg.biayaHiburan
      : 0;
}

// Proyeksi saldo per slot sesuai urutan slot. Aksi yang tidak terjangkau ditandai.
export function proyeksiAnggaran(p: Pemain, rencana: Aksi[], cfg: Config) {
  let saldo = p.stats.uang;
  const slot = rencana.map((a) => {
    const gratis = a.id === "bimbel" && p.beasiswaMinggu > 0;
    const biaya = (gratis ? 0 : biayaAksi(a.id, cfg, p)) + biayaOpsi(a.opsi);
    const cukup = saldo >= biaya;
    if (cukup) saldo -= biaya;
    if (a.id === "kerja") saldo += upahKerjaP(p, cfg);
    return { biaya, cukup, gratis, saldoSesudah: saldo };
  });
  const sesudahJajan = saldo + uangMingguanP(p, cfg) - rutinP(p, cfg);
  return {
    slot,
    saldoAkhir: Math.max(0, sesudahJajan),
    kurangRutin: Math.max(0, -sesudahJajan),
  };
}

// Pratinjau efek satu aksi tanpa mengubah pemain: jalankan di salinan lalu bandingkan.
// Dipakai kartu aksi untuk menampilkan ringkasan perubahan ("PU +4 · Stres −3").
export type EfekRingkas = { kunci: string; nilai: number };
export function pratinjauEfek(
  p: Pemain,
  aksi: Aksi,
  cfg: Config,
  keBerapa = 0,
): EfekRingkas[] {
  const salin = structuredClone(p);
  jalankanAksi(salin, aksi, cfg, keBerapa);
  const a = p.stats;
  const b = salin.stats;
  const out: EfekRingkas[] = [];
  for (const k of SUBTES)
    out.push({ kunci: k, nilai: b.subtes[k] - a.subtes[k] });
  const lain = [
    "mapel",
    "prestasi",
    "portofolio",
    "stres",
    "kesehatan",
    "motivasi",
    "relTeman",
    "relKeluarga",
    "uang",
  ] as const;
  for (const k of lain) out.push({ kunci: k, nilai: b[k] - a[k] });
  const bobot = (e: EfekRingkas) =>
    e.kunci === "uang"
      ? Math.abs(e.nilai) / 10_000
      : e.kunci === "mapel" ||
          e.kunci === "prestasi" ||
          e.kunci === "portofolio"
        ? Math.abs(e.nilai) * 3
        : Math.abs(e.nilai);
  return out.filter((e) => bobot(e) >= 0.5).sort((x, y) => bobot(y) - bobot(x));
}
