// "Reuni 5 tahun kemudian": epilog penutup yang memakai hasil nyata angkatanmu.
// Deterministik dari seed, jadi kode tantangan yang sama menghasilkan reuni yang sama.
import { namaKampus, Rng, type Agen, type Hasil } from "../engine";
import type { Sesi } from "./sesi";

export interface BarisReuni {
  nama: string;
  peran: string; // mis. "Kamu", "Sahabatmu", "Teman sekelas"
  ikon: string;
  teks: string;
  tokoh?: "nadia" | "bima";
}

const KARIER: Record<string, { ikon: string; teks: string[] }> = {
  KED: {
    ikon: "🩺",
    teks: [
      "sedang koas, tidur 4 jam sehari tapi bahagia",
      "baru disumpah jadi dokter dan langsung bertugas di puskesmas daerah",
    ],
  },
  TI: {
    ikon: "💻",
    teks: [
      "jadi software engineer di startup yang kantornya punya bean bag",
      "membangun aplikasi sendiri yang dipakai ribuan pelajar",
    ],
  },
  D4TI: {
    ikon: "💻",
    teks: [
      "jadi teknisi jaringan andalan di perusahaan telekomunikasi",
      "membuka jasa pembuatan website bersama teman kuliah",
    ],
  },
  SIP: {
    ikon: "🏗️",
    teks: [
      "ikut membangun jembatan di luar Jawa",
      "jadi pengawas proyek gedung sekolah baru",
    ],
  },
  BIO: {
    ikon: "🔬",
    teks: [
      "meneliti tanaman obat di laboratorium kampus",
      "lanjut S2 dengan beasiswa penelitian",
    ],
  },
  HUK: {
    ikon: "⚖️",
    teks: [
      "jadi pengacara muda di lembaga bantuan hukum",
      "sedang bersiap ujian advokat sambil magang di firma hukum",
    ],
  },
  MAN: {
    ikon: "📈",
    teks: [
      "merintis usaha kopi yang sudah punya tiga cabang",
      "jadi management trainee di perusahaan besar",
    ],
  },
  PSI: {
    ikon: "🧠",
    teks: [
      "lanjut profesi psikolog dan aktif di layanan konseling remaja",
      "jadi HR yang terkenal paling sabar di kantornya",
    ],
  },
  AKT: {
    ikon: "🧾",
    teks: [
      "jadi auditor yang hafal semua tenggat pajak",
      "mengurus keuangan usaha keluarganya sampai berkembang",
    ],
  },
  D4AK: {
    ikon: "🧾",
    teks: ["jadi staf keuangan di BUMN", "membuka jasa pembukuan untuk UMKM"],
  },
  DKV: {
    ikon: "🎨",
    teks: [
      "jadi desainer grafis lepas dengan klien dari luar negeri",
      "karyanya dipajang di pameran ilustrasi nasional",
    ],
  },
  MUS: {
    ikon: "🎵",
    teks: [
      "mengajar musik dan manggung tiap akhir pekan",
      "lagunya diputar di radio lokal",
    ],
  },
};
const TANPA_KAMPUS = [
  {
    ikon: "🔁",
    teks: "ikut gap year, lolos tahun berikutnya, dan sekarang justru paling semangat di angkatannya",
  },
  {
    ikon: "🛵",
    teks: "memilih bekerja dulu, menabung, lalu kuliah sambil kerja",
  },
  { ikon: "🧑‍🍳", teks: "membuka usaha makanan yang laris di dekat kampus" },
];

function kode(pid?: string) {
  return pid?.split(":")[1] ?? "";
}

function karier(
  rng: Rng,
  h: Hasil | undefined,
  sesi: Sesi,
): { ikon: string; teks: string } {
  if (!h?.diterima || !h.prodiId) return rng.pick(TANPA_KAMPUS);
  const k = KARIER[kode(h.prodiId)] ?? {
    ikon: "🎓",
    teks: ["lulus tepat waktu dan bekerja di bidangnya"],
  };
  const kampus = namaKampus(
    sesi.kat.kampusById.get(sesi.kat.prodiById.get(h.prodiId)!.kampusId)!.nama,
  );
  return { ikon: k.ikon, teks: `lulusan ${kampus}, kini ${rng.pick(k.teks)}` };
}

export function reuni(sesi: Sesi): BarisReuni[] {
  const rng = new Rng((sesi.seed * 97 + 5) >>> 0);
  const p = sesi.pemain;
  const out: BarisReuni[] = [];
  const kamu = karier(rng, sesi.manusia.akhir, sesi);
  out.push({
    nama: p.nama.split(" ")[0],
    peran: "Kamu",
    ikon: kamu.ikon,
    teks: `${kamu.teks}.${p.stats.relKeluarga >= 65 ? " Tiap Lebaran, Ibu masih memamerkan fotomu ke tetangga." : ""}`,
  });

  const nadia = p.relasi.nadia;
  out.push({
    nama: "Nadia",
    peran: nadia >= 70 ? "Sahabatmu" : "Teman lama",
    ikon: "📚",
    tokoh: "nadia",
    teks:
      nadia >= 70
        ? 'jadi guru SMA. Kalian masih ngopi tiap bulan, dan dia selalu bilang tahun kelas 12 itu "tahun paling berat sekaligus paling seru".'
        : nadia >= 45
          ? "jadi peneliti pendidikan. Sesekali kalian saling membalas status."
          : "pindah ke kota lain. Kamu baru tahu kabarnya dari grup alumni.",
  });
  const bima = p.relasi.bima;
  out.push({
    nama: "Bima",
    peran: bima >= 60 ? "Rival jadi sahabat" : "Rivalmu",
    ikon: "🏆",
    tokoh: "bima",
    teks:
      bima >= 60
        ? 'kerja di bidang data. Dia yang paling heboh menyiapkan reuni ini, lengkap dengan kuis "siapa paling banyak berubah".'
        : bima >= 30
          ? "masih kompetitif seperti dulu. Dia langsung bertanya gajimu. Kalian tertawa."
          : "tidak datang ke reuni. Katanya sedang sibuk, entah sibuk apa.",
  });

  // teman asli yang dimasukkan pemain didahulukan (maks 3), sisanya teman sekelas dengan nasib berbeda
  const asli = sesi.temanAsli.slice(0, 3);
  for (const a of asli) {
    const c = karier(rng, a.akhir, sesi);
    out.push({
      nama: a.pemain.nama,
      peran: "Temanmu",
      ikon: c.ikon,
      teks: `${c.teks}.`,
    });
  }
  const bot = sesi.angkatan.agen.filter(
    (a) => a !== sesi.manusia && !asli.includes(a),
  );
  const kat = (a: Agen) => {
    const h = a.akhir;
    if (!h?.diterima || !h.prodiId) return "gagal";
    const k = sesi.kat.kampusById.get(
      sesi.kat.prodiById.get(h.prodiId)!.kampusId,
    )!;
    return k.jenis === "PTN" && (k.kategori === 1 || k.kategori === 2)
      ? "top"
      : k.jenis === "PTN"
        ? "ptn"
        : "pts";
  };
  for (const jenis of (["top", "pts", "gagal"] as const).slice(
    0,
    Math.max(0, 3 - asli.length),
  )) {
    const calon = bot.filter((a) => kat(a) === jenis);
    if (!calon.length) continue;
    const a = calon[Math.floor(rng.next() * calon.length)];
    const c = karier(rng, a.akhir, sesi);
    out.push({
      nama: a.pemain.nama,
      peran: "Teman sekelas",
      ikon: c.ikon,
      teks: `${c.teks}.`,
    });
  }
  return out;
}
