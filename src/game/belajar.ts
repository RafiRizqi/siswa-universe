// Rapor Belajar Nyata: diagnosis kemampuan PEMAIN (bukan karakter) dari soal yang benar-benar dijawab:
// soal kilat, Tryout Akbar, dan UTBK Hari H. Dilengkapi saran belajar & rencana 14 hari untuk UTBK sungguhan.
import { SUBTES, SUBTES_NAMA, type Subtes } from "../engine";
import type { Sesi } from "./sesi";

export interface DiagnosisSubtes {
  k: Subtes;
  benar: number;
  total: number;
  akurasi: number | null; // null = belum cukup data
}

export const MIN_SOAL_PER_SUBTES = 2;

export function diagnosisNyata(sesi: Sesi): {
  per: DiagnosisSubtes[];
  total: number;
  benar: number;
  lemah: Subtes[];
  kuat: Subtes[];
} {
  const hit = {} as Record<Subtes, [number, number]>;
  for (const k of SUBTES) hit[k] = [0, 0];
  const tambah = (k: Subtes, ok: boolean) => {
    hit[k][0] += ok ? 1 : 0;
    hit[k][1] += 1;
  };
  // soal kilat
  for (const [k, v] of Object.entries(sesi.harian.kilatSubtes ?? {}))
    if (v) {
      hit[k as Subtes][0] += v[0];
      hit[k as Subtes][1] += v[1];
    }
  // tryout yang dijawab sendiri (bukan minggu yang berjalan otomatis)
  for (const t of sesi.pemain.tryout)
    if (t.minggu >= sesi.mingguMulai && t.hasil)
      t.subtes.forEach((k, i) => tambah(k, !!t.hasil![i]));
  // UTBK Hari H
  const hh = sesi.hasilHariH;
  if (hh && !hh.serah) {
    const soal = sesi.soalHariH();
    soal.forEach((q, i) => tambah(q.subtes, hh.jawaban[i] === q.kunci));
  }
  const per = SUBTES.map((k) => ({
    k,
    benar: hit[k][0],
    total: hit[k][1],
    akurasi: hit[k][1] >= MIN_SOAL_PER_SUBTES ? hit[k][0] / hit[k][1] : null,
  }));
  const cukup = per.filter((d) => d.akurasi !== null);
  const urut = [...cukup].sort((a, b) => a.akurasi! - b.akurasi!);
  return {
    per,
    total: per.reduce((a, d) => a + d.total, 0),
    benar: per.reduce((a, d) => a + d.benar, 0),
    lemah: urut
      .slice(0, 2)
      .filter((d) => d.akurasi! < 0.75)
      .map((d) => d.k),
    kuat: urut
      .slice(-2)
      .reverse()
      .filter((d) => d.akurasi! >= 0.6)
      .map((d) => d.k),
  };
}

// Saran belajar nyata per subtes UTBK-SNBT.
export const SARAN: Record<Subtes, { fokus: string; latihan: string }> = {
  PU: {
    fokus: "silogisme, penalaran analitik (urutan & posisi), dan pola bilangan",
    latihan:
      "Kerjakan 10 soal logika per hari. Tulis premis sebagai diagram sebelum memilih jawaban.",
  },
  PPU: {
    fokus: "makna kata dalam konteks, sinonim/antonim, dan ide pokok paragraf",
    latihan:
      "Baca satu artikel opini per hari, lalu tulis ulang ide pokoknya dalam satu kalimat.",
  },
  PBM: {
    fokus:
      "ejaan (PUEBI/EYD), kalimat efektif, kata baku, dan kepaduan paragraf",
    latihan:
      "Latih 15 soal kalimat efektif per hari dan hafalkan daftar kata baku yang sering keluar.",
  },
  PK: {
    fokus: "aritmetika, perbandingan, peluang, statistika dasar, dan aljabar",
    latihan:
      "Ulang rumus dasar, lalu kerjakan 10 soal hitungan cepat per hari dengan timer 1,5 menit per soal.",
  },
  LBI: {
    fokus: "simpulan bacaan, maksud penulis, dan hubungan antarparagraf",
    latihan:
      "Biasakan membaca pertanyaan dulu, baru teksnya. Kerjakan 2 bacaan panjang per hari.",
  },
  LBE: {
    fokus: "main idea, inference, vocabulary in context, dan tujuan penulis",
    latihan:
      "Baca 1 artikel bahasa Inggris per hari dan catat 5 kosakata baru beserta kalimatnya.",
  },
  PM: {
    fokus: "soal cerita matematika, persentase, rasio, dan membaca data/grafik",
    latihan:
      "Ubah setiap soal cerita jadi persamaan sebelum menghitung. Kerjakan 8 soal per hari.",
  },
};

// Rencana 14 hari: subtes terlemah dapat porsi terbesar, diselingi pengulangan & tryout mandiri.
export function rencana14Hari(lemah: Subtes[]): string[] {
  const a = lemah[0] ?? "PK";
  const b = lemah[1] ?? (a === "PU" ? "PM" : "PU");
  return [
    `Hari 1–3: ${a} (${SUBTES_NAMA[a]}). Ulang konsep dasar: ${SARAN[a].fokus}.`,
    `Hari 4–5: ${b} (${SUBTES_NAMA[b]}). Fokus pada ${SARAN[b].fokus}.`,
    "Hari 6: tryout mandiri penuh dengan waktu sungguhan, lalu catat setiap soal yang salah.",
    "Hari 7: istirahat aktif. Ulang catatan kesalahan saja, tidur cukup.",
    `Hari 8–10: campuran ${a} & ${b}. ${SARAN[a].latihan}`,
    "Hari 11–12: subtes literasi (LBI & LBE): 2 bacaan per hari dengan timer.",
    "Hari 13: tryout mandiri kedua. Bandingkan dengan hari 6.",
    "Hari 14: ringan saja. Ulang rumus & catatan, siapkan perlengkapan, tidur lebih awal.",
  ];
}
