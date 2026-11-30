import {
  Angkatan,
  buatAgen,
  buatAgenBot,
  buatKatalog,
  buatPemain,
  bonusKosong,
  buatKode,
  DEFAULT_CONFIG,
  MODIFIER,
  modifierDariSeed,
  persentil,
  TANTANGAN,
  terapkanModifier,
  Rng,
  skorBerbobot,
  SUBTES,
  type Agen,
  type Bonus,
  type Keuangan,
  type Config,
  type DaerahId,
  type DefEvent,
  type LatarId,
  type ModifierId,
  type TantanganId,
  type Subtes,
  type EkonomiTier,
  type Hasil,
  type InfoPilih,
  type Jalur,
  type Katalog,
  type Kebijakan,
  type Pemain,
  type RencanaMinggu,
  type Rumpun,
  type StatAngkatan,
  type Stats,
  type KondisiId,
  type Momen,
  momenMinggu,
  rataSubtes,
  acakUlangHarian,
  akhirMingguHarian,
  beliKoperasi,
  botKebijakan,
  buatStatusHarian,
  hash,
  jalankanGiliranHarian,
  lepasAlat,
  mulaiMinggu,
  opsiGiliran,
  pilihTempatHarian,
  setelahBurnout,
  jawabSoalKilat,
  tempatPilihan,
  faseDari,
  type Aksi,
  type DefOpsi,
  type HasilGiliran,
  type MingguHarian,
  type ModeMain,
  type TempatId,
  soalHariH,
  akurasiHariH,
  rapikan,
  type Soal,
} from "../engine";
import { opsiBalas, type Grup } from "./chat";
import {
  ambilCacheAngkatanLalu,
  hitungAngkatanLalu,
  simpanCacheAngkatanLalu,
  UKURAN_ANGKATAN,
  type HasilAngkatanLalu,
} from "./angkatanLalu";

export { UKURAN_ANGKATAN };

let workerSim: Worker | null = null;
let idPesanWorker = 0;

function siapkanAngkatanLalu(
  seed: number,
  tantangan?: TantanganId,
): Promise<HasilAngkatanLalu> {
  const ada = ambilCacheAngkatanLalu(seed, tantangan);
  if (ada) return Promise.resolve(ada);
  if (typeof Worker === "undefined" || import.meta.env.MODE === "artifact") {
    return Promise.resolve(hitungAngkatanLalu(seed, tantangan));
  }
  return new Promise((resolve) => {
    try {
      workerSim ??= new Worker(new URL("./sim.worker.ts", import.meta.url), {
        type: "module",
      });
      const id = ++idPesanWorker;
      const selesai = (hasil: HasilAngkatanLalu) => {
        simpanCacheAngkatanLalu(seed, tantangan, hasil);
        resolve(hasil);
      };
      const onMessage = (
        ev: MessageEvent<{ id: number; hasil?: HasilAngkatanLalu; error?: string }>,
      ) => {
        if (ev.data.id !== id) return;
        workerSim?.removeEventListener("message", onMessage);
        workerSim?.removeEventListener("error", onError);
        if (ev.data.hasil) selesai(ev.data.hasil);
        else resolve(hitungAngkatanLalu(seed, tantangan));
      };
      const onError = () => {
        workerSim?.removeEventListener("message", onMessage);
        workerSim?.removeEventListener("error", onError);
        resolve(hitungAngkatanLalu(seed, tantangan));
      };
      workerSim.addEventListener("message", onMessage);
      workerSim.addEventListener("error", onError);
      workerSim.postMessage({ id, seed, tantangan });
    } catch {
      resolve(hitungAngkatanLalu(seed, tantangan));
    }
  });
}

export interface LaporanMinggu {
  minggu: number;
  sebelum: Stats;
  sesudah: Stats;
  aksi: Aksi[]; // aksi yang benar-benar terjadi (3 di minggu lama/paksa, per giliran di sistem harian)
  rencana: Aksi[]; // aksi yang direncanakan
  keuangan?: Keuangan;
  paksa: "burnout" | "sakit" | null;
  burnoutBaru: boolean;
  event?: DefEvent;
  log: string[];
  ujian: {
    jenis: "TKA" | "Rapor" | "UTBK" | "Tryout Akbar" | "PTS" | "PAS";
    teks: string;
  }[];
  hasilBaru: Hasil[];
  kondisi: KondisiId; // kondisi minggu yang baru dijalani
  kondisiBerikut: KondisiId;
  sinergi: string[];
  momen?: Momen;
  teks?: string; // catatan khusus (mis. beberapa minggu dilompati)
}

// Rekaman satu minggu untuk dashboard bulanan & kilas balik akhir.
export interface RekamMinggu {
  minggu: number;
  rata: number;
  mapel: number;
  stres: number;
  kesehatan: number;
  motivasi: number;
  uang: number;
  keluarga: number;
  teman: number;
}

