import type { Katalog } from "../data/catalog";
import type { Config } from "../config";
import type { Hasil, JenisPT, Jalur, Kategori } from "../types";

export interface KursiProdi {
  total: number;
  SNBP: number;
  SNBT: number;
  Mandiri: number; // ditambah sisa SNBP/SNBT saat seleksi Mandiri
  PTS: number;
}

// Bagi `total` kursi ke beberapa prodi sebanding bobot (largest remainder).
// Jika kursi cukup, setiap prodi dapat minimal `min`; jika tidak, prodi sepi peminat
// tidak dibuka di angkatan ini (kursi 0).
export function bagiKursi(
  total: number,
  bobot: number[],
  min: number,
): number[] {
  const n = bobot.length;
  const hasil = new Array<number>(n).fill(0);
  let sisa = total;
  if (total >= n * min) {
    hasil.fill(min);
    sisa -= n * min;
  }
  const W = bobot.reduce((a, b) => a + b, 0);
  const raw = bobot.map((w) => (sisa * w) / W);
  for (let i = 0; i < n; i++) hasil[i] += Math.floor(raw[i]);
  let kurang = total - hasil.reduce((a, b) => a + b, 0);
  const urut = raw
    .map((r, i) => ({ i, f: r - Math.floor(r), w: bobot[i] }))
    .sort((a, b) => b.f - a.f || b.w - a.w);
  for (let j = 0; kurang > 0; j = (j + 1) % n, kurang--) hasil[urut[j].i]++;
  return hasil;
}

// Kursi proporsional terhadap jumlah pemain aktif angkatan, di-reset tiap angkatan.
export function hitungKursi(
  kat: Katalog,
  cfg: Config,
  jumlahPemain: number,
): Map<string, KursiProdi> {
  const grup = new Map<string, string[]>();
  for (const p of kat.prodi) {
    const k = kat.kampusById.get(p.kampusId)!;
    const key = `${k.jenis}|${k.kategori}`;
    grup.set(key, [...(grup.get(key) ?? []), p.id]);
  }
  const totalProdi = new Map<string, number>();
  for (const [key, ids] of grup) {
    const [jenis, katStr] = key.split("|");
    const kategori = (katStr === "SV" ? "SV" : Number(katStr)) as Kategori;
    const porsi =
      jenis === "PTN" ? cfg.porsiPTN[kategori] : cfg.porsiPTS[kategori];
    if (!Number.isFinite(porsi)) {
      for (const id of ids) totalProdi.set(id, Infinity);
      continue;
    }
    const total = Math.max(0, Math.round(porsi * jumlahPemain));
    const bobot = ids.map(
      (id) =>
        (kat.popularitas.get(id) ?? 1) *
        (cfg.pengaliKursi?.[id.split(":")[1]] ?? 1),
    );
    const bagian = bagiKursi(total, bobot, cfg.kursiMinPerProdi);
    ids.forEach((id, i) => totalProdi.set(id, bagian[i]));
  }
  const out = new Map<string, KursiProdi>();
  for (const [key, ids] of grup) {
    if (key.startsWith("PTS")) {
      for (const id of ids) {
        const total = totalProdi.get(id)!;
        out.set(id, { total, SNBP: 0, SNBT: 0, Mandiri: 0, PTS: total });
      }
      continue;
    }
    // Jalur dibagi di tingkat kategori: setiap kursi diberikan ke jalur yang paling
    // tertinggal dari porsinya. Total per kategori tepat 25/45/30 walau tiap prodi
    // hanya punya 1–2 kursi (prodi kecil bisa saja hanya buka satu jalur).
    // urutan = prioritas saat seri, supaya kategori kecil (Tier 1) tetap mendapat porsi SNBP-nya
    // Dibagi terpisah per rumpun agar saintek dan soshum sama-sama punya kursi SNBP.
    const jalur = ["SNBP", "SNBT", "Mandiri"] as const;
    const perRumpun = new Map<string, string[]>();
    for (const id of ids) {
      const r = kat.prodiById.get(id)?.rumpun ?? "-";
      perRumpun.set(r, [...(perRumpun.get(r) ?? []), id]);
    }
    // diurutkan dari prodi paling sepi peminat, agar kursi SNBP tidak selalu jatuh ke Kedokteran
    for (const idsR0 of perRumpun.values()) {
      const idsR = [...idsR0].sort(
        (a, b) => (kat.popularitas.get(a) ?? 1) - (kat.popularitas.get(b) ?? 1),
      );
      const terpakai = { SNBP: 0, SNBT: 0, Mandiri: 0 };
      // Minimal 1 kursi SNBP per rumpun (bila rumpun itu punya kursi), sisanya dibulatkan ke bawah saat seri.
      const T = idsR.reduce((a, id) => a + totalProdi.get(id)!, 0);
      const qSNBP =
        T > 0
          ? Math.max(1, Math.round(T * cfg.porsiJalur.SNBP - 0.01)) / T
          : cfg.porsiJalur.SNBP;
      const sisa = (1 - qSNBP) / (cfg.porsiJalur.SNBT + cfg.porsiJalur.Mandiri);
      const porsi = {
        SNBP: qSNBP,
        SNBT: cfg.porsiJalur.SNBT * sisa,
        Mandiri: cfg.porsiJalur.Mandiri * sisa,
      };
      let n = 0;
      for (const id of idsR) {
        const total = totalProdi.get(id)!;
        const k: KursiProdi = { total, SNBP: 0, SNBT: 0, Mandiri: 0, PTS: 0 };
        for (let s = 0; s < total; s++) {
          n++;
          let pilih: (typeof jalur)[number] = "SNBT";
          let defisit = -Infinity;
          for (const j of jalur) {
            const d = n * porsi[j] - terpakai[j];
            if (d > defisit + 1e-9) {
              defisit = d;
              pilih = j;
            }
          }
          terpakai[pilih]++;
          k[pilih]++;
        }
        out.set(id, k);
      }
    }
  }
  return out;
}

