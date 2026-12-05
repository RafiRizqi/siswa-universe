import { babDariMinggu } from "../kalender";
import {
  SUBTES,
  type EkonomiTier,
  type JenisKrisis,
  type Pemain,
  type Subtes,
  type TokohId,
} from "../types";

// =====================================================================
// Cerita 12 bab (Juli–Juni) dengan tokoh tetap. Setiap adegan terjadwal di minggu
// tertentu, bisa bersyarat, dan pilihannya disimpan sebagai flag yang dibaca bab berikutnya.
// =====================================================================

export const TOKOH: Record<
  TokohId | "ibu" | "ayah" | "narasi" | "kamu",
  { nama: string; peran: string; warna: string }
> = {
  nadia: { nama: "Nadia", peran: "Sahabat sebangku", warna: "#2EC4B6" },
  bima: { nama: "Bima", peran: "Juara umum, rivalmu", warna: "#FF6B57" },
  buRatna: { nama: "Bu Ratna", peran: "Guru BK", warna: "#6A3FC9" },
  ibu: { nama: "Ibu", peran: "Orang tua", warna: "#E8A33D" },
  ayah: { nama: "Ayah", peran: "Orang tua", warna: "#3D7BE8" },
  narasi: { nama: "", peran: "", warna: "#13183A" },
  kamu: { nama: "Kamu", peran: "", warna: "#13183A" },
};
export type Pembicara = keyof typeof TOKOH;

export interface Baris {
  siapa: Pembicara;
  teks: string;
}

export interface OpsiAdegan {
  label: string;
  efek: (p: Pemain) => void;
  syarat?: (p: Pemain) => boolean;
  alasan?: string; // ditampilkan jika syarat tidak terpenuhi
}

export interface Adegan {
  id: string;
  bab: number;
  judulBab?: string; // diisi pada adegan pembuka bab
  minggu: number;
  judul: string;
  syarat?: (p: Pemain) => boolean;
  baris: (p: Pemain) => Baris[];
  opsi: OpsiAdegan[]; // opsi pertama selalu tanpa syarat (dipakai bot)
}

// ---------------------------------------------------------------- helper efek

const terlemah = (p: Pemain, n = 1): Subtes[] =>
  [...SUBTES].sort((a, b) => p.stats.subtes[a] - p.stats.subtes[b]).slice(0, n);
const naik = (p: Pemain, k: Subtes, v: number) => {
  p.stats.subtes[k] += v;
};
const naikSemua = (p: Pemain, v: number) => {
  for (const k of SUBTES) p.stats.subtes[k] += v;
};
const rel = (p: Pemain, t: TokohId, v: number) => {
  p.relasi[t] += v;
};
const flag = (p: Pemain, f: string) => {
  p.flags[f] = true;
};
const N = (s: string, p: Pemain) =>
  s.replaceAll("{nama}", p.nama.split(" ")[0]);
const L = (siapa: Pembicara, teks: string): Baris => ({ siapa, teks });