export interface MomenPenting {
  minggu: number;
  teks: string;
  jenis: "baik" | "buruk" | "netral";
}

class KebijakanManusia implements Kebijakan {
  manual = true;
  rencanaSaatIni: Aksi[] = [
    { id: "belajar", subtes: "PU" },
    { id: "tugas" },
    { id: "istirahat" },
  ];
  pilihan: Partial<Record<Jalur, string[]>> = {};
  sudah?: MingguHarian; // aksi minggu ini yang sudah dijalankan per giliran
  autopilot?: Kebijakan; // mode sebulan: bulan-bulan awal dijalankan otomatis
  rencana(p: Pemain, minggu: number) {
    return (
      this.autopilot ? this.autopilot.rencana(p, minggu) : this.rencanaSaatIni
    ) as RencanaMinggu;
  }
  pilihEvent(p: Pemain, ev: DefEvent) {
    return this.autopilot ? this.autopilot.pilihEvent(p, ev) : null; // pemain memilih sendiri lewat UI
  }
  jawabTryout(
    p: Pemain,
    soal: Parameters<NonNullable<Kebijakan["jawabTryout"]>>[1],
  ) {
    return this.autopilot?.jawabTryout
      ? this.autopilot.jawabTryout(p, soal)
      : null; // pemain menjawab sendiri
  }
  pilih(p: Pemain, info: InfoPilih) {
    if (this.autopilot) return this.autopilot.pilih(p, info);
    return this.pilihan[info.jalur] ?? [];
  }
  mingguHarian() {
    const s = this.sudah;
    this.sudah = undefined;
    return s;
  }
}

const salinStats = (s: Stats): Stats => ({ ...s, subtes: { ...s.subtes } });

// Bekal dari run sebelumnya untuk mode Gap Year.
export interface BekalGapYear {
  subtes: Record<Subtes, number>;
  prestasi: number;
  portofolio: number;
}

export interface OpsiKarakter {
  nama: string;
  ekonomi: EkonomiTier;
  minat: Rumpun;
  latar: LatarId;
  daerah: DaerahId;
  tantangan?: TantanganId;
  gapYear?: BekalGapYear;
  dariKode?: boolean; // dimulai dari kode tantangan teman
  mode?: ModeMain; // 'cerita' (default, satu tahun) atau 'sebulan' (D-30 menuju UTBK)
  teman?: string[]; // nama teman asli (maks 5) yang menjadi teman sekelas di angkatan ini
  kapsul?: string; // pesan untuk diri sendiri, dibuka di hari pengumuman terakhir
  kelas?: { kode: string; nama: string }; // Mode Kelas: angkatan bersama dari kode guru
  puasa?: boolean; // ikut berpuasa saat Ramadan (minggu 31–34)
}

export const MAKS_TEMAN = 5;
export const MAKS_KAPSUL = 160;
// Nama teman: dirapikan, tanpa duplikat, maksimal 5 nama × 20 huruf.
export function bersihkanTeman(daftar?: string[]): string[] {
  const out: string[] = [];
  for (const n of daftar ?? []) {
    const x = n
      .replace(/[\u0000-\u001f<>]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 20)
      .trim();
    if (x.length >= 2 && !out.some((o) => o.toLowerCase() === x.toLowerCase()))
      out.push(x);
    if (out.length >= MAKS_TEMAN) break;
  }
  return out;
}

// Riwayat keputusan pemain. Engine deterministik, jadi seed + riwayat = keadaan permainan utuh.
export type Langkah =
  | { t: "m"; r: Aksi[] } // minggu lama/paksa/lewati: 3 aksi sekaligus
  | { t: "e"; i: number }
  | { t: "p"; j: Jalur; ids: string[] }
  | { t: "q"; j: (number | null)[] }
  | { t: "t"; id: TempatId } // pilih tempat (sore/malam)
  | { t: "g"; o: string; s?: Subtes } // satu giliran
  | { t: "a" } // acak ulang opsi
  | { t: "b"; i: number } // beli di koperasi
  | { t: "l"; i: number } // lepas alat dari tas
  | { t: "w" } // akhiri minggu harian
  | { t: "k"; i: number | null } // jawab soal kilat (null = lewati)
  | { t: "u"; j: (number | null)[] | null } // UTBK Hari H (null = serahkan ke kemampuan karakter)
  | { t: "c"; g: Grup; w: number; i: number }; // balas pesan grup

import { mingguDariSimpanan, VERSI_SIMPANAN } from "./simpanan";
export { VERSI_SIMPANAN };

