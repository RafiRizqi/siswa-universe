import type { Pembicara } from "../engine/data/cerita";
import type { TempatId } from "../engine/data/tempat";

// Peta aset gambar latar tiap tempat di `public/gambar/tempat/`.
// Tempat yang belum didaftarkan di sini otomatis memakai ilustrasi SVG bawaan.
export const GAMBAR_TEMPAT: Record<TempatId, string> = {
  kelas: "/gambar/tempat/kelas.webp",
  perpus: "/gambar/tempat/perpus.webp",
  kantin: "/gambar/tempat/kantin.webp",
  bk: "/gambar/tempat/bk.webp",
  lab: "/gambar/tempat/lab.webp",
  lapangan: "/gambar/tempat/lapangan.webp",
  rumah: "/gambar/tempat/rumah.webp",
  bimbel: "/gambar/tempat/bimbel.webp",
  kafe: "/gambar/tempat/kafe.webp",
  taman: "/gambar/tempat/taman.webp",
  kerja: "/gambar/tempat/kerja.webp",
  tokoBuku: "/gambar/tempat/tokoBuku.webp",
  pameran: "/gambar/tempat/pameran.webp",
  klinik: "/gambar/tempat/klinik.webp",
  lokasiUtbk: "/gambar/tempat/lokasiUtbk.webp",
  kampung: "/gambar/tempat/kampung.webp",
};

// Peta aset potret tokoh di `public/gambar/tokoh/`.
// Pembicara yang belum didaftarkan (mis. narasi) otomatis memakai avatar SVG bawaan.
export const GAMBAR_TOKOH: Partial<Record<Pembicara, string>> = {
  nadia: "/gambar/tokoh/nadia.webp",
  bima: "/gambar/tokoh/bima.webp",
  buRatna: "/gambar/tokoh/buRatna.webp",
  ibu: "/gambar/tokoh/ibu.webp",
  ayah: "/gambar/tokoh/ayah.webp",
  kamu: "/gambar/tokoh/kamu.webp",
};
