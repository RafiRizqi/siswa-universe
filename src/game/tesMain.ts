// Catatan tes main: tersimpan lokal di perangkat pemain, tanpa server.
// Dipakai untuk mengetahui berapa lama satu giliran/minggu dimainkan dan di minggu mana pemain berhenti.

export const JEDA_MAKS = 90; // detik; jeda lebih lama dianggap tidak bermain (ditinggal)

export interface CatatanTesMain {
  mulai?: string; // waktu catatan pertama (ISO)
  giliran: number;
  detikAktif: number;
  perMinggu: Record<string, { detik: number; giliran: number }>;
  berhenti: { minggu: number; mode: string; tanggal: string }[];
  terakhir?: number; // ms aksi terakhir (internal)
}

export function tesBaru(): CatatanTesMain {
  return { giliran: 0, detikAktif: 0, perMinggu: {}, berhenti: [] };
}

// Satu aksi pemain (giliran, pilih tempat, belanja, tutup minggu).
export function catatAksi(
  c: CatatanTesMain | undefined,
  minggu: number,
  sekarang: number,
  giliranBaru: boolean,
): CatatanTesMain {
  const x: CatatanTesMain = c
    ? { ...c, perMinggu: { ...c.perMinggu } }
    : tesBaru();
  x.mulai ??= new Date(sekarang).toISOString();
  const jeda = x.terakhir ? (sekarang - x.terakhir) / 1000 : 0;
  const dihitung = jeda > 0 && jeda <= JEDA_MAKS ? jeda : 0;
  const kunci = String(minggu);
  const w = { ...(x.perMinggu[kunci] ?? { detik: 0, giliran: 0 }) };
  w.detik = Math.round((w.detik + dihitung) * 10) / 10;
  if (giliranBaru) w.giliran++;
  x.perMinggu[kunci] = w;
  x.detikAktif = Math.round((x.detikAktif + dihitung) * 10) / 10;
  if (giliranBaru) x.giliran++;
  x.terakhir = sekarang;
  return x;
}

// Pemain keluar ke beranda saat run belum selesai.
export function catatBerhenti(
  c: CatatanTesMain | undefined,
  minggu: number,
  mode: string,
  sekarang: number,
): CatatanTesMain {
  const x: CatatanTesMain = c ? { ...c } : tesBaru();
  x.berhenti = [
    ...x.berhenti,
    { minggu, mode, tanggal: new Date(sekarang).toISOString() },
  ].slice(-50);
  x.terakhir = undefined; // jeda sampai main lagi tidak dihitung
  return x;
}

export function ringkasTes(c: CatatanTesMain | undefined) {
  const x = c ?? tesBaru();
  const minggu = Object.entries(x.perMinggu)
    .map(([w, v]) => ({ minggu: Number(w), ...v }))
    .sort((a, b) => a.minggu - b.minggu);
  return {
    menit: Math.round(x.detikAktif / 60),
    giliran: x.giliran,
    detikPerGiliran: x.giliran
      ? Math.round((x.detikAktif / x.giliran) * 10) / 10
      : 0,
    mingguTerjauh: minggu.length ? minggu[minggu.length - 1].minggu : 0,
    minggu,
    berhenti: x.berhenti,
  };
}