export interface Simpanan {
  versi: 7; // naikkan setiap aturan engine berubah agar simpanan lama tidak diputar ulang
  seed: number;
  opsi: OpsiKarakter;
  bonus: Bonus;
  log: Langkah[];
  disimpan: string;
}

export class Sesi {
  readonly kat: Katalog;
  readonly cfg: Config;
  readonly angkatan: Angkatan;
  readonly manusia: Agen;
  readonly lalu: StatAngkatan;
  private readonly distLalu: Record<Rumpun, number[]>;
  private readonly kebijakan: KebijakanManusia;
  readonly nomorAngkatan = 12;
  readonly seed: number;
  readonly opsi: OpsiKarakter;
  readonly bonus: Bonus;
  readonly log: Langkah[] = [];
  pernahBurnout = false;
  readonly riwayat: RekamMinggu[] = [];
  readonly statAksi: Record<string, number> = {};
  readonly statSinergi: Record<string, number> = {};
  statTarget = 0; // jumlah target mingguan yang tercapai
  readonly momenPenting: MomenPenting[] = [];
  readonly modifier: ModifierId[];
  private _soalHariH?: Soal[];
  hasilHariH?:
    | { serah: true }
    | {
        serah: false;
        benar: number;
        total: number;
        akurasi: Record<Subtes, number>;
        jawaban: (number | null)[];
      };
  private readonly balasan = new Map<string, number>();
  readonly momenMundur = new Set<number>(); // kartu hitung mundur yang sudah dilihat (tidak disimpan)

  private constructor(
    kat: Katalog,
    cfg: Config,
    angkatan: Angkatan,
    manusia: Agen,
    kebijakan: KebijakanManusia,
    lalu: StatAngkatan,
    distLalu: Record<Rumpun, number[]>,
    seed: number,
    opsi: OpsiKarakter,
    bonus: Bonus,
  ) {
    this.seed = seed;
    this.opsi = opsi;
    this.modifier = opsi.tantangan
      ? TANTANGAN[opsi.tantangan].modifier
      : [modifierDariSeed(seed)];
    this.bonus = bonus;
    this.kat = kat;
    this.cfg = cfg;
    this.angkatan = angkatan;
    this.manusia = manusia;
    this.kebijakan = kebijakan;
    this.lalu = lalu;
    this.distLalu = distLalu;
  }

  static buat(
    opsi: OpsiKarakter,
    seed = Date.now() % 1_000_000,
    bonus: Bonus = bonusKosong(),
    pra?: HasilAngkatanLalu,
  ): Sesi {
    const kat = buatKatalog();
    const tantangan = opsi.tantangan ? TANTANGAN[opsi.tantangan] : undefined;
    const modifier: ModifierId[] = tantangan
      ? tantangan.modifier
      : [modifierDariSeed(seed)];
    const cfg = terapkanModifier(DEFAULT_CONFIG, modifier);
    tantangan?.aturan?.(cfg);
    const rng = new Rng(seed);
    // Angkatan #11 (seluruhnya bot) dijalankan dulu untuk data "nilai batas angkatan lalu".
    const sumber = pra ?? ambilCacheAngkatanLalu(seed, opsi.tantangan);
    let lalu: StatAngkatan;
    let distLalu: { saintek: number[]; soshum: number[]; seni: number[] };
    if (sumber) {
      // majukan RNG setara UKURAN_ANGKATAN panggilan rng.fork(i) agar determinisme tetap identik
      for (let i = 0; i < UKURAN_ANGKATAN; i++) rng.next();
      lalu = sumber.lalu;
      distLalu = sumber.distLalu;
    } else {
      const agenLalu: Agen[] = [];
      for (let i = 0; i < UKURAN_ANGKATAN; i++)
        agenLalu.push(buatAgenBot(kat, cfg, rng, i));
      const angLalu = new Angkatan(kat, cfg, agenLalu);
      angLalu.jalankanSampaiSelesai();
      lalu = angLalu.statistik();
      distLalu = {
        saintek: angLalu.distribusiUTBK("saintek"),
        soshum: angLalu.distribusiUTBK("soshum"),
        seni: angLalu.distribusiUTBK("seni"),
      };
      simpanCacheAngkatanLalu(seed, opsi.tantangan, { lalu, distLalu });
    }

    const kebijakan = new KebijakanManusia();
    const rp = rng.fork(999);
    const pemain = buatPemain(rp, cfg, { ...opsi, bonus });
    if (opsi.gapYear) {
      // Gap year: sudah lulus SMA, membawa sebagian kemampuan dari tahun lalu, tidak bisa SNBP
      const g = opsi.gapYear;
      pemain.flags.alumni = true;
      for (const k of SUBTES)
        pemain.stats.subtes[k] = Math.max(
          pemain.stats.subtes[k],
          Math.round(g.subtes[k] * 0.9),
        );
      pemain.stats.prestasi = g.prestasi;
      pemain.stats.portofolio = g.portofolio;
      pemain.stats.stres = 35;
      pemain.stats.motivasi = 55;
      pemain.stats.relTeman = 35;
      pemain.stats.relKeluarga = Math.max(30, pemain.stats.relKeluarga - 10);
    }
    if (opsi.puasa) pemain.flags.puasa = true;
    const manusia = buatAgen(pemain, kebijakan, rp.fork(1));
    manusia.noiseTryout = 0;
    const agen: Agen[] = [manusia];
    for (let i = 1; i < UKURAN_ANGKATAN; i++)
      agen.push(buatAgenBot(kat, cfg, rng, 10_000 + i));
    // teman asli pemain menggantikan nama beberapa teman sekelas (nasib & kemampuan tetap dari simulasi)
    bersihkanTeman(opsi.teman).forEach((n, i) => {
      agen[1 + i].pemain.nama = n;
    });
    const angkatan = new Angkatan(kat, cfg, agen, lalu);
    const sesi = new Sesi(
      kat,
      cfg,
      angkatan,
      manusia,
      kebijakan,
      lalu,
      distLalu,
      seed,
      opsi,
      bonus,
    );
    if (opsi.mode === "sebulan") {
      // D-30: bulan-bulan awal berjalan otomatis (rapor & eligible SNBP terbentuk),
      // lalu "amnesia": kemampuan UTBK kembali ke titik awal. Efek aksi di mode ini jauh lebih besar.
      const awal = { ...pemain.stats.subtes };
      sesi.jalankanAutopilot(cfg.mingguSNBP);
      pemain.stats.subtes = awal;
      pemain.jenuh = {};
      pemain.flags.amnesia = true;
    }
    pemain.harian = buatStatusHarian(pemain, opsi.mode ?? "cerita");
    if (pemain.flags.amnesia)
      pemain.harian.amnesiaAwal = { ...pemain.stats.subtes };
    mulaiMinggu(pemain, cfg, seed, angkatan.minggu);
    return sesi;
  }