// ---------------------------------------------------------------- krisis keluarga
// Peristiwa berat yang dialami banyak siswa sungguhan. Langka (±1,2% per minggu, minggu 6–32),
// paling banyak sekali per run, jenisnya bergantung pada keadaan keluarga. Deterministik dari ID pemain.
export const PELUANG_KRISIS = 0.012;
function pecahan(teks: string): number {
  let h = 2166136261;
  for (let i = 0; i < teks.length; i++)
    h = Math.imul(h ^ teks.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}
export function jenisKrisis(p: Pemain): JenisKrisis {
  const bisa: JenisKrisis[] = ["adik"];
  if (p.ekonomi >= 2) bisa.push("phk");
  if (p.latar === "pedagang" || p.ekonomi <= 3) bisa.push("usaha");
  return bisa[Math.floor(pecahan(`krisisJenis|${p.id}`) * bisa.length)];
}
function krisisMingguIni(p: Pemain): JenisKrisis | null {
  if (p.krisis || p.minggu < 6 || p.minggu > 32) return null;
  if (pecahan(`krisis|${p.id}|${p.minggu}`) >= PELUANG_KRISIS) return null;
  return jenisKrisis(p);
}
const catatKrisis = (p: Pemain, jenis: JenisKrisis) => {
  p.krisis = { jenis, minggu: p.minggu };
  p.flags.krisis = true;
};

// ---------------------------------------------------------------- 12 bab

export const ADEGAN: Adegan[] = [
  // ============ BAB 1 · JULI
  {
    id: "b1_pembuka",
    bab: 1,
    judulBab: "Hari Pertama Kelas 12",
    minggu: 1,
    judul: "Bangku paling belakang",
    baris: (p) => [
      L(
        "narasi",
        'Senin pagi. Spanduk "Selamat Datang Kelas XII, Pejuang PTN!" sudah terpasang di gerbang sekolah.',
      ),
      L(
        "nadia",
        N(
          "{nama}! Aku sudah amankan bangku kita. Tahun terakhir, harus barengan terus pokoknya.",
          p,
        ),
      ),
      L(
        "bima",
        "Target gue cuma satu: UI. Kalian? Jangan cuma ikut-ikutan, ya.",
      ),
      L("nadia", "Dia memang gitu. Tapi... kita sebenarnya mau ke mana sih?"),
    ],
    opsi: [
      {
        label: "Pasang target setinggi mungkin",
        efek: (p) => {
          p.stats.motivasi += 6;
          p.stats.stres += 4;
          rel(p, "bima", 5);
          flag(p, "targetTinggi");
        },
      },
      {
        label: "Ajak Nadia bikin jadwal belajar bareng",
        efek: (p) => {
          rel(p, "nadia", 12);
          p.stats.relTeman += 4;
          flag(p, "jadwalBareng");
        },
      },
      {
        label: "Santai dulu, ini baru Juli",
        efek: (p) => {
          p.stats.stres -= 6;
          p.stats.motivasi -= 2;
        },
      },
    ],
  },
  {
    id: "b1_tantangan",
    bab: 1,
    minggu: 2,
    judul: "Tantangan dari Bima",
    baris: () => [
      L(
        "bima",
        "Tryout Akbar pertama minggu depan. Gimana kalau kita taruhan skor?",
      ),
      L("bima", "Yang kalah traktir es teh sebulan. Berani?"),
      L("nadia", "(berbisik) Jangan kepancing..."),
    ],
    opsi: [
      {
        label: "Terima tantangannya",
        efek: (p) => {
          flag(p, "tantanganBima");
          p.stats.motivasi += 5;
          rel(p, "bima", 5);
        },
      },
      {
        label: "Tolak dengan sopan",
        efek: (p) => {
          p.stats.stres -= 3;
          rel(p, "nadia", 3);
        },
      },
      {
        label: 'Balas: "Fokus sama nilaimu sendiri aja"',
        efek: (p) => {
          rel(p, "bima", -10);
          p.stats.motivasi += 3;
          p.stats.relTeman += 2;
        },
      },
    ],
  },

  // ============ BAB 2 · AGUSTUS
  {
    id: "b2_pembuka",
    bab: 2,
    judulBab: "Merah Putih di Lapangan",
    minggu: 4,
    judul: "Lomba tujuh belasan",
    baris: () => [
      L(
        "narasi",
        "Agustus. Lapangan sekolah penuh bendera kecil dan suara pengeras suara yang mengumumkan lomba antarkelas.",
      ),
      L(
        "nadia",
        "Kelas kita butuh panitia lomba. Ikut, yuk? Ini tujuh belasan terakhir kita di SMA.",
      ),
      L("bima", "Gue skip. Dua minggu itu bisa buat 300 soal."),
    ],
    opsi: [
      {
        label: "Skip lomba, kejar latihan soal",
        efek: (p) => {
          naik(p, terlemah(p)[0], 6);
          p.stats.relTeman -= 4;
          rel(p, "nadia", -3);
          rel(p, "bima", 4);
        },
      },
      {
        label: "Jadi panitia bareng Nadia",
        efek: (p) => {
          p.stats.relTeman += 10;
          p.stats.stres -= 8;
          p.stats.motivasi += 4;
          rel(p, "nadia", 6);
        },
      },
      {
        label: "Cukup ikut lomba tarik tambang",
        efek: (p) => {
          p.stats.stres -= 10;
          p.stats.kesehatan += 4;
          p.stats.relTeman += 5;
        },
      },
    ],
  },
  {
    id: "b2_hasilTaruhan",
    bab: 2,
    minggu: 5,
    judul: "Es teh sebulan",
    syarat: (p) => !!p.flags.tantanganBima && p.tryout.length > 0,
    baris: (p) => {
      const b = p.tryout[0].benar;
      return b >= 4
        ? [
            L(
              "bima",
              `${b} dari 5? ...Oke. Gue cuma dapat 4. Kali ini lo menang.`,
            ),
            L("nadia", "Bima traktir es teh! Sejarah baru!"),
          ]
        : [
            L("bima", `Lo dapat ${b}, gue 4. Es teh manis, jangan lupa, ya.`),
            L("narasi", "Kamu menghitung sisa uang jajanmu dalam hati."),
          ];
    },
    opsi: [
      {
        label: "Lanjut",
        efek: (p) => {
          if (p.tryout[0].benar >= 4) {
            p.stats.motivasi += 8;
            rel(p, "bima", 8);
            flag(p, "menangTaruhan");
          } else {
            p.stats.motivasi -= 2;
            p.stats.stres += 3;
            p.stats.uang = Math.max(0, p.stats.uang - 40_000);
            rel(p, "bima", 3);
          }
        },
      },
    ],
  },

  // ============ BAB 3 · SEPTEMBER
  {
    id: "b3_pembuka",
    bab: 3,
    judulBab: "Bimbel atau Tidak?",
    minggu: 9,
    judul: "Obrolan di meja makan",
    baris: (p) => [
      L(
        "narasi",
        "Malam itu Ibu membuka brosur bimbel yang dibawa pulang dari kantor.",
      ),
      p.ekonomi <= 2
        ? L(
            "ibu",
            "Paketnya empat ratus ribu sebulan, Nak. Ibu bisa usahakan, tapi bulan depan kita harus lebih hemat.",
          )
        : L(
            "ibu",
            "Teman kantor Ibu bilang bimbel ini bagus. Mau Ibu daftarkan paket bulanannya?",
          ),
      L("ayah", "Yang penting kamu yakin. Bimbel itu alat, bukan jaminan."),
    ],
    opsi: [
      {
        label: "Belajar mandiri pakai bank soal gratis",
        efek: (p) => {
          p.stats.motivasi += 3;
          flag(p, "jalurMandiri");
          rel(p, "nadia", 2);
        },
      },
      {
        label: "Ambil paket bimbel 2 bulan (Rp400.000)",
        syarat: (p) => p.stats.uang >= 400_000 || p.ekonomi >= 4,
        alasan: "Butuh Rp400.000 atau keluarga berkecukupan",
        efek: (p) => {
          if (p.ekonomi < 4) p.stats.uang -= 400_000;
          else p.stats.relKeluarga -= 2;
          p.beasiswaMinggu = Math.max(p.beasiswaMinggu, 8);
          flag(p, "paketBimbel");
        },
      },
      {
        label: "Kerja sambilan di warung Pak Darto",
        efek: (p) => {
          p.stats.uang += 150_000;
          p.stats.stres += 5;
          p.stats.relKeluarga += 5;
          flag(p, "kerjaWarung");
        },
      },
    ],
  },
  {
    id: "b3_nadiaPanik",
    bab: 3,
    minggu: 10,
    judul: "Nadia menangis di tangga",
    syarat: (p) => p.relasi.nadia >= 45,
    baris: () => [
      L(
        "narasi",
        "Jam istirahat, kamu menemukan Nadia duduk sendirian di tangga lantai dua, matanya merah.",
      ),
      L(
        "nadia",
        "Nilai ulangan kimiaku 52. Mamaku pasti marah. Kalau begini terus, aku nggak akan lolos ke mana-mana.",
      ),
    ],
    opsi: [
      {
        label: "Duduk di sampingnya dan dengarkan",
        efek: (p) => {
          rel(p, "nadia", 10);
          p.stats.stres += 2;
        },
      },
      {
        label: "Ajak belajar bareng malam ini",
        efek: (p) => {
          rel(p, "nadia", 6);
          naik(p, "PU", 4);
          p.stats.stres += 3;
          flag(p, "bantuNadia");
        },
      },
      {
        label: "Bilang kamu juga sedang sibuk",
        efek: (p) => {
          rel(p, "nadia", -10);
          p.stats.stres -= 2;
        },
      },
    ],
  },

  // ============ BAB 4 · OKTOBER
  {
    id: "b4_pembuka",
    bab: 4,
    judulBab: "Ruang BK",
    minggu: 13,
    judul: "Konsultasi dengan Bu Ratna",
    baris: (p) => [
      L(
        "buRatna",
        N(
          "Duduk, {nama}. Ibu mau tahu rencanamu. SNBP butuh rapor yang konsisten, SNBT butuh skor UTBK yang kuat.",
          p,
        ),
      ),
      L(
        "buRatna",
        "Mulai tahun ini, nilai TKA juga dipakai untuk memvalidasi rapor. TKA-nya akhir bulan ini.",
      ),
      L("buRatna", "Kamu mau fokus di mana?"),
    ],
    opsi: [
      {
        label: "Kejar SNBP: jaga rapor dan TKA",
        efek: (p) => {
          flag(p, "fokusSNBP");
          p.stats.mapel += 3;
          rel(p, "buRatna", 10);
        },
      },
      {
        label: "Fokus SNBT: perbanyak latihan soal",
        efek: (p) => {
          flag(p, "fokusSNBT");
          for (const k of terlemah(p, 2)) naik(p, k, 4);
          rel(p, "buRatna", 5);
        },
      },
      {
        label: "Coba dua-duanya",
        efek: (p) => {
          p.stats.mapel += 1.5;
          naikSemua(p, 1.5);
          p.stats.stres += 5;
          rel(p, "buRatna", 8);
        },
      },
    ],
  },
  {
    id: "b4_jelangTKA",
    bab: 4,
    minggu: 14,
    judul: "Dua minggu sebelum TKA",
    baris: (p) => [
      L(
        "narasi",
        "Kalender di dinding kamarmu sudah penuh coretan. TKA tinggal dua minggu lagi.",
      ),
      p.flags.fokusSNBP
        ? L(
            "buRatna",
            "Ingat, TKA ini penentu valid tidaknya rapormu untuk SNBP.",
          )
        : L("nadia", "TKA itu buat SNBP doang, kan? ...Kan?"),
    ],
    opsi: [
      {
        label: "Ulangi materi sekolah tiap malam",
        efek: (p) => {
          p.stats.mapel += 3;
          p.stats.stres += 4;
        },
      },
      {
        label: "Jaga tidur dan kesehatan",
        efek: (p) => {
          p.stats.kesehatan += 8;
          p.stats.stres -= 6;
        },
      },
      {
        label: "Belajar bareng Nadia di perpustakaan",
        syarat: (p) => p.relasi.nadia >= 50,
        alasan: "Kamu belum cukup dekat dengan Nadia",
        efek: (p) => {
          p.stats.mapel += 2;
          rel(p, "nadia", 5);
          p.stats.stres -= 2;
        },
      },
    ],
  },

  // ============ BAB 5 · NOVEMBER
  {
    id: "b5_pembuka",
    bab: 5,
    judulBab: "Hasil TKA",
    minggu: 17,
    judul: "Kertas hasil TKA",
    baris: (p) => {
      const tka = Math.round(p.nilaiTKA ?? 0);
      const bagus = tka >= 130;
      return [
        L("narasi", `Hasil TKA dibagikan. Nilaimu: ${tka}.`),
        bagus
          ? L(
              "buRatna",
              "Ini modal yang bagus untuk SNBP. Pertahankan ritmenya.",
            )
          : L(
              "buRatna",
              "Belum aman untuk SNBP, tapi jalan masih panjang. SNBT masih terbuka lebar.",
            ),
        p.flags.tantanganBima
          ? L(
              "bima",
              bagus
                ? "Lumayan juga lo. Tapi UTBK beda cerita."
                : "Santai, gue juga cuma beda tipis kok. ...Bercanda.",
            )
          : L("nadia", "Punyaku jelek banget. Kamu?"),
      ];
    },
    opsi: [
      {
        label: "Evaluasi diri dan susun ulang jadwal",
        efek: (p) => {
          p.stats.motivasi += 4;
        },
      },
      {
        label: "Rayakan kecil-kecilan dengan teman (Rp30.000)",
        syarat: (p) => p.stats.uang >= 30_000,
        alasan: "Uangmu kurang dari Rp30.000",
        efek: (p) => {
          p.stats.uang -= 30_000;
          p.stats.stres -= 8;
          p.stats.relTeman += 5;
          rel(p, "nadia", 3);
        },
      },
      {
        label: "Curhat ke Bu Ratna",
        efek: (p) => {
          rel(p, "buRatna", 8);
          p.stats.stres -= 5;
        },
      },
    ],
  },
  {
    id: "b5_adik",
    bab: 5,
    minggu: 20,
    judul: "Adik demam tinggi",
    baris: () => [
      L(
        "ibu",
        "Adikmu demam tinggi. Ayah masih di luar kota, Ibu harus bawa dia ke klinik malam ini.",
      ),
      L(
        "ibu",
        "Kamu bisa ikut temani? Atau kamu mau tetap belajar, nggak apa-apa.",
      ),
    ],
    opsi: [
      {
        label: "Tetap belajar, minta maaf ke Ibu",
        efek: (p) => {
          p.stats.relKeluarga -= 6;
          naik(p, terlemah(p)[0], 3);
        },
      },
      {
        label: "Temani Ibu ke klinik semalaman",
        efek: (p) => {
          p.stats.relKeluarga += 12;
          p.stats.kesehatan -= 5;
          p.stats.stres += 3;
          flag(p, "temaniIbu");
        },
      },
    ],
  },

  // ============ BAB 6 · DESEMBER
  {
    id: "b6_pembuka",
    bab: 6,
    judulBab: "Libur Akhir Semester",
    minggu: 22,
    judul: "Rencana liburan",
    baris: (p) => [
      L(
        "narasi",
        "Ujian akhir semester selesai. Rapor semester 5 akan dikunci minggu depan.",
      ),
      L(
        "ayah",
        "Libur ini Ayah dapat cuti. Mau pulang kampung sebentar? Nenek kangen.",
      ),
      p.flags.paketBimbel
        ? L(
            "nadia",
            "Bimbelmu buka kamp intensif UTBK seminggu, ya? Aku dengar seru.",
          )
        : L("nadia", "Ada kamp intensif UTBK tiga ratus ribu. Mahal sih..."),
    ],
    opsi: [
      {
        label: "Pulang kampung bersama keluarga",
        efek: (p) => {
          p.stats.relKeluarga += 12;
          p.stats.stres -= 15;
        },
      },
      {
        label: "Ikut kamp intensif UTBK (Rp300.000)",
        syarat: (p) => p.stats.uang >= 300_000,
        alasan: "Butuh Rp300.000",
        efek: (p) => {
          p.stats.uang -= 300_000;
          naikSemua(p, 5);
          p.stats.stres += 8;
        },
      },
      {
        label: "Kerja paruh waktu selama libur",
        efek: (p) => {
          p.stats.uang += 300_000;
          p.stats.stres += 6;
          p.stats.kesehatan -= 3;
        },
      },
    ],
  },
  {
    id: "b6_rapor",
    bab: 6,
    minggu: 25,
    judul: "Rapor di tangan",
    baris: (p) => {
      const r = Math.round(p.nilaiRapor ?? p.stats.mapel);
      return [
        L("narasi", `Rapor semester 5 sudah dikunci dengan nilai ${r}.`),
        r >= 115
          ? L("ayah", "Ayah bangga sama kamu. Sungguh.")
          : L("ibu", "Nggak apa-apa. Yang penting kamu sudah berusaha, kan?"),
      ];
    },
    opsi: [
      {
        label: "Peluk orang tua dan berterima kasih",
        efek: (p) => {
          p.stats.relKeluarga += 6;
          p.stats.motivasi += 3;
        },
      },
      {
        label: "Diam saja, masih kepikiran target",
        efek: (p) => {
          p.stats.motivasi += 2;
          p.stats.stres += 3;
        },
      },
    ],
  },

  // ============ BAB 7 · JANUARI
  {
    id: "b7_eligible",
    bab: 7,
    judulBab: "Daftar Eligible",
    minggu: 26,
    judul: "Nama di papan pengumuman",
    syarat: (p) => p.eligibleSNBP === true,
    baris: (p) => [
      L(
        "narasi",
        "Daftar siswa eligible SNBP ditempel di depan ruang guru. Namamu ada di sana.",
      ),
      L(
        "buRatna",
        N(
          "Selamat, {nama}. Sekarang pilihan prodimu harus cermat. Jangan cuma ikut gengsi.",
          p,
        ),
      ),
      L(
        "nadia",
        p.relasi.nadia >= 60
          ? "Aku juga masuk! Kita bisa saling bantu pilih prodi."
          : "Selamat, ya.",
      ),
    ],
    opsi: [
      {
        label: "Tetap latihan UTBK sebagai cadangan",
        efek: (p) => {
          p.stats.motivasi += 5;
        },
      },
      {
        label: "Konsultasi pilihan prodi dengan Bu Ratna",
        efek: (p) => {
          rel(p, "buRatna", 10);
          flag(p, "konsulSNBP");
          p.stats.stres -= 3;
        },
      },
    ],
  },
  {
    id: "b7_tidakEligible",
    bab: 7,
    judulBab: "Daftar Eligible",
    minggu: 26,
    judul: "Nama yang tidak ada",
    syarat: (p) => p.eligibleSNBP === false,
    baris: () => [
      L(
        "narasi",
        "Daftar eligible SNBP ditempel di depan ruang guru. Kamu membacanya dua kali. Namamu tidak ada.",
      ),
      L("nadia", "Aku... masuk. Maaf, aku nggak tahu harus bilang apa."),
      L(
        "buRatna",
        "Jalurmu sekarang SNBT. Banyak yang justru lebih kuat di jalur ini.",
      ),
    ],
    opsi: [
      {
        label: "Ucapkan selamat ke Nadia dengan tulus",
        efek: (p) => {
          rel(p, "nadia", 10);
          p.stats.motivasi += 3;
        },
      },
      {
        label: "Pergi tanpa bicara",
        efek: (p) => {
          rel(p, "nadia", -8);
          p.stats.stres += 4;
          p.stats.motivasi += 2;
        },
      },
    ],
  },
  {
    id: "b7_bimaGoyah",
    bab: 7,
    minggu: 29,
    judul: "Bima di parkiran",
    baris: (p) => [
      L(
        "narasi",
        "Pulang sekolah, kamu melihat Bima duduk di motornya, tidak bergerak, menatap ponselnya.",
      ),
      L(
        "bima",
        p.relasi.bima >= 40
          ? "Bokap gue bilang kalau nggak UI, mending nggak usah kuliah. Capek, bro."
          : "Ngapain lo lihat-lihat? ...Udah, sana.",
      ),
    ],
    opsi: [
      {
        label: "Biarkan dia, ini kesempatan menyalip",
        efek: (p) => {
          p.stats.motivasi += 5;
          rel(p, "bima", -5);
        },
      },
      {
        label: "Ajak Bima beli gorengan dan ngobrol",
        efek: (p) => {
          rel(p, "bima", 15);
          p.stats.stres -= 4;
          flag(p, "temanBima");
        },
      },
    ],
  },

  // ============ BAB 8 · FEBRUARI
  {
    id: "b8_pembuka",
    bab: 8,
    judulBab: "Pilihan Siapa?",
    minggu: 30,
    judul: "Harapan orang tua",
    baris: () => [
      L(
        "ayah",
        "Ayah sudah tanya teman kantor. Akuntansi itu paling aman, lapangan kerjanya luas.",
      ),
      L("ibu", "Atau Kedokteran, Nak. Biar bisa bantu keluarga besar."),
      L("narasi", "Prodi yang kamu inginkan tidak ada di daftar mereka."),
    ],
    opsi: [
      {
        label: "Ikuti pilihan orang tua",
        efek: (p) => {
          p.stats.relKeluarga += 10;
          p.stats.motivasi -= 6;
          flag(p, "turutiOrtu");
        },
      },
      {
        label: "Jelaskan pilihanmu baik-baik",
        efek: (p) => {
          if (p.stats.relKeluarga >= 50) {
            p.stats.motivasi += 8;
            p.stats.relKeluarga += 2;
            flag(p, "didukungOrtu");
          } else {
            p.stats.relKeluarga -= 8;
            p.stats.motivasi += 4;
          }
        },
      },
      {
        label: "Kompromi: satu pilihan untuk mereka",
        efek: (p) => {
          p.stats.relKeluarga += 5;
          p.stats.motivasi += 2;
          flag(p, "kompromi");
        },
      },
    ],
  },
  {
    id: "b8_nadiaPilihan",
    bab: 8,
    minggu: 33,
    judul: "Prodi yang sama",
    syarat: (p) => p.relasi.nadia >= 60,
    baris: () => [
      L(
        "nadia",
        "Aku kepikiran milih prodi yang sama kayak kamu. Biar bisa bareng terus.",
      ),
      L("nadia", "Tapi kalau kursinya sedikit, kita malah saling geser, ya?"),
    ],
    opsi: [
      {
        label: "Nggak apa-apa, kita berjuang bareng",
        efek: (p) => {
          rel(p, "nadia", 8);
          p.stats.motivasi += 3;
        },
      },
      {
        label: "Sarankan dia pilih sesuai minatnya sendiri",
        efek: (p) => {
          rel(p, "nadia", 4);
          rel(p, "buRatna", 3);
          flag(p, "nadiaMandiri");
        },
      },
    ],
  },

  // ============ BAB 9 · MARET
  {
    id: "b9_pembuka",
    bab: 9,
    judulBab: "Menunggu SNBP",
    minggu: 34,
    judul: "Hitung mundur",
    baris: (p) => [
      L(
        "narasi",
        "Pengumuman SNBP akhir bulan ini. UTBK tinggal tujuh minggu.",
      ),
      p.eligibleSNBP
        ? L("nadia", "Aku nggak bisa tidur mikirin pengumuman SNBP.")
        : L(
            "bima",
            "Gue nggak eligible juga. Jadi sekarang kita sama-sama di SNBT.",
          ),
    ],
    opsi: [
      {
        label: "Kurangi main HP, fokus penuh",
        efek: (p) => {
          p.stats.motivasi += 4;
          p.stats.stres += 3;
        },
      },
      {
        label: "Jaga ritme belajar dan istirahat",
        efek: (p) => {
          p.stats.stres -= 5;
        },
      },
      {
        label: "Minta tips UTBK ke Bu Ratna",
        syarat: (p) => p.relasi.buRatna >= 50,
        alasan: "Kamu belum cukup dekat dengan Bu Ratna",
        efek: (p) => {
          for (const k of terlemah(p, 2)) naik(p, k, 3);
        },
      },
    ],
  },
  {
    id: "b9_hasilSNBP",
    bab: 9,
    minggu: 38,
    judul: "Setelah pengumuman",
    baris: (p) => [
      L(
        "narasi",
        p.eligibleSNBP
          ? "Pengumuman SNBP sudah keluar. Namamu tidak ada di daftar lulus."
          : "Pengumuman SNBP sudah keluar. Grup kelas ramai ucapan selamat untuk teman-teman yang lolos.",
      ),
      L(
        "nadia",
        p.relasi.nadia >= 50
          ? "UTBK tiga minggu lagi. Kita belum selesai."
          : "...",
      ),
    ],
    opsi: [
      {
        label: "Bangkit: UTBK tinggal tiga minggu",
        efek: (p) => {
          p.stats.motivasi += 8;
        },
      },
      {
        label: "Ambil satu hari untuk sedih",
        efek: (p) => {
          p.stats.stres -= 10;
          p.stats.motivasi += 2;
        },
      },
    ],
  },

  // ============ BAB 10 · APRIL
  {
    id: "b10_pembuka",
    bab: 10,
    judulBab: "Pekan UTBK",
    minggu: 39,
    judul: "Dua minggu terakhir",
    baris: () => [
      L(
        "narasi",
        "Lokasi tes UTBK sudah diumumkan. Kamu dapat jadwal di gelombang kedua.",
      ),
      L(
        "buRatna",
        "Di dua minggu terakhir, kondisi badan sama pentingnya dengan materi.",
      ),
    ],
    opsi: [
      {
        label: "Simulasi UTBK terakhir",
        efek: (p) => {
          naikSemua(p, 2.5);
          p.stats.stres += 6;
        },
      },
      {
        label: "Istirahat total, jaga kondisi",
        efek: (p) => {
          p.stats.stres -= 14;
          p.stats.kesehatan += 10;
        },
      },
      {
        label: "Belajar bareng Nadia",
        syarat: (p) => p.relasi.nadia >= 60,
        alasan: "Kamu belum cukup dekat dengan Nadia",
        efek: (p) => {
          naikSemua(p, 1.5);
          p.stats.stres -= 6;
          rel(p, "nadia", 5);
        },
      },
    ],
  },
  {
    id: "b10_malamUTBK",
    bab: 10,
    minggu: 40,
    judul: "Malam sebelum UTBK",
    baris: (p) => [
      L("ibu", "Bekalmu sudah Ibu siapkan. Kartu peserta, KTP, sudah dicek?"),
      L("ayah", "Apa pun hasilnya, rumah ini tetap rumahmu."),
      p.relasi.nadia >= 50
        ? L("nadia", "Besok kita pasti bisa. Kabari aku setelah selesai, ya!")
        : L("narasi", "Ponselmu sepi malam ini."),
    ],
    opsi: [
      {
        label: "Tidur lebih awal",
        efek: (p) => {
          p.stats.kesehatan += 6;
          p.stats.stres -= 6;
        },
      },
      {
        label: "Baca rangkuman sekali lagi",
        efek: (p) => {
          naik(p, "PU", 2);
          p.stats.stres += 3;
        },
      },
      {
        label: "Telepon Nadia, saling menyemangati",
        syarat: (p) => p.relasi.nadia >= 50,
        alasan: "Kamu belum cukup dekat dengan Nadia",
        efek: (p) => {
          p.stats.stres -= 8;
          rel(p, "nadia", 5);
        },
      },
    ],
  },

  // ============ BAB 11 · MEI
  {
    id: "b11_pembuka",
    bab: 11,
    judulBab: "Menunggu",
    minggu: 43,
    judul: "Minggu-minggu yang panjang",
    baris: () => [
      L(
        "narasi",
        "UTBK sudah lewat. Yang tersisa hanya menunggu, dan menunggu ternyata lebih melelahkan daripada belajar.",
      ),
      L("ibu", "Daripada melamun, bantu Ibu jualan kue di pasar pagi, yuk."),
    ],
    opsi: [
      {
        label: "Siapkan rencana B: Mandiri & PTS",
        efek: (p) => {
          flag(p, "rencanaB");
          p.stats.motivasi += 3;
        },
      },
      {
        label: "Bantu Ibu jualan",
        efek: (p) => {
          p.stats.relKeluarga += 10;
          p.stats.uang += 100_000;
        },
      },
      {
        label: "Main bareng teman-teman",
        efek: (p) => {
          p.stats.stres -= 12;
          p.stats.relTeman += 6;
        },
      },
    ],
  },
  {
    id: "b11_hasilSNBT",
    bab: 11,
    minggu: 46,
    judul: "Layar yang berwarna merah",
    baris: (p) => [
      L(
        "narasi",
        "Pengumuman SNBT. Kamu menatap layar lama sekali sebelum berani menggulirnya.",
      ),
      L("narasi", "Tidak lolos."),
      p.flags.rencanaB
        ? L(
            "buRatna",
            "Kamu sudah siapkan rencana B. Sekarang saatnya dipakai.",
          )
        : L(
            "ayah",
            "Masih ada jalur Mandiri dan swasta. Kita bicarakan sama-sama.",
          ),
    ],
    opsi: [
      {
        label: "Daftar Mandiri dan PTS",
        efek: (p) => {
          p.stats.motivasi += 5;
        },
      },
      {
        label: "Menyendiri dulu di kamar",
        efek: (p) => {
          p.stats.stres -= 6;
          p.stats.relKeluarga -= 2;
        },
      },
    ],
  },

  // ============ BAB 12 · JUNI
  {
    id: "b12_pembuka",
    bab: 12,
    judulBab: "Persimpangan",
    minggu: 48,
    judul: "Biaya kuliah",
    baris: (p) => [
      L(
        "ayah",
        "Kita perlu bicara soal biaya Mandiri. Uang pangkalnya tidak kecil.",
      ),
      L(
        "ibu",
        p.ekonomi >= 4
          ? "Insyaallah ada. Yang penting kamu pilih yang benar-benar kamu mau."
          : "Tabungan kita ada, tapi harus dipikirkan matang-matang.",
      ),
    ],
    opsi: [
      {
        label: "Bicarakan pilihan dengan jujur",
        efek: (p) => {
          p.stats.relKeluarga += 8;
        },
      },
      {
        label: "Ambil kerja tambahan untuk menabung",
        efek: (p) => {
          p.stats.uang += 200_000;
          p.stats.stres += 5;
        },
      },
    ],
  },

  // ============ RUTE TOKOH (muncul jika relasi cukup dekat)
  {
    id: "r_ratnaMentor",
    bab: 5,
    minggu: 18,
    judul: "Tawaran Bu Ratna",
    syarat: (p) => p.relasi.buRatna >= 55,
    baris: (p) => [
      L(
        "buRatna",
        N(
          "{nama}, Ibu perhatikan kamu serius. Ibu buka kelas persiapan sore untuk beberapa siswa. Kamu mau ikut?",
          p,
        ),
      ),
      L(
        "buRatna",
        "Bukan bimbel. Kita bahas strategi, cara membaca soal, dan cara mengatur diri.",
      ),
    ],
    opsi: [
      {
        label: "Ikut kelas sore Bu Ratna",
        efek: (p) => {
          flag(p, "ruteRatna");
          rel(p, "buRatna", 10);
          p.stats.mapel += 2;
          p.stats.stres += 2;
        },
      },
      {
        label: "Terima kasih, Bu. Saya belajar sendiri dulu",
        efek: (p) => {
          rel(p, "buRatna", 2);
        },
      },
    ],
  },
  {
    id: "r_nadiaJanji",
    bab: 6,
    minggu: 24,
    judul: "Janji di atap sekolah",
    syarat: (p) => p.relasi.nadia >= 70,
    baris: () => [
      L(
        "narasi",
        "Hari terakhir sebelum libur. Nadia mengajakmu naik ke atap sekolah, tempat yang sebenarnya dilarang.",
      ),
      L(
        "nadia",
        "Apa pun hasilnya nanti, janji ya, kita nggak saling ninggalin. Kalau satu jatuh, yang lain narik.",
      ),
    ],
    opsi: [
      {
        label: "Janji",
        efek: (p) => {
          flag(p, "ruteNadia");
          rel(p, "nadia", 8);
          p.stats.motivasi += 5;
        },
      },
      {
        label: 'Tertawa: "Drama banget, Nad"',
        efek: (p) => {
          rel(p, "nadia", -4);
          p.stats.stres -= 3;
        },
      },
    ],
  },
  {
    id: "r_bimaBelajar",
    bab: 8,
    minggu: 32,
    judul: "Bima mengetuk pintu",
    syarat: (p) => !!p.flags.temanBima && p.relasi.bima >= 45,
    baris: () => [
      L(
        "bima",
        "Gue... boleh belajar bareng lo? Di rumah gue nggak bisa fokus. Bokap terus nanya skor.",
      ),
      L("bima", "Gue jago PK, lo bisa ajarin gue literasi. Deal?"),
    ],
    opsi: [
      {
        label: "Deal. Belajar bareng tiap Sabtu",
        efek: (p) => {
          flag(p, "ruteBima");
          rel(p, "bima", 12);
          naik(p, "PK", 4);
          naik(p, "PM", 3);
          p.stats.stres += 2;
        },
      },
      {
        label: "Maaf, aku lebih fokus kalau sendiri",
        efek: (p) => {
          rel(p, "bima", -3);
        },
      },
    ],
  },
  {
    id: "r_ratnaSurat",
    bab: 9,
    minggu: 35,
    judul: "Surat rekomendasi",
    syarat: (p) => !!p.flags.ruteRatna && p.relasi.buRatna >= 65,
    baris: (p) => [
      L(
        "buRatna",
        N(
          "Ibu sudah tulis surat rekomendasi untukmu. Isinya tentang kegigihanmu, bukan cuma nilaimu.",
          p,
        ),
      ),
      L(
        "buRatna",
        "Lampirkan di portofolio prestasimu. Ibu percaya sama kamu.",
      ),
    ],
    opsi: [
      {
        label: "Terima dengan haru",
        efek: (p) => {
          p.stats.prestasi += 4;
          p.stats.motivasi += 6;
          rel(p, "buRatna", 5);
          flag(p, "suratRatna");
        },
      },
    ],
  },
  {
    id: "r_bimaUTBK",
    bab: 11,
    minggu: 42,
    judul: "Selesai UTBK",
    syarat: (p) => !!p.flags.ruteBima,
    baris: () => [
      L(
        "bima",
        "Gue keluar ruang tes dan yang pertama gue cari malah lo. Aneh, ya.",
      ),
      L("bima", "Apa pun hasilnya, makasih. Tahun ini gue nggak sendirian."),
    ],
    opsi: [
      {
        label: "Tos",
        efek: (p) => {
          rel(p, "bima", 10);
          p.stats.stres -= 6;
        },
      },
    ],
  },
  {
    id: "r_ayahCerita",
    bab: 11,
    minggu: 44,
    judul: "Cerita Ayah",
    syarat: (p) => p.stats.relKeluarga >= 70,
    baris: () => [
      L(
        "ayah",
        "Dulu Ayah juga gagal masuk kampus impian. Ayah kerja dua tahun, baru kuliah malam.",
      ),
      L("ayah", "Kampus itu pintu, Nak. Tapi bukan satu-satunya pintu."),
    ],
    opsi: [
      {
        label: "Peluk Ayah",
        efek: (p) => {
          flag(p, "ruteKeluarga");
          p.stats.relKeluarga += 8;
          p.stats.stres -= 8;
        },
      },
    ],
  },
];

// ---------------------------------------------------------------- adegan reaktif
// Muncul sekali saat kondisi tertentu terjadi, di minggu tanpa adegan terjadwal.

export interface AdeganReaktif extends Omit<Adegan, "minggu"> {
  kapan: (p: Pemain) => boolean;
}

export const ADEGAN_REAKTIF: AdeganReaktif[] = [
  {
    id: "x_stres",
    bab: 0,
    judul: "Kepala yang penuh",
    kapan: (p) => p.stats.stres >= 85,
    baris: (p) => [
      L(
        "narasi",
        "Kamu membaca soal yang sama lima kali dan tetap tidak mengerti. Tanganmu gemetar.",
      ),
      p.relasi.nadia >= 50
        ? L(
            "nadia",
            "Kamu kelihatan capek banget. Sehari istirahat nggak akan bikin kamu gagal, kok.",
          )
        : L("ibu", "Nak, wajahmu pucat. Istirahat dulu, ya."),
    ],
    opsi: [
      {
        label: "Ambil jeda sehari penuh",
        efek: (p) => {
          p.stats.stres -= 15;
          p.stats.motivasi += 2;
        },
      },
      {
        label: "Paksakan, tinggal sedikit lagi",
        efek: (p) => {
          p.stats.motivasi += 3;
          p.stats.stres += 3;
        },
      },
    ],
  },
  {
    id: "x_bokek",
    bab: 0,
    judul: "Dompet kosong",
    kapan: (p) => p.stats.uang < 10_000 && p.minggu > 3,
    baris: () => [
      L(
        "narasi",
        "Kamu membuka dompet. Hanya ada struk belanja dan selembar dua ribuan yang lecek.",
      ),
    ],
    opsi: [
      {
        label: "Jual barang bekas di marketplace",
        efek: (p) => {
          p.stats.uang += 80_000;
          p.stats.stres += 2;
        },
      },
      {
        label: "Minta tambahan ke orang tua",
        syarat: (p) => p.stats.relKeluarga >= 50,
        alasan: "Hubunganmu dengan orang tua sedang renggang",
        efek: (p) => {
          p.stats.uang += 100_000;
          p.stats.relKeluarga -= 3;
        },
      },
      {
        label: "Puasa jajan seminggu",
        efek: (p) => {
          p.stats.stres += 3;
          p.stats.kesehatan -= 2;
        },
      },
    ],
  },
  {
    id: "x_keluarga",
    bab: 0,
    judul: "Pintu kamar yang tertutup",
    kapan: (p) => p.stats.relKeluarga < 30,
    baris: () => [
      L(
        "narasi",
        "Sudah berhari-hari kamu makan di kamar. Malam ini Ibu mengetuk pintu.",
      ),
      L("ibu", "Ibu nggak marah. Ibu cuma kangen ngobrol sama kamu."),
    ],
    opsi: [
      {
        label: "Buka pintu dan cerita semuanya",
        efek: (p) => {
          p.stats.relKeluarga += 15;
          p.stats.stres -= 6;
        },
      },
      {
        label: "Bilang sedang sibuk belajar",
        efek: (p) => {
          p.stats.relKeluarga -= 5;
        },
      },
    ],
  },
  {
    id: "x_motivasi",
    bab: 0,
    judul: "Untuk apa semua ini?",
    kapan: (p) => p.stats.motivasi < 30,
    baris: (p) => [
      L(
        "narasi",
        "Kamu menatap langit-langit kamar. Semua target terasa jauh dan tidak masuk akal.",
      ),
      p.relasi.buRatna >= 50
        ? L(
            "buRatna",
            "Coba tulis lagi alasanmu ingin kuliah. Bukan alasan orang lain. Alasanmu.",
          )
        : L("narasi", "Tidak ada yang tahu kamu sedang begini."),
    ],
    opsi: [
      {
        label: "Tulis ulang alasanmu di buku catatan",
        efek: (p) => {
          p.stats.motivasi += 12;
        },
      },
      {
        label: "Main game sampai larut",
        efek: (p) => {
          p.stats.stres -= 8;
          p.stats.kesehatan -= 3;
          p.stats.motivasi += 3;
        },
      },
    ],
  },
  {
    id: "x_sakit",
    bab: 0,
    judul: "Badan protes",
    kapan: (p) => p.stats.kesehatan < 30,
    baris: () => [
      L(
        "narasi",
        "Kepalamu pusing tiap bangun tidur. Badanmu sudah memberi tanda sejak lama.",
      ),
    ],
    opsi: [
      {
        label: "Periksa ke puskesmas (Rp30.000)",
        syarat: (p) => p.stats.uang >= 30_000,
        alasan: "Uangmu kurang dari Rp30.000",
        efek: (p) => {
          p.stats.uang -= 30_000;
          p.stats.kesehatan += 18;
        },
      },
      {
        label: "Minum obat warung dan tidur",
        efek: (p) => {
          p.stats.kesehatan += 6;
        },
      },
    ],
  },
  {
    id: "x_burnout",
    bab: 0,
    judul: "Setelah burnout",
    kapan: (p) => (p.burnoutKe ?? 0) >= 1,
    baris: (p) => [
      L(
        "narasi",
        "Dua minggu kamu nyaris tidak bisa membuka buku. Rasanya seperti mesin yang mogok.",
      ),
      p.relasi.nadia >= 45
        ? L(
            "nadia",
            "Aku bawain catatan yang kamu lewatkan. Pelan-pelan aja, ya.",
          )
        : L("narasi", "Catatan pelajaran yang tertinggal menumpuk di meja."),
    ],
    opsi: [
      {
        label: "Susun jadwal baru yang lebih manusiawi",
        efek: (p) => {
          p.stats.motivasi += 6;
          p.stats.stres -= 5;
          flag(p, "jadwalBaru");
        },
      },
      {
        label: "Kejar ketertinggalan secepatnya",
        efek: (p) => {
          for (const k of terlemah(p, 2)) naik(p, k, 3);
          p.stats.stres += 8;
        },
      },
    ],
  },
  {
    id: "x_lonjakan",
    bab: 0,
    judul: "Lonjakan tryout",
    kapan: (p) =>
      p.tryout.length >= 2 &&
      p.tryout[p.tryout.length - 1].benar === 5 &&
      p.tryout[p.tryout.length - 2].benar <= 2,
    baris: () => [
      L("bima", "Lima dari lima? Bulan lalu lo cuma dua. Lo les di mana?"),
      L("nadia", "Dia belajar sendiri, tahu!"),
    ],
    opsi: [
      {
        label: "Senyum saja",
        efek: (p) => {
          p.stats.motivasi += 8;
          rel(p, "bima", 5);
        },
      },
    ],
  },
  {
    id: "x_jenuh",
    bab: 0,
    judul: "Bosan setengah mati",
    kapan: (p) => (p.jenuh?.akademik ?? 0) >= 70,
    baris: () => [
      L(
        "narasi",
        "Rumus-rumus di buku mulai terlihat seperti cacing. Kamu sudah melakukan hal yang sama berminggu-minggu.",
      ),
      L(
        "buRatna",
        "Otak juga butuh variasi. Ganti cara belajar, ganti suasana, atau ajak teman.",
      ),
    ],
    opsi: [
      {
        label: "Belajar di taman kota hari ini",
        efek: (p) => {
          for (const k of Object.keys(p.jenuh)) p.jenuh[k] *= 0.5;
          p.stats.stres -= 4;
        },
      },
      {
        label: "Tetap di meja belajar",
        efek: (p) => {
          p.stats.motivasi -= 2;
        },
      },
    ],
  },
  {
    id: "x_teman",
    bab: 0,
    judul: "Makan siang sendirian",
    kapan: (p) => p.stats.relTeman < 25,
    baris: () => [
      L(
        "narasi",
        "Jam istirahat. Meja kantin penuh tawa, tapi tidak ada yang memanggil namamu.",
      ),
    ],
    opsi: [
      {
        label: "Duduk di meja Nadia",
        efek: (p) => {
          p.stats.relTeman += 10;
          rel(p, "nadia", 5);
        },
      },
      {
        label: "Makan sambil baca catatan",
        efek: (p) => {
          p.stats.stres += 2;
        },
      },
    ],
  },
  {
    id: "k_phk",
    bab: 0,
    judul: "Ayah pulang lebih awal",
    kapan: (p) => krisisMingguIni(p) === "phk",
    baris: () => [
      L(
        "narasi",
        "Hari Selasa, Ayah sudah di rumah jam dua siang. Sepatunya masih di kaki, dan ia lama menatap lantai.",
      ),
      L(
        "ayah",
        "Kantor Ayah mengurangi karyawan. Nama Ayah ada di daftar itu.",
      ),
      L(
        "ibu",
        "Kita masih bisa, Nak. Tapi mulai sekarang kita harus jauh lebih hemat.",
      ),
      L(
        "narasi",
        "Malam itu kamu tidak bisa tidur. Kamu memikirkan biaya kuliah yang tiba-tiba terasa jauh.",
      ),
    ],
    opsi: [
      {
        label: "Bilang ke Ayah: aku bisa lebih hemat",
        efek: (p) => {
          catatKrisis(p, "phk");
          p.ekonomi = Math.max(1, p.ekonomi - 1) as EkonomiTier;
          p.stats.stres += 8;
          p.stats.relKeluarga += 6;
        },
      },
      {
        label: "Kerja paruh waktu di akhir pekan",
        efek: (p) => {
          catatKrisis(p, "phk");
          p.ekonomi = Math.max(1, p.ekonomi - 1) as EkonomiTier;
          p.stats.uang += 150_000;
          p.stats.stres += 10;
          p.stats.relKeluarga += 10;
          p.stats.motivasi += 3;
        },
      },
      {
        label: "Tanya Bu Ratna soal KIP Kuliah",
        efek: (p) => {
          catatKrisis(p, "phk");
          p.ekonomi = Math.max(1, p.ekonomi - 1) as EkonomiTier;
          p.stats.stres += 5;
          p.relasi.buRatna += 6;
          flag(p, "kipkPrioritas");
          p.log.push(
            "Bu Ratna mencatat namamu. Saat pendaftaran KIP Kuliah dibuka, kamu yang pertama dikabari.",
          );
        },
      },
    ],
  },
  {
    id: "k_usaha",
    bab: 0,
    judul: "Warung yang makin sepi",
    kapan: (p) => krisisMingguIni(p) === "usaha",
    baris: () => [
      L(
        "narasi",
        "Sejak minimarket baru buka di ujung gang, warung Ibu makin sepi. Rak camilan masih penuh sampai sore.",
      ),
      L("ibu", "Hari ini cuma lima pembeli. Ibu bingung harus bagaimana."),
      L("ayah", "Sudah, kamu fokus sekolah saja. Ini urusan orang tua."),
    ],
    opsi: [
      {
        label: "Bantu jaga warung sepulang sekolah",
        efek: (p) => {
          catatKrisis(p, "usaha");
          p.stats.relKeluarga += 10;
          p.stats.stres += 6;
          p.stats.uang += 60_000;
        },
      },
      {
        label: "Buatkan promosi di media sosial",
        efek: (p) => {
          catatKrisis(p, "usaha");
          p.stats.stres += 4;
          if (p.stats.subtes.PBM + p.stats.relTeman >= 220) {
            p.stats.uang += 200_000;
            p.stats.relKeluarga += 12;
            p.log.push(
              "Unggahanmu ramai dibagikan teman sekelas. Warung Ibu kembali didatangi pembeli.",
            );
          } else {
            p.stats.relKeluarga += 6;
            p.log.push(
              "Promosimu belum banyak yang lihat, tapi Ibu senang kamu peduli.",
            );
          }
        },
      },
      {
        label: "Janji membalas dengan lolos PTN",
        efek: (p) => {
          catatKrisis(p, "usaha");
          p.stats.motivasi += 8;
          p.stats.stres += 5;
          p.stats.relKeluarga -= 2;
        },
      },
    ],
  },
  {
    id: "k_adik",
    bab: 0,
    judul: "Adik dirawat",
    kapan: (p) => krisisMingguIni(p) === "adik",
    baris: () => [
      L(
        "narasi",
        "Panas adikmu tidak turun selama tiga hari. Dokter bilang demam berdarah, dan ia harus dirawat inap.",
      ),
      L(
        "ibu",
        "Ibu jaga di rumah sakit malam ini. Kamu di rumah dulu, ya. Jangan lupa makan.",
      ),
      L(
        "narasi",
        "Rumah terasa sepi. Buku latihanmu terbuka, tapi pikiranmu ada di bangsal anak.",
      ),
    ],
    opsi: [
      {
        label: "Bergantian menjaga adik",
        efek: (p) => {
          catatKrisis(p, "adik");
          p.stats.relKeluarga += 12;
          p.stats.stres += 8;
          p.stats.kesehatan -= 6;
          p.stats.motivasi += 2;
        },
      },
      {
        label: "Pakai tabunganmu untuk bantu biaya",
        syarat: (p) => p.stats.uang >= 100_000,
        alasan: "Tabunganmu belum cukup (minimal Rp100.000)",
        efek: (p) => {
          catatKrisis(p, "adik");
          p.stats.uang -= Math.min(p.stats.uang, 250_000);
          p.stats.relKeluarga += 14;
          p.stats.stres += 4;
        },
      },
      {
        label: "Tetap belajar dan kirim pesan semangat",
        efek: (p) => {
          catatKrisis(p, "adik");
          p.stats.relKeluarga -= 4;
          p.stats.stres += 6;
          p.stats.motivasi -= 2;
        },
      },
    ],
  },
];

// ---------------------------------------------------------------- gap year
// Untuk alumni yang mencoba lagi tahun depan. Tidak ada sekolah, tidak ada SNBP.

export const ADEGAN_GAP: Adegan[] = [
  {
    id: "g_pembuka",
    bab: 1,
    judulBab: "Tahun Kedua",
    minggu: 1,
    judul: "Kalender yang kosong",
    baris: (p) => [
      L(
        "narasi",
        "Juli lagi. Tapi kali ini tidak ada seragam, tidak ada bel sekolah, tidak ada bangku di sebelah Nadia.",
      ),
      L(
        "ibu",
        N(
          "Kamu yakin mau coba lagi tahun ini, {nama}? Ibu dukung, asal kamu jaga dirimu.",
          p,
        ),
      ),
    ],
    opsi: [
      {
        label: "Yakin. Kali ini dengan rencana",
        efek: (p) => {
          p.stats.motivasi += 8;
          flag(p, "gapRencana");
        },
      },
      {
        label: "Belum tahu. Jalani saja dulu",
        efek: (p) => {
          p.stats.stres -= 5;
        },
      },
    ],
  },
  {
    id: "g_ospek",
    bab: 2,
    minggu: 6,
    judul: "Foto ospek di Instagram",
    baris: () => [
      L(
        "narasi",
        'Linimasa penuh foto teman-teman berjas almamater. Nadia mengunggah foto dengan caption "Hari pertama kuliah!".',
      ),
      L(
        "nadia",
        "(pesan) Aku kangen kamu di kelas. Semangat ya, tahun ini punyamu.",
      ),
    ],
    opsi: [
      {
        label: 'Balas: "Tunggu aku tahun depan"',
        efek: (p) => {
          p.stats.motivasi += 6;
          rel(p, "nadia", 6);
        },
      },
      {
        label: "Matikan media sosial sementara",
        efek: (p) => {
          p.stats.stres -= 6;
          p.stats.relTeman -= 3;
        },
      },
    ],
  },
  {
    id: "g_kerja",
    bab: 4,
    minggu: 13,
    judul: "Kerja atau belajar penuh?",
    baris: () => [
      L(
        "ayah",
        "Ada lowongan jaga toko teman Ayah, tiga hari seminggu. Lumayan buat biaya daftar ulang nanti.",
      ),
    ],
    opsi: [
      {
        label: "Ambil kerjanya",
        efek: (p) => {
          p.stats.uang += 400_000;
          p.stats.stres += 5;
          p.stats.relKeluarga += 4;
        },
      },
      {
        label: "Fokus belajar penuh",
        efek: (p) => {
          for (const k of terlemah(p, 2)) naik(p, k, 4);
        },
      },
    ],
  },
  {
    id: "g_reuni",
    bab: 6,
    minggu: 23,
    judul: "Reuni kecil",
    baris: () => [
      L("bima", "Kita kumpul di warung bakso dekat sekolah. Lo harus datang."),
      L("narasi", "Kamu ragu. Mereka semua sudah mahasiswa."),
    ],
    opsi: [
      {
        label: "Datang",
        efek: (p) => {
          p.stats.relTeman += 10;
          p.stats.stres -= 8;
          rel(p, "bima", 5);
        },
      },
      {
        label: "Tidak datang",
        efek: (p) => {
          p.stats.motivasi += 2;
          p.stats.relTeman -= 3;
        },
      },
    ],
  },
  {
    id: "g_ragu",
    bab: 8,
    minggu: 31,
    judul: "Tetangga bertanya",
    baris: () => [
      L(
        "narasi",
        'Tetangga bertanya "Sekarang kuliah di mana?" untuk kesekian kalinya.',
      ),
      L("ibu", "Biarkan saja. Mereka tidak tahu perjuanganmu."),
    ],
    opsi: [
      {
        label: "Jawab jujur dan tegak",
        efek: (p) => {
          p.stats.motivasi += 5;
        },
      },
      {
        label: "Hindari keluar rumah",
        efek: (p) => {
          p.stats.stres += 4;
        },
      },
    ],
  },
  {
    id: "g_utbk",
    bab: 10,
    minggu: 40,
    judul: "Kesempatan kedua",
    baris: () => [
      L(
        "ayah",
        "Ini bukan pengulangan, Nak. Ini kesempatan yang kamu bangun sendiri.",
      ),
      L(
        "narasi",
        "Kartu peserta UTBK-mu tergeletak di meja, sama seperti tahun lalu. Tapi kamu bukan orang yang sama.",
      ),
    ],
    opsi: [
      {
        label: "Tidur lebih awal",
        efek: (p) => {
          p.stats.kesehatan += 6;
          p.stats.stres -= 8;
        },
      },
      {
        label: "Baca catatan kesalahan tahun lalu",
        efek: (p) => {
          for (const k of terlemah(p, 2)) naik(p, k, 2);
        },
      },
    ],
  },
];

// Adegan yang menunggu di minggu ini (paling banyak satu): terjadwal dulu, lalu reaktif.
export function adeganMinggu(p: Pemain): Adegan | null {
  const jadwal = p.flags.alumni ? ADEGAN_GAP : ADEGAN;
  for (const a of jadwal) {
    if (a.minggu !== p.minggu) continue;
    if (p.flags[`ev_${a.id}`]) continue;
    if (p.flags.alumni && a.id.startsWith("b")) continue;
    if (a.syarat && !a.syarat(p)) continue;
    return a;
  }
  for (const r of ADEGAN_REAKTIF) {
    if (p.flags[`ev_${r.id}`] || !r.kapan(p)) continue;
    return { ...r, minggu: p.minggu, bab: babDariMinggu(p.minggu) };
  }
  return null;
}

// Semua id adegan (untuk penanda "sudah pernah dibaca").
export const SEMUA_ADEGAN_ID = [
  ...ADEGAN,
  ...ADEGAN_REAKTIF,
  ...ADEGAN_GAP,
].map((a) => a.id);

// ---------------------------------------------------------------- epilog

export { SEMUA_ENDING, tentukanEnding, type Ending } from "./ending";

export function epilog(
  p: Pemain,
  lolos: { kampus: string; prodi: string } | null,
): Baris[] {
  const out: Baris[] = [];
  out.push(
    L(
      "narasi",
      lolos
        ? `Bulan Agustus nanti, kamu resmi menjadi mahasiswa ${lolos.prodi} di ${lolos.kampus}.`
        : "Tahun ini belum ada kursi untukmu. Tapi cerita ini belum selesai.",
    ),
  );
  const n = p.relasi.nadia;
  out.push(
    n >= 70
      ? L(
          "nadia",
          "Apa pun yang terjadi, kamu sahabat terbaikku. Janji kita tetap ketemu tiap libur, ya!",
        )
      : n >= 45
        ? L("nadia", "Semoga sukses di tempat barumu. Kabari aku sesekali.")
        : L(
            "narasi",
            "Kamu dan Nadia makin jarang bertukar kabar. Kadang kamu bertanya-tanya, apa yang terjadi di antara kalian.",
          ),
  );
  const b = p.relasi.bima;
  if (p.flags.ruteRatna && p.relasi.buRatna >= 60)
    out.push(
      L(
        "buRatna",
        "Ibu sudah lama jadi guru BK. Murid seperti kamu yang membuat Ibu bertahan.",
      ),
    );
  out.push(
    p.flags.ruteBima && b >= 60
      ? L(
          "bima",
          "Sabtu depan kita tetap belajar bareng, ya? Bercanda. ...Tapi kalau mau, gue traktir es teh.",
        )
      : b >= 60 || p.flags.temanBima
        ? L(
            "bima",
            "Thanks udah jadi saingan yang bikin gue nggak berhenti. Dan... thanks soal gorengan waktu itu.",
          )
        : b >= 30
          ? L(
              "bima",
              "Ketemu lagi di dunia kerja nanti. Lihat siapa yang lebih sukses.",
            )
          : L("narasi", "Bima tidak pernah membalas pesan perpisahanmu."),
  );
  out.push(
    p.stats.relKeluarga >= 65
      ? L(
          "ibu",
          "Ibu dan Ayah bangga, bukan karena kampusnya, tapi karena kamu berjuang sampai akhir.",
        )
      : p.stats.relKeluarga >= 40
        ? L(
            "ayah",
            "Tahun ini berat untuk kita semua. Terima kasih sudah bertahan.",
          )
        : L(
            "narasi",
            "Rumah terasa sunyi. Ada banyak hal yang belum sempat kamu bicarakan dengan orang tuamu.",
          ),
  );
  return out;
}
