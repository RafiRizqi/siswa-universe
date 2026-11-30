// Mode Kelas tanpa server.
// Guru membuat KODE KELAS (seed angkatan + nama kelas). Semua siswa yang memakai kode itu
// bermain di angkatan yang sama. Di akhir permainan siswa menyalin KODE HASIL dan mengirimnya
// ke guru (mis. lewat WhatsApp); guru menempelkan kode-kode itu di Rekap Kelas.
// Kode hasil diberi checksum sederhana untuk mendeteksi salah ketik/salin, BUKAN pengaman anti-curang.
import { SUBTES, type Subtes } from "../engine/types";
import type { Sesi } from "./sesi";

export function selCsv(v: string | number): string {
  const s = String(v);
  const aman = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${aman.replaceAll('"', '""')}"`;
}

// ---------------------------------------------------------------- kode kelas

export interface IsiKelas {
  seed: number;
  nama: string; // ditampilkan, mis. "XII IPA 2"
  kode: string; // bentuk kanonik, mis. "KLS-1A2B3C-XII-IPA-2"
}

export function slugKelas(nama: string): string {
  return nama
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 16)
    .replace(/-+$/g, "");
}

export function buatKodeKelas(nama: string, seed: number): IsiKelas | null {
  const slug = slugKelas(nama);
  if (!slug) return null;
  const s = Math.abs(Math.floor(seed)) % 2_000_000_000;
  const kode = `KLS-${s.toString(36).toUpperCase()}-${slug}`;
  return { seed: s, nama: slug.replaceAll("-", " "), kode };
}

export function bacaKodeKelas(teks: string): IsiKelas | null {
  const m = teks
    .trim()
    .toUpperCase()
    .match(/^KLS-([0-9A-Z]{1,7})-([A-Z0-9](?:[A-Z0-9-]{0,14}[A-Z0-9])?)$/);
  if (!m) return null;
  const seed = parseInt(m[1], 36);
  if (!Number.isFinite(seed) || seed < 0 || seed >= 2_000_000_000) return null;
  return {
    seed,
    nama: m[2].replaceAll("-", " "),
    kode: `KLS-${m[1]}-${m[2]}`,
  };
}

// ---------------------------------------------------------------- kode hasil

export interface HasilSiswa {
  v: 1;
  k: string; // kode kelas
  n: string; // nama karakter siswa
  m: "cerita" | "sebulan";
  u: number; // total skor UTBK 7 subtes (0 bila tidak ikut UTBK)
  s: Record<Subtes, number>; // kemampuan akhir per subtes
  h: string; // hasil akhir, mis. "SNBT · UGM · Psikologi" atau "Belum diterima"
  d: 0 | 1; // diterima di mana pun
  t: 0 | 1; // diterima PTN
  e: 0 | 1; // eligible SNBP
  r: number; // nilai rapor
  q: [number, number]; // soal kilat [benar, total]
  x: number | null; // UTBK Hari H: jumlah benar (null = diserahkan / belum)
}

function checksum(teks: string): string {
  let h = 2166136261;
  for (let i = 0; i < teks.length; i++)
    h = Math.imul(h ^ teks.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36).toUpperCase().padStart(7, "0").slice(-6);
}