  // Mode sebulan: minggu-minggu sebelum D-30 dijalankan otomatis dengan gaya belajar seimbang.
  private jalankanAutopilot(sampai: number) {
    const profil = {
      belajar: "optimal" as const,
      waktu: "seimbang" as const,
      pilih: "realistis" as const,
      impian: [],
    };
    this.kebijakan.autopilot = botKebijakan(
      profil,
      this.cfg,
      new Rng(hash(`${this.seed}|autopilot`)),
    );
    while (this.angkatan.minggu < sampai && !this.selesai) {
      const w = this.angkatan.minggu;
      this.angkatan.langkah();
      this.rekam(w);
    }
    this.kebijakan.autopilot = undefined;
  }

  get mingguMulai(): number {
    return this.mode === "sebulan" ? this.cfg.mingguSNBP : 1;
  }
  // Pendaftaran minggu ini sudah diisi (boleh berisi nol pilihan)?
  sudahDaftar(): boolean {
    return this.butuhPilihan().every(
      (j) => this.kebijakan.pilihan[j] !== undefined,
    );
  }
  get mode(): ModeMain {
    return this.opsi.mode ?? "cerita";
  }
  get harian() {
    return this.pemain.harian!;
  }
  // Minggu ini wajib istirahat (burnout/sakit): dijalankan sekaligus, tanpa giliran.
  // Setelah UTBK: tidak ada giliran harian, minggu dilompati sampai kejadian berikutnya.
  get masaTunggu(): boolean {
    return this.minggu > this.cfg.mingguUTBK;
  }
  get mingguPaksa(): boolean {
    return this.pemain.burnoutSisa > 0 || this.pemain.sakitSisa > 0;
  }
  // Opsi giliran sekarang (kosong saat harus memilih tempat / minggu selesai / minggu paksa).
  opsiGiliran(): DefOpsi[] {
    const h = this.harian;
    if (
      this.selesai ||
      this.mingguPaksa ||
      this.masaTunggu ||
      h.pilihTempat ||
      h.selesaiMinggu
    )
      return [];
    return opsiGiliran(this.pemain, this.cfg, this.seed, this.minggu);
  }
  tempatPilihan(): TempatId[] {
    const h = this.harian;
    return tempatPilihan(
      this.pemain,
      this.cfg,
      this.minggu,
      h.hari,
      faseDari(h.giliran),
      this.seed,
    );
  }
  private cekBisaMain() {
    if (this.selesai) throw new Error("Permainan sudah selesai");
    if (this.mingguPaksa) throw new Error("Minggu ini wajib istirahat");
    if (this.eventTertunda || this.tryoutTertunda)
      throw new Error("Selesaikan peristiwa/tryout dulu");
    if (this.harian?.soalKilat)
      throw new Error("Jawab atau lewati soal kilat dulu");
  }
  get soalKilat() {
    return this.harian?.soalKilat;
  }
  jawabKilat(i: number | null): boolean | null {
    const r = jawabSoalKilat(this.pemain, this.cfg, this.minggu, i);
    this.log.push({ t: "k", i });
    return r;
  }
  pilihTempat(t: TempatId) {
    this.cekBisaMain();
    pilihTempatHarian(this.pemain, this.cfg, this.minggu, t, this.seed);
    this.log.push({ t: "t", id: t });
  }
  jalankanGiliran(opsiId: string, subtes?: Subtes): HasilGiliran {
    this.cekBisaMain();
    const r = jalankanGiliranHarian(
      this.pemain,
      this.cfg,
      this.seed,
      this.minggu,
      opsiId,
      subtes,
    );
    this.log.push(
      subtes ? { t: "g", o: opsiId, s: subtes } : { t: "g", o: opsiId },
    );
    return r;
  }
  acakUlang() {
    this.cekBisaMain();
    acakUlangHarian(this.pemain);
    this.log.push({ t: "a" });
  }
  beli(i: number): string {
    this.cekBisaMain();
    const pesan = beliKoperasi(this.pemain, i);
    this.log.push({ t: "b", i });
    return pesan;
  }
  lepas(i: number) {
    lepasAlat(this.pemain, i);
    this.log.push({ t: "l", i });
  }

