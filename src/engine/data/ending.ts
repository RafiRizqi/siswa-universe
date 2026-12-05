import type { Pemain } from "../types";

export interface Ending {
  id: string;
  judul: string;
  ket: string;
}

// Ending ditentukan oleh hasil seleksi + hubunganmu dengan orang-orang di sekitarmu.
export function tentukanEnding(
  p: Pemain,
  lolos: { jalur: string; tier: number | "SV"; jenis: "PTN" | "PTS" } | null,
): Ending {
  const n = p.relasi.nadia;
  const kel = p.stats.relKeluarga;
  const top =
    !!lolos &&
    lolos.jenis === "PTN" &&
    typeof lolos.tier === "number" &&
    lolos.tier <= 2;
  if (!lolos) {
    if (n >= 70 || kel >= 70 || p.flags.ruteKeluarga)
      return {
        id: "tidakSendirian",
        judul: "Tidak Sendirian",
        ket: "Kursi belum didapat, tapi orang-orang terdekatmu tetap di sisimu.",
      };
    return {
      id: "rencanaB",
      judul: "Tahun Depan Masih Ada",
      ket: "Belum ada kursi tahun ini. Gap year bisa jadi babak kedua.",
    };
  }
  if (top && n < 40 && kel < 40)
    return {
      id: "sendiriPuncak",
      judul: "Sendiri di Puncak",
      ket: "Kampus impian tercapai, tapi kamu kehilangan banyak orang di perjalanan.",
    };
  if (top && p.flags.ruteNadia && n >= 70)
    return {
      id: "puncakBersama",
      judul: "Sahabat Sampai Puncak",
      ket: "Kamu dan Nadia menepati janji di atap sekolah.",
    };
  if (p.flags.ruteBima && p.relasi.bima >= 60)
    return {
      id: "rivalKawan",
      judul: "Rival Jadi Kawan",
      ket: "Persaingan yang berubah jadi persahabatan.",
    };
  if (p.flags.ruteRatna && p.relasi.buRatna >= 70)
    return {
      id: "muridKebanggaan",
      judul: "Murid Kebanggaan",
      ket: "Bu Ratna menyimpan fotomu di meja BK.",
    };
  if (kel >= 80 || p.flags.ruteKeluarga)
    return {
      id: "anakKebanggaan",
      judul: "Kebanggaan Keluarga",
      ket: "Rumah adalah tempat kemenanganmu dirayakan paling keras.",
    };
  if (lolos.jalur === "Mandiri" || lolos.jalur === "PTS")
    return {
      id: "jalanLain",
      judul: "Jalan Lain Menuju Mimpi",
      ket: "Bukan jalur pertama, tapi tetap jalanmu sendiri.",
    };
  return {
    id: "babakBaru",
    judul: "Babak Baru",
    ket: "Satu tahun selesai. Cerita berikutnya dimulai.",
  };
}

export const SEMUA_ENDING = [
  "puncakBersama",
  "rivalKawan",
  "muridKebanggaan",
  "anakKebanggaan",
  "sendiriPuncak",
  "jalanLain",
  "babakBaru",
  "tidakSendirian",
  "rencanaB",
];
