import { DEFAULT_CONFIG as C } from "../engine/config";
import type { AksiId, Subtes } from "../engine/types";

export const AKSI: {
  id: AksiId;
  label: string;
  ket: string;
  butuhSubtes?: boolean;
}[] = [
  {
    id: "belajar",
    label: "Belajar mandiri",
    ket: "Subtes naik · stres +3",
    butuhSubtes: true,
  },
  {
    id: "bimbel",
    label: "Bimbel",
    ket: "Subtes naik besar · berbayar · stres +4",
    butuhSubtes: true,
  },
  {
    id: "tugas",
    label: "Kerjakan PR & tugas",
    ket: "Nilai harian naik (40% rapor) · stres +2",
  },
  {
    id: "kelompok",
    label: "Belajar kelompok",
    ket: "Subtes naik · teman +3 · butuh relasi teman 40",
    butuhSubtes: true,
  },
  { id: "istirahat", label: "Istirahat", ket: "Stres −10 · kesehatan +6" },
  { id: "hiburan", label: "Hiburan", ket: "Stres −16 · motivasi +2 · Rp20rb" },
  { id: "olahraga", label: "Olahraga", ket: "Kesehatan +8 · stres −7" },
  { id: "bantuOrtu", label: "Bantu orang tua", ket: "Relasi keluarga +7" },
  { id: "kerja", label: "Kerja sambilan", ket: "Uang +Rp80rb · stres +6" },
  {
    id: "olimpiade",
    label: "Latihan olimpiade",
    ket: "Poin prestasi (SNBP) · PK & PM naik",
  },
  {
    id: "berkarya",
    label: "Latihan berkarya",
    ket: "Portofolio seni (untuk ISI)",
  },
  { id: "santai", label: "Bersantai", ket: "Stres −4" },
];
export const labelAksi = (id: AksiId) => AKSI.find((a) => a.id === id)!.label;

export const SUBTES_PENDEK: Record<Subtes, string> = {
  PU: "Penalaran Umum",
  PPU: "Pengetahuan Umum",
  PBM: "Bacaan & Menulis",
  PK: "Kuantitatif",
  LBI: "Lit. B. Indonesia",
  LBE: "Lit. B. Inggris",
  PM: "Penalaran Mat.",
};

export const SLOT_LABEL = ["Sepulang sekolah", "Malam", "Akhir pekan"];

const BULAN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];
// Minggu 1 = pertengahan Juli (awal tahun ajaran).
export function labelBulan(minggu: number): string {
  const awal = Date.UTC(2026, 6, 13);
  const d = new Date(awal + (minggu - 1) * 7 * 864e5);
  return BULAN[d.getUTCMonth()];
}

export const AGENDA = [
  { minggu: C.mingguPTS, nama: "Ujian tengah semester (PTS)" },
  { minggu: C.mingguTKA, nama: "Tes Kemampuan Akademik (TKA)" },
  { minggu: C.mingguPAS, nama: "Ujian akhir semester (PAS)" },
  { minggu: C.mingguRapor, nama: "Rapor semester 5 dikunci" },
  { minggu: C.mingguSNBP, nama: "Pengumuman SNBP" },
  { minggu: C.mingguUTBK, nama: "UTBK" },
  { minggu: C.mingguSNBT, nama: "Pengumuman SNBT" },
  { minggu: C.mingguMandiri, nama: "Seleksi Mandiri & PTS" },
];

const AGENDA_LENGKAP = [
  ...AGENDA,
  ...C.mingguTryout.map((m, i) => ({
    minggu: m,
    nama: `Tryout Akbar #${i + 1}`,
  })),
].sort((a, b) => a.minggu - b.minggu);

export function agendaBerikut(minggu: number) {
  return AGENDA_LENGKAP.find((a) => a.minggu >= minggu);
}

export const rupiah = (n: number) =>
  `Rp${Math.round(n).toLocaleString("id-ID")}`;
export const bulat = (n: number) => Math.round(n).toLocaleString("id-ID");

export const EKONOMI = [
  {
    tier: 1,
    nama: "Sederhana",
    ket: "Uang jajan kecil, motivasi awal tinggi, tekanan orang tua ringan. Bisa dapat beasiswa bimbel.",
  },
  {
    tier: 2,
    nama: "Pas-pasan",
    ket: "Uang jajan terbatas, motivasi cukup tinggi.",
  },
  { tier: 3, nama: "Menengah", ket: "Seimbang di semua sisi." },
  {
    tier: 4,
    nama: "Berkecukupan",
    ket: "Bisa rutin bimbel & Mandiri, tapi ekspektasi orang tua lebih berat.",
  },
  {
    tier: 5,
    nama: "Mampu",
    ket: "Uang melimpah untuk bimbel & kampus mahal, motivasi awal rendah, tekanan tinggi.",
  },
] as const;

export const NAMA_JALUR: Record<string, string> = {
  SNBP: "SNBP",
  SNBT: "SNBT",
  Mandiri: "Seleksi Mandiri",
  PTS: "Seleksi PTS",
};
