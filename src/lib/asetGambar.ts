import type { TempatId } from "../engine/data/tempat";

// Peta aset gambar latar tiap tempat di `public/gambar/tempat/`.
// Tempat yang belum didaftarkan di sini otomatis memakai ilustrasi SVG bawaan.
export const GAMBAR_TEMPAT: Record<TempatId, string> = {
  kelas: "/gambar/tempat/kelas.jpg",
  perpus: "/gambar/tempat/perpus.jpg",
  kantin: "/gambar/tempat/kantin.jpg",
  bk: "/gambar/tempat/bk.jpg",
  lab: "/gambar/tempat/lab.jpg",
  lapangan: "/gambar/tempat/lapangan.jpg",
  rumah: "/gambar/tempat/rumah.jpg",
  bimbel: "/gambar/tempat/bimbel.jpg",
  kafe: "/gambar/tempat/kafe.jpg",
  taman: "/gambar/tempat/taman.jpg",
  kerja: "/gambar/tempat/kerja.jpg",
  tokoBuku: "/gambar/tempat/tokoBuku.jpg",
  pameran: "/gambar/tempat/pameran.jpg",
  klinik: "/gambar/tempat/klinik.jpg",
  lokasiUtbk: "/gambar/tempat/lokasiUtbk.jpg",
  kampung: "/gambar/tempat/kampung.jpg",
};