// Nilai pada persentil q (0..1) dari daftar skor.
export function kuantil(sortedAsc: number[], q: number): number {
  if (sortedAsc.length === 0 || q <= 0) return -Infinity;
  const i = Math.min(
    sortedAsc.length - 1,
    Math.max(0, Math.ceil(q * sortedAsc.length) - 1),
  );
  return sortedAsc[i];
}

// Fraksi skor yang lebih kecil dari v (posisi relatif 0..1).
export function persentil(sortedAsc: number[], v: number): number {
  if (sortedAsc.length === 0) return 0;
  let lo = 0;
  let hi = sortedAsc.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (sortedAsc[m] < v) lo = m + 1;
    else hi = m;
  }
  return lo / sortedAsc.length;
}

export function lantaiPersentil(
  cfg: Config,
  jenis: JenisPT,
  kategori: Kategori,
): number {
  return jenis === "PTN" ? cfg.lantaiPTN[kategori] : cfg.lantaiPTS[kategori];
}

export interface Pelamar {
  id: string;
  pilihan: string[]; // urutan = prioritas
  skor: (prodiId: string) => number;
  tie: number; // pemecah seri ber-seed
}

export interface LaporanProdi {
  kursi: number;
  lantai: number;
  peminat: number;
  diterima: { id: string; skor: number }[]; // urut skor menurun
  skorPeminat: number[]; // urut menurun
}