  // Semua hari main minggu ini selesai: hadiah target, lalu efek pasif mingguan, event, tryout, seleksi.
  akhiriMinggu(): LaporanMinggu {
    this.cekBisaMain();
    const h = this.harian;
    if (!h.selesaiMinggu) throw new Error("Masih ada giliran minggu ini");
    if (this.butuhHariH) throw new Error("Kerjakan UTBK Hari H dulu");
    this.log.push({ t: "w" });
    const pesanTarget = akhirMingguHarian(this.pemain, this.cfg);
    if (h.target?.selesai) this.statTarget++;
    this.kebijakan.sudah = {
      aksi: [...h.aksiMinggu],
      awal: h.uangAwalMinggu,
      biaya: h.biayaMinggu,
      kerja: h.kerjaMinggu,
    };
    const lap = this.prosesMinggu(h.aksiMinggu);
    lap.log = [...pesanTarget, ...lap.log];
    return lap;
  }

  // ------------------------------------------------------------ teman asli
  get temanAsli(): Agen[] {
    return this.angkatan.agen.slice(
      1,
      1 + bersihkanTeman(this.opsi.teman).length,
    );
  }

  // ------------------------------------------------------------ UTBK Hari H
  get butuhHariH(): boolean {
    return (
      !this.selesai &&
      this.manusia.aktif &&
      this.minggu === this.cfg.mingguUTBK &&
      this.hasilHariH === undefined
    );
  }
  soalHariH(): Soal[] {
    this._soalHariH ??= soalHariH(this.pemain, this.seed);
    return this._soalHariH;
  }
  // null = serahkan ke kemampuan karakter (skor 100% dari stat).
  jawabHariH(jawaban: (number | null)[] | null) {
    if (!this.butuhHariH)
      throw new Error("UTBK Hari H tidak sedang berlangsung");
    const soal = this.soalHariH();
    if (jawaban && jawaban.length !== soal.length)
      throw new Error("Jumlah jawaban Hari H tidak sesuai");
    this.log.push({ t: "u", j: jawaban ? [...jawaban] : null });
    if (!jawaban) {
      this.hasilHariH = { serah: true };
      this.pemain.hariH = undefined;
      this.catatMomen(
        this.minggu,
        "UTBK diserahkan ke kemampuan karakter",
        "netral",
      );
      return this.hasilHariH;
    }
    const akurasi = akurasiHariH(soal, jawaban);
    const benar = soal.filter((q, i) => jawaban[i] === q.kunci).length;
    this.pemain.hariH = akurasi;
    this.hasilHariH = {
      serah: false,
      benar,
      total: soal.length,
      akurasi,
      jawaban: [...jawaban],
    };
    this.catatMomen(
      this.minggu,
      `UTBK Hari H: ${benar}/${soal.length} soal kamu jawab benar`,
      benar >= soal.length * 0.7
        ? "baik"
        : benar <= soal.length * 0.3
          ? "buruk"
          : "netral",
    );
    return this.hasilHariH;
  }