function keBase64(teks: string): string {
  const bytes = new TextEncoder().encode(teks);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function dariBase64(teks: string): string {
  const b = teks.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b + "===".slice((b.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function hasilDariSesi(sesi: Sesi): HasilSiswa | null {
  const kelas = sesi.opsi.kelas;
  if (!kelas || !sesi.selesai) return null;
  const p = sesi.pemain;
  const a = sesi.manusia.akhir;
  let h = "Belum diterima";
  let t: 0 | 1 = 0;
  if (a?.diterima && a.prodiId) {
    const n = sesi.namaProdi(a.prodiId);
    h = `${a.jalur} · ${n.kampus} · ${n.prodi}`;
    t = n.jenis === "PTN" ? 1 : 0;
  }
  const subtes = {} as Record<Subtes, number>;
  for (const k of SUBTES) subtes[k] = Math.round(p.stats.subtes[k]);
  const hh = sesi.hasilHariH;
  return {
    v: 1,
    k: kelas.kode,
    n: p.nama,
    m: sesi.mode,
    u: p.skorUTBK ? SUBTES.reduce((x, k) => x + p.skorUTBK![k], 0) : 0,
    s: subtes,
    h,
    d: a?.diterima ? 1 : 0,
    t,
    e: p.eligibleSNBP ? 1 : 0,
    r: Math.round(p.nilaiRapor ?? 0),
    q: [p.harian?.kilatBenar ?? 0, p.harian?.kilatTotal ?? 0],
    x: hh && !hh.serah ? hh.benar : null,
  };
}

export function buatKodeHasil(h: HasilSiswa): string {
  const isi = keBase64(JSON.stringify(h));
  return `SVH1.${isi}.${checksum(isi)}`;
}

export function bacaKodeHasil(teks: string): HasilSiswa | null {
  const m = teks.trim().match(/^SVH1\.([A-Za-z0-9_-]+)\.([0-9A-Z]{6})$/);
  if (!m || checksum(m[1]) !== m[2]) return null;
  try {
    const h = JSON.parse(dariBase64(m[1])) as HasilSiswa;
    const angkaValid = (n: unknown): n is number =>
      typeof n === "number" && Number.isFinite(n) && n >= 0;
    if (
      h?.v !== 1 ||
      typeof h.k !== "string" ||
      typeof h.n !== "string" ||
      (h.m !== "cerita" && h.m !== "sebulan") ||
      !angkaValid(h.u) ||
      !h.s ||
      typeof h.s !== "object" ||
      SUBTES.some((k) => !angkaValid(h.s[k])) ||
      (h.d !== 0 && h.d !== 1) ||
      (h.t !== 0 && h.t !== 1) ||
      (h.e !== 0 && h.e !== 1) ||
      !angkaValid(h.r)
    )
      return null;
    const q0 = Array.isArray(h.q) && angkaValid(h.q[0]) ? Math.floor(h.q[0]) : 0;
    const q1 = Array.isArray(h.q) && angkaValid(h.q[1]) ? Math.floor(h.q[1]) : 0;
    return {
      ...h,
      n: h.n.slice(0, 40),
      h: String(h.h ?? "").slice(0, 120),
      q: [q0, q1],
      x: angkaValid(h.x) ? h.x : null,
    };
  } catch {
    return null;
  }
}

// Ambil semua kode hasil dari teks tempelan (boleh bercampur pesan WhatsApp lain).
export function ambilKodeHasil(teks: string): string[] {
  return [...teks.matchAll(/SVH1\.[A-Za-z0-9_-]+\.[0-9A-Z]{6}/g)].map(
    (m) => m[0],
  );
}

// Salin teks ke clipboard; fallback untuk peramban/iframe yang memblokir Clipboard API.
export async function salinTeks(teks: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(teks);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = teks;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

// ---------------------------------------------------------------- penyimpanan lokal guru

const KUNCI_GURU = "siswa-verse-kelas-guru";
export interface DataGuru {
  kelas: IsiKelas[];
  hasil: string[]; // kode hasil yang sudah ditempel
}
export function muatGuru(): DataGuru {
  try {
    const raw = localStorage.getItem(KUNCI_GURU);
    if (raw) {
      const d = JSON.parse(raw) as DataGuru;
      if (Array.isArray(d.kelas) && Array.isArray(d.hasil))
        return {
          kelas: d.kelas.filter((k) => bacaKodeKelas(k.kode)),
          hasil: d.hasil.filter(
            (h) => typeof h === "string" && bacaKodeHasil(h),
          ),
        };
    }
  } catch {
    /* penyimpanan tidak tersedia */
  }
  return { kelas: [], hasil: [] };
}
export function simpanGuru(d: DataGuru) {
  try {
    localStorage.setItem(KUNCI_GURU, JSON.stringify(d));
  } catch {
    /* abaikan: data tetap ada selama halaman terbuka */
  }
}