// Deferred acceptance (pelamar mengajukan). Hasilnya stabil: tidak ada pemain berskor
// lebih tinggi yang kalah dari pemain berskor lebih rendah di prodi yang sama-sama dipilih.
export function deferredAcceptance(
  pelamar: Pelamar[],
  kapasitas: (prodiId: string) => number,
  lantai: (prodiId: string) => number,
  layak: (pelamar: Pelamar, prodiId: string) => boolean = () => true,
): { penempatan: Map<string, string>; laporan: Map<string, LaporanProdi> } {
  const lebihBaik = (a: Pelamar, b: Pelamar, prodiId: string) => {
    const d = a.skor(prodiId) - b.skor(prodiId);
    return d !== 0 ? d > 0 : a.tie > b.tie;
  };
  const laporan = new Map<string, LaporanProdi>();
  const lap = (prodiId: string) => {
    let l = laporan.get(prodiId);
    if (!l) {
      l = {
        kursi: kapasitas(prodiId),
        lantai: lantai(prodiId),
        peminat: 0,
        diterima: [],
        skorPeminat: [],
      };
      laporan.set(prodiId, l);
    }
    return l;
  };
  for (const a of pelamar) {
    for (const pid of new Set(a.pilihan)) {
      const l = lap(pid);
      l.peminat++;
      l.skorPeminat.push(a.skor(pid));
    }
  }
  const ditahan = new Map<string, Pelamar[]>();
  const berikut = new Map<string, number>();
  const antre = [...pelamar];
  while (antre.length) {
    const a = antre.pop()!;
    let idx = berikut.get(a.id) ?? 0;
    while (idx < a.pilihan.length) {
      const pid = a.pilihan[idx++];
      const cap = kapasitas(pid);
      if (cap <= 0 || !layak(a, pid) || a.skor(pid) < lantai(pid)) continue;
      const daftar = ditahan.get(pid) ?? [];
      daftar.push(a);
      if (daftar.length > cap) {
        let terendah = 0;
        for (let i = 1; i < daftar.length; i++)
          if (lebihBaik(daftar[terendah], daftar[i], pid)) terendah = i;
        const [keluar] = daftar.splice(terendah, 1);
        ditahan.set(pid, daftar);
        if (keluar === a) continue; // tergeser langsung, coba pilihan berikutnya
        berikut.set(a.id, idx);
        antre.push(keluar); // yang tergeser mencoba pilihan berikutnya
        break;
      }
      ditahan.set(pid, daftar);
      break;
    }
    berikut.set(a.id, idx);
  }
  const penempatan = new Map<string, string>();
  for (const [pid, daftar] of ditahan) {
    daftar.sort((x, y) => (lebihBaik(x, y, pid) ? -1 : 1));
    for (const a of daftar) penempatan.set(a.id, pid);
    lap(pid).diterima = daftar.map((a) => ({ id: a.id, skor: a.skor(pid) }));
  }
  for (const l of laporan.values()) l.skorPeminat.sort((x, y) => y - x);
  return { penempatan, laporan };
}

// Nilai batas efektif sebuah prodi setelah penempatan.
export function nilaiBatas(l: LaporanProdi): number {
  const penuh = l.diterima.length >= l.kursi && l.kursi > 0;
  const terendah = l.diterima.length
    ? l.diterima[l.diterima.length - 1].skor
    : -Infinity;
  return penuh ? Math.max(l.lantai, terendah) : l.lantai;
}

export function susunHasil(
  jalur: Jalur,
  a: Pelamar,
  penempatan: Map<string, string>,
  laporan: Map<string, LaporanProdi>,
): Hasil {
  const pid = penempatan.get(a.id);
  const rincian = a.pilihan.map((p) => {
    const l = laporan.get(p);
    return {
      prodiId: p,
      skor: a.skor(p),
      nilaiBatas: l ? nilaiBatas(l) : -Infinity,
      lolos: p === pid,
    };
  });
  if (pid) {
    const l = laporan.get(pid)!;
    const skor = a.skor(pid);
    return {
      jalur,
      rincian,
      pilihanKe: a.pilihan.indexOf(pid) + 1,
      diterima: true,
      prodiId: pid,
      urutanDiterima: l.diterima.findIndex((d) => d.id === a.id) + 1,
      // kursi tanpa batas (PTS regional): tampilkan jumlah yang diterima
      kursi: Number.isFinite(l.kursi) ? l.kursi : l.diterima.length,
      peringkatPendaftar: l.skorPeminat.filter((s) => s > skor).length + 1,
      jumlahPeminat: l.peminat,
      skor,
      // sama dengan nilai batas di daftar pilihan: kursi belum penuh = batasnya lantai minimum
      nilaiBatas: nilaiBatas(l),
    };
  }
  // ditolak: cari pilihan dengan selisih terkecil ke nilai batas
  let terbaik: Hasil = {
    jalur,
    rincian,
    diterima: false,
    skor: a.pilihan.length ? a.skor(a.pilihan[0]) : 0,
  };
  let selisihTerbaik = -Infinity;
  for (const p of new Set(a.pilihan)) {
    const l = laporan.get(p);
    if (!l || l.kursi <= 0) continue;
    const skor = a.skor(p);
    const batas = nilaiBatas(l);
    const selisih = skor - (Number.isFinite(batas) ? batas : skor);
    if (selisih > selisihTerbaik) {
      selisihTerbaik = selisih;
      terbaik = {
        jalur,
        rincian,
        diterima: false,
        skor,
        pilihanTerdekat: p,
        nilaiBatas: batas,
        selisih,
        jumlahPeminat: l.peminat,
        kursi: Number.isFinite(l.kursi) ? l.kursi : l.diterima.length,
        peringkatPendaftar: l.skorPeminat.filter((s) => s > skor).length + 1,
      };
    }
  }
  return terbaik;
}