  // ------------------------------------------------------------ balas grup chat
  // Pemain boleh membalas percakapan minggu terakhir di tiap grup, sekali per grup per minggu.
  get mingguBalas(): number {
    return Math.max(1, this.minggu - 1);
  }
  balasanDi(g: Grup, w: number): number | undefined {
    return this.balasan.get(`${g}|${w}`);
  }
  bisaBalas(g: Grup): boolean {
    return !this.selesai && this.balasanDi(g, this.mingguBalas) === undefined;
  }
  balas(g: Grup, w: number, i: number) {
    if (this.selesai) throw new Error("Permainan sudah selesai");
    if (w !== this.mingguBalas)
      throw new Error("Hanya bisa membalas obrolan terbaru");
    if (this.balasanDi(g, w) !== undefined)
      throw new Error("Sudah membalas minggu ini");
    const o = opsiBalas(this, g, w)[i];
    if (!o) throw new Error("Balasan tidak valid");
    this.log.push({ t: "c", g, w, i });
    this.balasan.set(`${g}|${w}`, i);
    const s = this.pemain.stats;
    const e = o.efek;
    s.relTeman += e.relTeman ?? 0;
    s.relKeluarga += e.relKeluarga ?? 0;
    s.motivasi += e.motivasi ?? 0;
    s.stres += e.stres ?? 0;
    this.pemain.relasi.nadia += e.nadia ?? 0;
    rapikan(this.pemain);
    return o;
  }

  // Kemajuan minggu untuk tampilan slot simpanan.
  static mingguDariSimpanan = mingguDariSimpanan;

  // Memulihkan permainan tersimpan dengan memutar ulang seluruh keputusan.
  static pulihkan(sv: Simpanan, pra?: HasilAngkatanLalu): Sesi {
    const s = Sesi.buat(sv.opsi, sv.seed, sv.bonus, pra);
    for (const l of sv.log) {
      if (l.t === "p") s.setPilihan(l.j, l.ids);
      else if (l.t === "m") s.jalani(l.r);
      else if (l.t === "q") s.jawabTryout(l.j);
      else if (l.t === "e") s.jawabEvent(l.i);
      else if (l.t === "t") s.pilihTempat(l.id);
      else if (l.t === "g") s.jalankanGiliran(l.o, l.s);
      else if (l.t === "a") s.acakUlang();
      else if (l.t === "b") s.beli(l.i);
      else if (l.t === "l") s.lepas(l.i);
      else if (l.t === "k") s.jawabKilat(l.i);
      else if (l.t === "u") s.jawabHariH(l.j);
      else if (l.t === "c") s.balas(l.g, l.w, l.i);
      else s.akhiriMinggu();
    }
    return s;
  }

  static async buatAsync(
    opsi: OpsiKarakter,
    seed = Date.now() % 1_000_000,
    bonus: Bonus = bonusKosong(),
  ): Promise<Sesi> {
    const pra = await siapkanAngkatanLalu(seed, opsi.tantangan);
    return Sesi.buat(opsi, seed, bonus, pra);
  }

  static async pulihkanAsync(sv: Simpanan): Promise<Sesi> {
    const pra = await siapkanAngkatanLalu(sv.seed, sv.opsi.tantangan);
    return Sesi.pulihkan(sv, pra);
  }

  simpanan(): Simpanan {
    return {
      versi: 7,
      seed: this.seed,
      opsi: this.opsi,
      bonus: this.bonus,
      log: [...this.log],
      disimpan: new Date().toISOString(),
    };
  }

  get pemain() {
    return this.manusia.pemain;
  }
  get namaModifier() {
    return this.modifier.filter((m) => m !== "normal").map((m) => MODIFIER[m]);
  }
  // Kode untuk menantang teman: angkatan, kejadian, dan karakter yang sama persis.
  get kode() {
    return buatKode({
      seed: this.seed,
      ekonomi: this.opsi.ekonomi,
      minat: this.opsi.minat,
      latar: this.opsi.latar,
      daerah: this.opsi.daerah,
    });
  }
  get tantangan() {
    return this.opsi.tantangan ? TANTANGAN[this.opsi.tantangan] : undefined;
  }
  // Status target mode tantangan (setelah run selesai).
  tantanganBerhasil(): boolean | null {
    const t = this.tantangan;
    if (!t || !this.selesai) return null;
    const a = this.manusia.akhir;
    const k =
      a?.diterima && a.prodiId
        ? this.kat.kampusById.get(this.kat.prodiById.get(a.prodiId)!.kampusId)
        : undefined;
    return t.cek(a, { jenis: k?.jenis, kategori: k?.kategori });
  }
  get minggu() {
    return this.angkatan.minggu;
  }
  get selesai() {
    return !this.manusia.aktif || this.angkatan.selesai;
  }
  get eventTertunda() {
    return this.manusia.eventTertunda;
  }

