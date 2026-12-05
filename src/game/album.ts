// Album SMA: foto kenangan (polaroid) yang terkumpul dari perjalanan setiap run.
// Setiap foto punya syarat yang bisa dicek dari keadaan run; foto tersimpan permanen di profil.
import { cuacaHari, hariDalamMinggu, type FaseId } from "../engine/simulasi/cuaca";
import type { TempatId } from "../engine/data/tempat";
import type { TokohId } from "../engine/types";
import type { PoseKarakter } from "../components/Panggung";
import type { Sesi } from "./sesi";

export interface FotoAlbum {
  id: string;
  judul: string;
  petunjuk: string; // ditampilkan saat foto belum didapat
  tempat: TempatId;
  fase: FaseId;
  pose: PoseKarakter;
  hujan?: boolean;
  gelap?: boolean;
  tokoh?: TokohId;
  cek: (s: Sesi) => boolean;
}

const pakai = (s: Sesi, id: string) => (s.harian.hitungOpsi[id] ?? 0) > 0;
function pernahCuaca(s: Sesi, jenis: "hujan" | "matiLampu") {
  const akhir = Math.min(s.minggu, s.cfg.mingguUTBK);
  for (let w = s.mingguMulai; w < akhir; w++)
    for (let d = 0; d < hariDalamMinggu(s.mode, w, s.cfg); d++)
      if (cuacaHari(s.seed, w, d)[jenis]) return true;
  return false;
}

export const ALBUM: FotoAlbum[] = [
  {
    id: "hariPertama",
    judul: "Hari pertama kelas 12",
    petunjuk: "Mulai perjalanan satu tahun penuh.",
    tempat: "kelas",
    fase: "pagi",
    pose: "senang",
    cek: (s) => s.mode === "cerita" && !s.opsi.gapYear,
  },
  {
    id: "nadiaPerpus",
    judul: "Belajar bareng Nadia",
    petunjuk: "Sahabatmu sering ada di perpustakaan sore hari.",
    tempat: "perpus",
    fase: "sore",
    pose: "baca",
    tokoh: "nadia",
    cek: (s) => pakai(s, "perpus.nadia") || pakai(s, "kafe.nadia"),
  },
  {
    id: "futsalBima",
    judul: "Satu lawan satu dengan Bima",
    petunjuk: "Rivalmu menunggu di lapangan.",
    tempat: "lapangan",
    fase: "sore",
    pose: "olahraga",
    tokoh: "bima",
    cek: (s) => pakai(s, "lapangan.bima"),
  },
  {
    id: "kehujanan",
    judul: "Hujan sore itu",
    petunjuk: "Terjadi di musim hujan.",
    tempat: "taman",
    fase: "sore",
    pose: "biasa",
    hujan: true,
    cek: (s) => pernahCuaca(s, "hujan"),
  },
  {
    id: "lilin",
    judul: "Belajar ditemani lilin",
    petunjuk: "Saat listrik padam di malam hari.",
    tempat: "rumah",
    fase: "malam",
    pose: "baca",
    gelap: true,
    cek: (s) => pernahCuaca(s, "matiLampu"),
  },
  {
    id: "begadang",
    judul: "Begadang sampai subuh",
    petunjuk: "Malam yang terlalu panjang.",
    tempat: "rumah",
    fase: "malam",
    pose: "lelah",
    cek: (s) => pakai(s, "rumah.begadang"),
  },
  {
    id: "lomba17",
    judul: "Balap karung 17 Agustus",
    petunjuk: "Lomba di pekan kemerdekaan.",
    tempat: "lapangan",
    fase: "sore",
    pose: "olahraga",
    cek: (s) => pakai(s, "lapangan.lomba17"),
  },
  {
    id: "ngabuburit",
    judul: "Ngabuburit cari takjil",
    petunjuk: "Sore hari di bulan Ramadan.",
    tempat: "taman",
    fase: "sore",
    pose: "makan",
    cek: (s) => pakai(s, "taman.ngabuburit") || pakai(s, "kafe.bukber"),
  },
  {
    id: "lebaran",
    judul: "Lebaran di kampung",
    petunjuk: "Pulang ke kampung halaman saat Idulfitri.",
    tempat: "kampung",
    fase: "pagi",
    pose: "senang",
    cek: (s) => pakai(s, "kampung.silaturahmi") || pakai(s, "kampung.keluarga"),
  },
  {
    id: "kerja",
    judul: "Gaji pertama",
    petunjuk: "Bekerja paruh waktu.",
    tempat: "kerja",
    fase: "malam",
    pose: "kerja",
    cek: (s) => s.harian.kerjaMinggu > 0 || pakai(s, "kerja.sif"),
  },
  {
    id: "aha",
    judul: "Momen Aha!",
    petunjuk: "Saat sebuah materi tiba-tiba terasa jelas.",
    tempat: "perpus",
    fase: "sore",
    pose: "semangat",
    cek: (s) => (s.harian.ahaTotal ?? 0) > 0,
  },
  {
    id: "sempurna",
    judul: "Hari sempurna",
    petunjuk: "Dapatkan ⭐⭐⭐ dalam satu hari.",
    tempat: "rumah",
    fase: "malam",
    pose: "senang",
    cek: (s) => (s.harian.bintang ?? []).includes(3),
  },
  {
    id: "tryout",
    judul: "Tryout tanpa salah",
    petunjuk: "Jawab benar semua soal satu Tryout Akbar.",
    tempat: "lab",
    fase: "pagi",
    pose: "semangat",
    cek: (s) => s.pemain.tryout.some((t) => t.total > 0 && t.benar === t.total),
  },
  {
    id: "keluarga",
    judul: "Bersama di masa sulit",
    petunjuk: "Keluarga diuji, kalian bertahan bersama.",
    tempat: "rumah",
    fase: "malam",
    pose: "biasa",
    cek: (s) => !!s.pemain.krisis,
  },
  {
    id: "ruangUtbk",
    judul: "Ruang UTBK",
    petunjuk: "Kerjakan sendiri UTBK Hari H.",
    tempat: "lokasiUtbk",
    fase: "pagi",
    pose: "baca",
    cek: (s) => !!s.hasilHariH && !s.hasilHariH.serah,
  },
  {
    id: "diterima",
    judul: "Surat yang ditunggu",
    petunjuk: "Diterima di kampus mana pun.",
    tempat: "rumah",
    fase: "sore",
    pose: "senang",
    cek: (s) => !!s.manusia.akhir?.diterima,
  },
];

export function fotoBaru(sesi: Sesi, sudah: Record<string, string>): string[] {
  return ALBUM.filter((f) => !sudah[f.id])
    .filter((f) => {
      try {
        return f.cek(sesi);
      } catch {
        return false;
      }
    })
    .map((f) => f.id);
}