  butuhPilihan(): Jalur[] {
    return this.angkatan.butuhPilihan(this.manusia);
  }
  infoPilih(jalur: Jalur): InfoPilih {
    return this.angkatan.infoPilih(this.manusia, jalur);
  }
  // Peta persaingan angkatan ini untuk layar pendaftaran.
  pratinjau(jalur: Jalur, hari = 5) {
    return this.angkatan.pratinjau(jalur, hari);
  }
  batasSementara(jalur: Jalur, pid: string, hari = 5) {
    return this.angkatan.batasSementara(jalur, pid, hari);
  }

  setPilihan(jalur: Jalur, ids: string[]) {
    this.log.push({ t: "p", j: jalur, ids: [...ids] });
    this.kebijakan.pilihan[jalur] = ids;
  }

  private skorTryout(p: Pemain, r: Rumpun): number {
    const pseudo = {} as Record<(typeof SUBTES)[number], number>;
    for (const k of SUBTES) pseudo[k] = p.stats.subtes[k];
    const skor = skorBerbobot(pseudo, r, this.cfg);
    return r === "seni" ? skor * 0.5 + p.stats.portofolio * 6 : skor;
  }

  // Tryout: skor berbobot dari stat sekarang, diperingkat terhadap seluruh angkatan di minggu yang sama
  // (seperti tryout nasional). Setelah UTBK, posisi dibandingkan skor UTBK angkatan lalu.
  tryout(): { skor: number; persentil: number; acuan: string } {
    const r: Rumpun = this.pemain.minat;
    const skor = this.skorTryout(this.pemain, r);
    if (this.pemain.skorUTBK)
      return {
        skor,
        persentil: persentil(this.distLalu[r], skor),
        acuan: "dibanding UTBK angkatan lalu",
      };
    const teman = this.angkatan.agen
      .map((a) => this.skorTryout(a.pemain, r))
      .sort((x, y) => x - y);
    return {
      skor,
      persentil: persentil(teman, skor),
      acuan: "posisi di angkatanmu minggu ini",
    };
  }

  private rekam(w: number) {
    const s = this.pemain.stats;
    this.riwayat.push({
      minggu: w,
      rata: rataSubtes(s),
      mapel: s.mapel,
      stres: s.stres,
      kesehatan: s.kesehatan,
      motivasi: s.motivasi,
      uang: s.uang,
      keluarga: s.relKeluarga,
      teman: s.relTeman,
    });
  }
  private catatMomen(
    minggu: number,
    teks: string,
    jenis: MomenPenting["jenis"],
  ) {
    this.momenPenting.push({ minggu, teks, jenis });
  }

  // Minggu sekaligus (3 aksi): minggu wajib istirahat, atau melewati minggu tanpa giliran.
  // Hanya boleh sebelum ada giliran yang dijalankan minggu ini.
  jalani(rencana: Aksi[]): LaporanMinggu {
    if (this.harian && this.harian.aksiMinggu.length > 0 && !this.mingguPaksa)
      throw new Error("Minggu ini sudah berjalan per giliran");
    if (this.butuhHariH) throw new Error("Kerjakan UTBK Hari H dulu");
    this.log.push({ t: "m", r: rencana.map((a) => ({ ...a })) });
    this.kebijakan.sudah = undefined;
    return this.prosesMinggu(rencana);
  }

  private prosesMinggu(rencana: Aksi[]): LaporanMinggu {
    const w = this.angkatan.minggu;
    const kondisi = this.pemain.kondisi;
    const sebelum =
      this.harian && this.kebijakan.sudah
        ? salinStats(this.harian.awalMingguStats)
        : salinStats(this.pemain.stats);
    const jumlahHasil = this.manusia.hasil.length;
    const teman = this.temanAsli;
    const diDepan = new Set(
      teman
        .filter(
          (a) => rataSubtes(a.pemain.stats) > rataSubtes(this.pemain.stats),
        )
        .map((a) => a.pemain.nama),
    );
    this.kebijakan.rencanaSaatIni = rencana;
    this.angkatan.langkah();
    const m = this.manusia.mingguTerakhir;
    if (m?.burnoutBaru) {
      this.pernahBurnout = true;
      this.catatMomen(w, "Burnout", "buruk");
    }
    const ujian: LaporanMinggu["ujian"] = [];
    const p = this.pemain;
    this.rekam(w);
    for (const a of m?.aksi ?? [])
      this.statAksi[a.id] = (this.statAksi[a.id] ?? 0) + 1;
    for (const sn of m?.sinergi ?? [])
      this.statSinergi[sn] = (this.statSinergi[sn] ?? 0) + 1;
    if (w === this.cfg.mingguPTS && p.ujianSekolah.PTS !== undefined)
      ujian.push({
        jenis: "PTS",
        teks: `Nilai Penilaian Tengah Semester: ${Math.round(p.ujianSekolah.PTS)}. Dihitung 30% dalam rapor.`,
      });
    if (w === this.cfg.mingguPAS && p.ujianSekolah.PAS !== undefined)
      ujian.push({
        jenis: "PAS",
        teks: `Nilai Penilaian Akhir Semester: ${Math.round(p.ujianSekolah.PAS)}. Dihitung 30% dalam rapor.`,
      });
    if (w === this.cfg.mingguTKA && p.nilaiTKA !== undefined)
      ujian.push({
        jenis: "TKA",
        teks: `Nilai Tes Kemampuan Akademik kamu: ${Math.round(p.nilaiTKA)}`,
      });
    if (w === this.cfg.mingguRapor && p.nilaiRapor !== undefined)
      ujian.push({
        jenis: "Rapor",
        teks: `Rapor semester 5 dikunci: ${Math.round(p.nilaiRapor)}. ${
          p.eligibleSNBP
            ? "Kamu termasuk siswa eligible SNBP!"
            : "Kamu tidak masuk kuota eligible SNBP."
        }`,
      });
    if (w === this.cfg.mingguUTBK && p.skorUTBK)
      ujian.push({
        jenis: "UTBK",
        teks: `UTBK selesai. Total skor 7 subtes: ${SUBTES.reduce((s, k) => s + p.skorUTBK![k], 0)}${
          this.hasilHariH && !this.hasilHariH.serah
            ? ` (Hari H: ${this.hasilHariH.benar}/${this.hasilHariH.total} soal kamu jawab benar)`
            : this.hasilHariH?.serah
              ? " (dikerjakan dengan kemampuan karakter)"
              : ""
        }`,
      });
    for (const u of ujian) this.catatMomen(w, u.teks.split(".")[0], "netral");
    // momen menyalip teman asli (dibandingkan rata-rata kemampuan UTBK)
    const salip = teman
      .filter(
        (a) =>
          diDepan.has(a.pemain.nama) &&
          rataSubtes(a.pemain.stats) <= rataSubtes(p.stats),
      )
      .map((a) => a.pemain.nama);
    if (salip.length && this.manusia.aktif)
      p.log.push(
        `🔥 Kamu menyalip ${salip.join(" & ")} minggu ini! Kemampuanmu sekarang di atas ${salip.length > 1 ? "mereka" : salip[0].split(" ")[0]}.`,
      );
    for (const h of this.manusia.hasil.slice(jumlahHasil))
      this.catatMomen(
        w,
        `${h.jalur}: ${h.diterima ? "diterima" : "tidak lolos"}`,
        h.diterima ? "baik" : "buruk",
      );
    // minggu berikutnya: siapkan hari main baru
    if (!this.selesai && p.harian) {
      setelahBurnout(p);
      mulaiMinggu(p, this.cfg, this.seed, this.minggu);
    }
    return {
      minggu: w,
      sebelum,
      sesudah: salinStats(p.stats),
      aksi: m?.aksi ?? rencana,
      rencana,
      keuangan: m?.keuangan,
      paksa: m?.paksaIstirahat ?? null,
      burnoutBaru: m?.burnoutBaru ?? false,
      event: this.manusia.eventTertunda,
      log: [...p.log],
      ujian,
      hasilBaru: this.manusia.hasil.slice(jumlahHasil),
      kondisi,
      kondisiBerikut: p.kondisi,
      sinergi: m?.sinergi ?? [],
      momen: momenMinggu(w),
    };
  }

  get tryoutTertunda() {
    return this.manusia.tryoutTertunda;
  }

  jawabTryout(jawaban: (number | null)[]) {
    if (!this.manusia.tryoutTertunda) return 0;
    this.log.push({ t: "q", j: [...jawaban] });
    const t = this.manusia.tryoutTertunda;
    const benar = this.angkatan.jawabTryout(this.manusia, jawaban);
    this.catatMomen(
      t.minggu,
      `Tryout Akbar #${t.no}: ${benar}/${t.soal.length} benar`,
      benar >= 4 ? "baik" : benar <= 1 ? "buruk" : "netral",
    );
    return benar;
  }

  jawabEvent(idx: number) {
    if (!this.manusia.eventTertunda) return;
    this.log.push({ t: "e", i: idx });
    const ev = this.manusia.eventTertunda;
    this.angkatan.jawabEvent(this.manusia, idx);
    if (ev.adegan)
      this.catatMomen(
        this.minggu - 1,
        `${ev.judul}: ${ev.opsi[Math.max(0, Math.min(ev.opsi.length - 1, idx))].label}`,
        "netral",
      );
  }

  namaProdi(pid: string) {
    const p = this.kat.prodiById.get(pid)!;
    const k = this.kat.kampusById.get(p.kampusId)!;
    return { prodi: p.nama, kampus: k.nama, jenis: k.jenis };
  }
}
