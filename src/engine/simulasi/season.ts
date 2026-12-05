import type { Katalog } from "../data/catalog";
import type { Config } from "../config";
import { DAERAH } from "./dinamika";
import {
  hitungRapor,
  jalankanMinggu,
  skorBerbobot,
  terapkanEvent,
  terapkanHariH,
  ujianSekolah,
  ujianTKA,
  ujianUTBK,
  type DefEvent,
  type HasilMinggu,
  type MingguHarian,
} from "./player";
import { Rng } from "../rng";
import {
  jawabanBot,
  pilihSoalTryout,
  soalTryoutBot,
  terapkanTryout,
  type Soal,
} from "../data/soal";
import {
  deferredAcceptance,
  hitungKursi,
  kuantil,
  lantaiPersentil,
  nilaiBatas,
  persentil,
  susunHasil,
  type KursiProdi,
  type LaporanProdi,
  type Pelamar,
} from "./selection";
import type {
  EkonomiTier,
  Hasil,
  Jalur,
  Kategori,
  Pemain,
  Prodi,
  RencanaMinggu,
  Rumpun,
} from "../types";

// Statistik satu prodi di satu jalur, dipakai sebagai "nilai batas angkatan lalu".
export interface StatProdi {
  batas: number; // skor nilai batas
  batasPersentil: number; // posisi nilai batas di distribusi skor angkatan
  peminat: number;
  kursi: number;
  terisi: number;
}
export type StatAngkatan = Record<Jalur, Map<string, StatProdi>>;

export interface InfoPilih {
  jalur: Jalur;
  prodi: Prodi[]; // prodi yang boleh dipilih di jalur ini
  maks: number;
  skor: (prodiId: string) => number;
  persentilDiri: (prodiId: string) => number; // perkiraan dari tryout (ada noise)
  perkiraanBatasPersentil: (prodiId: string) => number; // dari angkatan lalu / default
  peminatLalu: (prodiId: string) => number | undefined;
  kursi: (prodiId: string) => number;
  kategori: (prodiId: string) => Kategori;
  mampuBayar: (prodiId: string) => boolean;
}

export interface Kebijakan {
  rencana(p: Pemain, minggu: number): RencanaMinggu;
  pilihEvent(p: Pemain, ev: DefEvent): number | null; // null = ditunda (pemain manusia)
  pilih(p: Pemain, info: InfoPilih): string[];
  // null = ditunda (pemain manusia menjawab lewat UI)
  jawabTryout?(p: Pemain, soal: Soal[]): number[] | null;
  manual?: boolean; // true = pemain manusia (pilihan diisi lewat UI)
  // sistem harian: aksi minggu ini sudah dijalankan per giliran
  mingguHarian?(p: Pemain): MingguHarian | undefined;
}

export interface PratinjauProdi {
  peminat: number;
  kursi: number;
  terisi: number;
  batas: number; // nilai batas sementara dari pendaftar angkatan ini (tanpa kamu)
}

export interface Agen {
  pemain: Pemain;
  kebijakan: Kebijakan;
  rng: Rng;
  tie: number;
  noiseTryout: number; // bias tetap perkiraan tryout
  aktif: boolean;
  hasil: Hasil[];
  akhir?: Hasil; // hasil final (diterima) atau penolakan terakhir
  eventTertunda?: DefEvent;
  tryoutTertunda?: { no: number; minggu: number; soal: Soal[] };
  mingguTerakhir?: HasilMinggu;
  label?: Record<string, string>; // strategi bot, untuk analisis
}

const DEFAULT_BATAS: Record<string, number> = {
  1: 0.95,
  2: 0.85,
  3: 0.72,
  4: 0.58,
  5: 0.42,
  SV: 0.4,
  6: 0.25,
};

export class Angkatan {
  minggu = 1;
  readonly kursi: Map<string, KursiProdi>;
  readonly laporan: Partial<Record<Jalur, Map<string, LaporanProdi>>> = {};
  private distribusi = new Map<string, number[]>(); // `${jalur}|${rumpun}` -> skor urut naik
  private eligibleIds = new Set<string>();
  private pilihanBot = new Map<string, string[]>(); // `${minggu}|${jalur}|${id}` -> pilihan
  private cachePratinjau = new Map<string, Map<string, PratinjauProdi>>();
  private readonly agenMap: Map<string, Agen>;
  private readonly prodiPTN: Prodi[];
  private readonly prodiPTS: Prodi[];
  private readonly validPTN: Set<string>;
  private readonly validPTS: Set<string>;

  readonly kat: Katalog;
  readonly cfg: Config;
  readonly agen: Agen[];
  readonly lalu?: StatAngkatan;

  constructor(kat: Katalog, cfg: Config, agen: Agen[], lalu?: StatAngkatan) {
    this.kat = kat;
    this.cfg = cfg;
    this.agen = agen;
    this.lalu = lalu;
    this.kursi = hitungKursi(kat, cfg, agen.length);
    this.agenMap = new Map(agen.map((a) => [a.pemain.id, a]));
    this.prodiPTN = kat.prodi.filter(
      (p) => kat.kampusById.get(p.kampusId)!.jenis === "PTN",
    );
    this.prodiPTS = kat.prodi.filter(
      (p) => kat.kampusById.get(p.kampusId)!.jenis === "PTS",
    );
    this.validPTN = new Set(this.prodiPTN.map((p) => p.id));
    this.validPTS = new Set(this.prodiPTS.map((p) => p.id));
  }

  get selesai() {
    return this.minggu > this.cfg.totalMinggu;
  }

  kategoriProdi(pid: string): Kategori {
    const p = this.kat.prodiById.get(pid)!;
    return this.kat.kampusById.get(p.kampusId)!.kategori;
  }

  // ---------------------------------------------------------- skor
  skorSNBP(p: Pemain): number {
    // prestasi bonus pendamping, bukan penentu utama
    return (
      (p.nilaiRapor ?? 0) * 0.6 +
      (p.nilaiTKA ?? 0) * 0.4 +
      p.stats.prestasi * 0.5
    );
  }
  skorProdi(p: Pemain, pid: string, jalur: Jalur): number {
    if (jalur === "SNBP") return this.skorSNBP(p);
    const prodi = this.kat.prodiById.get(pid)!;
    const u = p.skorUTBK ? skorBerbobot(p.skorUTBK, prodi.rumpun, this.cfg) : 0;
    const dasar = prodi.butuhPortofolio ? u * 0.5 + p.stats.portofolio * 6 : u;
    // kuota afirmasi daerah 3T di jalur Mandiri
    return jalur === "Mandiri" ? dasar * DAERAH[p.daerah].afirmasi : dasar;
  }

  private kunciDist(jalur: Jalur, pid: string) {
    if (jalur === "SNBP") return "SNBP";
    const p = this.kat.prodiById.get(pid)!;
    return `UTBK|${p.butuhPortofolio ? "seni" : p.rumpun}`;
  }
  private dist(jalur: Jalur, pid: string): number[] {
    return this.distribusi.get(this.kunciDist(jalur, pid)) ?? [];
  }
  private bangunDistribusi() {
    const peserta = this.agen.filter((a) => a.aktif && a.pemain.skorUTBK);
    for (const r of ["saintek", "soshum", "seni"] as Rumpun[]) {
      const contoh = this.kat.prodi.find((p) =>
        r === "seni" ? p.butuhPortofolio : p.rumpun === r && !p.butuhPortofolio,
      )!;
      const arr = peserta
        .map((a) => this.skorProdi(a.pemain, contoh.id, "SNBT"))
        .sort((x, y) => x - y);
      this.distribusi.set(`UTBK|${r}`, arr);
    }
  }

  lantaiSkor(jalur: Jalur, pid: string): number {
    const p = this.kat.prodiById.get(pid)!;
    const k = this.kat.kampusById.get(p.kampusId)!;
    return kuantil(
      this.dist(jalur, pid),
      lantaiPersentil(this.cfg, k.jenis, k.kategori),
    );
  }

  mampuBayar(p: Pemain, pid: string, jalur: Jalur): boolean {
    const kat = this.kategoriProdi(pid);
    if (jalur !== "Mandiri" && jalur !== "PTS") return true;
    const syarat = (
      jalur === "Mandiri"
        ? this.cfg.syaratEkonomiMandiri
        : this.cfg.syaratEkonomiPTS
    )[kat];
    const efektif =
      p.ekonomi +
      Math.floor(p.stats.uang / this.cfg.tabunganPengganti) +
      (p.flags.kipk ? 2 : 0);
    return efektif >= syarat;
  }

  // ---------------------------------------------------------- info pilihan
  prodiJalur(jalur: Jalur): Prodi[] {
    return jalur === "PTS" ? this.prodiPTS : this.prodiPTN;
  }

  kursiJalur(pid: string, jalur: Jalur): number {
    const k = this.kursi.get(pid);
    if (!k) return 0;
    return k[jalur];
  }

  infoPilih(a: Agen, jalur: Jalur): InfoPilih {
    const p = a.pemain;
    return {
      jalur,
      prodi: this.prodiJalur(jalur),
      maks: this.cfg.maksPilihan[jalur],
      skor: (pid) => this.skorProdi(p, pid, jalur),
      persentilDiri: (pid) =>
        Math.max(
          0,
          Math.min(
            1,
            persentil(this.dist(jalur, pid), this.skorProdi(p, pid, jalur)) +
              a.noiseTryout,
          ),
        ),
      perkiraanBatasPersentil: (pid) => {
        const s = this.lalu?.[jalur].get(pid);
        if (s && Number.isFinite(s.batasPersentil)) return s.batasPersentil;
        const kat = this.kategoriProdi(pid);
        const k = this.kat.kampusById.get(
          this.kat.prodiById.get(pid)!.kampusId,
        )!;
        // angkatan lalu tidak ada peminat: batasnya hanya lantai
        if (this.lalu && !s) return lantaiPersentil(this.cfg, k.jenis, kat);
        return Math.max(
          DEFAULT_BATAS[String(kat)] - (k.jenis === "PTS" ? 0.15 : 0),
          lantaiPersentil(this.cfg, k.jenis, kat),
        );
      },
      // ada data angkatan lalu tapi prodi tidak muncul = tidak ada peminat sama sekali
      peminatLalu: (pid) =>
        this.lalu ? (this.lalu[jalur].get(pid)?.peminat ?? 0) : undefined,
      kursi: (pid) => this.kursiJalur(pid, jalur),
      kategori: (pid) => this.kategoriProdi(pid),
      mampuBayar: (pid) => this.mampuBayar(p, pid, jalur),
    };
  }

  // Jalur yang menunggu pilihan pemain di minggu ini (untuk UI prototipe).
  butuhPilihan(a: Agen): Jalur[] {
    if (!a.aktif) return [];
    if (
      this.minggu === this.cfg.mingguSNBP &&
      this.eligibleIds.has(a.pemain.id)
    )
      return ["SNBP"];
    if (this.minggu === this.cfg.mingguSNBT) return ["SNBT"];
    if (this.minggu === this.cfg.mingguMandiri) return ["Mandiri", "PTS"];
    return [];
  }
  isEligible(id: string) {
    return this.eligibleIds.has(id);
  }

  // ---------------------------------------------------------- langkah
  jawabEvent(a: Agen, idx: number) {
    if (!a.eventTertunda) return;
    terapkanEvent(a.pemain, a.eventTertunda, idx, a.rng);
    a.eventTertunda = undefined;
  }

  jawabTryout(a: Agen, jawaban: (number | null)[]) {
    const t = a.tryoutTertunda;
    if (!t) return 0;
    a.tryoutTertunda = undefined;
    return terapkanTryout(a.pemain, t.soal, jawaban, this.cfg, t.no, t.minggu);
  }

  langkah() {
    if (this.selesai) return;
    const w = this.minggu;
    const cfg = this.cfg;
    const noTryout = cfg.mingguTryout.indexOf(w) + 1;
    // kunci pilihan bot di awal minggu seleksi (sebelum aksi minggu ini mengubah uang dsb.)
    if (w === cfg.mingguSNBP) this.siapkanPilihanBot("SNBP");
    if (w === cfg.mingguSNBT) this.siapkanPilihanBot("SNBT");
    if (w === cfg.mingguMandiri) {
      this.siapkanPilihanBot("Mandiri");
      this.siapkanPilihanBot("PTS");
    }
    for (const a of this.agen) {
      if (!a.aktif) continue;
      if (a.eventTertunda) this.jawabEvent(a, 0);
      if (a.tryoutTertunda) this.jawabTryout(a, []); // tidak dijawab = tidak ada kenaikan dari benar
      const rencana = a.kebijakan.rencana(a.pemain, w);
      const res = jalankanMinggu(
        a.pemain,
        rencana,
        a.rng,
        cfg,
        a.kebijakan.mingguHarian?.(a.pemain),
      );
      a.mingguTerakhir = res;
      if (res.event) {
        const pilihan = a.kebijakan.pilihEvent(a.pemain, res.event);
        if (pilihan === null) a.eventTertunda = res.event;
        else terapkanEvent(a.pemain, res.event, pilihan, a.rng);
      }
      if (noTryout > 0) {
        // bot tidak perlu teks soal (lebih cepat); subtes & peluang jawabnya sama persis
        const soal = a.kebijakan.manual
          ? pilihSoalTryout(a.pemain, w)
          : soalTryoutBot(a.pemain, w);
        const jawab = a.kebijakan.jawabTryout?.(a.pemain, soal);
        if (jawab === null)
          a.tryoutTertunda = { no: noTryout, minggu: w, soal };
        else
          terapkanTryout(
            a.pemain,
            soal,
            jawab ?? jawabanBot(a.pemain, soal, a.rng),
            cfg,
            noTryout,
            w,
          );
      }
      const alumni = !!a.pemain.flags.alumni; // gap year: tidak ada ujian sekolah & tidak bisa SNBP
      if (w === cfg.mingguTKA && !alumni)
        a.pemain.nilaiTKA = ujianTKA(a.pemain, a.rng);
      if (w === cfg.mingguPTS && !alumni) ujianSekolah(a.pemain, a.rng, "PTS");
      if (w === cfg.mingguPAS && !alumni) ujianSekolah(a.pemain, a.rng, "PAS");
      if (w === cfg.mingguRapor && !alumni)
        a.pemain.nilaiRapor = hitungRapor(a.pemain);
      if (w === cfg.mingguUTBK) {
        // ongkos perjalanan ke lokasi UTBK (luar Jawa / 3T)
        const ongkos = DAERAH[a.pemain.daerah].biayaUTBK;
        if (ongkos > 0) {
          if (a.pemain.stats.uang >= ongkos) a.pemain.stats.uang -= ongkos;
          else {
            a.pemain.stats.uang = 0;
            a.pemain.stats.stres = Math.min(100, a.pemain.stats.stres + 8);
            a.pemain.log.push(
              "Ongkos ke lokasi UTBK kurang. Kamu meminjam uang dan berangkat dengan cemas.",
            );
          }
        }
      }
    }
    if (w === cfg.mingguRapor) this.tetapkanEligible();
    if (w === cfg.mingguSNBP) this.seleksi("SNBP");
    if (w === cfg.mingguUTBK) {
      for (const a of this.agen)
        if (a.aktif)
          a.pemain.skorUTBK = terapkanHariH(
            ujianUTBK(a.pemain, a.rng, cfg),
            a.pemain.hariH,
          );
      this.bangunDistribusi();
    }
    if (w === cfg.mingguSNBT) this.seleksi("SNBT");
    if (w === cfg.mingguMandiri) this.seleksiMandiriPTS();
    for (const a of this.agen) if (a.aktif) a.pemain.minggu = w + 1;
    this.minggu++;
  }

  jalankanSampaiSelesai() {
    while (!this.selesai) this.langkah();
  }

  private tetapkanEligible() {
    const aktif = this.agen.filter((a) => a.aktif);
    const urut = aktif
      .filter((a) => !a.pemain.flags.alumni)
      .sort((x, y) => (y.pemain.nilaiRapor ?? 0) - (x.pemain.nilaiRapor ?? 0));
    const n = Math.round(aktif.length * this.cfg.eligibleSNBP);
    this.eligibleIds = new Set(urut.slice(0, n).map((a) => a.pemain.id));
    for (const a of this.agen)
      a.pemain.eligibleSNBP = this.eligibleIds.has(a.pemain.id);
    const skor = urut
      .slice(0, n)
      .map((a) => this.skorSNBP(a.pemain))
      .sort((x, y) => x - y);
    this.distribusi.set("SNBP", skor);
  }

  private pelamar(a: Agen, jalur: Jalur, pilihan: string[]): Pelamar {
    return {
      id: a.pemain.id,
      pilihan: pilihan.slice(0, this.cfg.maksPilihan[jalur]),
      skor: (pid) => this.skorProdi(a.pemain, pid, jalur),
      tie: a.tie,
    };
  }

  private pesertaJalur(jalur: Jalur): Agen[] {
    return this.agen.filter(
      (a) => a.aktif && (jalur !== "SNBP" || this.eligibleIds.has(a.pemain.id)),
    );
  }

  // Pilihan bot dihitung sekali di awal minggu seleksi dan disimpan, supaya pratinjau
  // persaingan yang dilihat pemain sama persis dengan yang dipakai saat seleksi.
  private pilihanAgen(a: Agen, jalur: Jalur): string[] {
    const valid = jalur === "PTS" ? this.validPTS : this.validPTN;
    const kunci = `${this.minggu}|${jalur}|${a.pemain.id}`;
    if (!a.kebijakan.manual && this.pilihanBot.has(kunci))
      return this.pilihanBot.get(kunci)!;
    const raw = [
      ...new Set(
        a.kebijakan
          .pilih(a.pemain, this.infoPilih(a, jalur))
          .filter((pid) => valid.has(pid)),
      ),
    ];
    if (!a.kebijakan.manual) this.pilihanBot.set(kunci, raw);
    return raw;
  }

  private siapkanPilihanBot(jalur: Jalur) {
    for (const a of this.pesertaJalur(jalur))
      if (!a.kebijakan.manual) this.pilihanAgen(a, jalur);
  }

  private kumpulkanPilihan(jalur: Jalur, peserta: Agen[]) {
    return peserta.map((a) => ({ a, pilihan: this.pilihanAgen(a, jalur) }));
  }

  private kapasitasSNBT(pid: string) {
    const sisaSNBP =
      this.kursiJalur(pid, "SNBP") -
      (this.laporan.SNBP?.get(pid)?.diterima.length ?? 0);
    return this.kursiJalur(pid, "SNBT") + sisaSNBP;
  }

  private kapasitasMandiri(pid: string) {
    const k = this.kursi.get(pid)!;
    const terisi = (j: "SNBP" | "SNBT") =>
      this.laporan[j]?.get(pid)?.diterima.length ?? 0;
    return k.Mandiri + (k.SNBP - terisi("SNBP")) + (k.SNBT - terisi("SNBT"));
  }

  // Hari mendaftar bot selama 5 hari masa pendaftaran: yang nekat mendaftar duluan,
  // yang suka cari prodi sepi menunggu sampai akhir.
  hariDaftar(a: Agen): number {
    const gaya = a.label?.pilih;
    const geser = gaya === "nekat" ? -1 : gaya === "cariSepi" ? 1 : 0;
    return Math.max(1, Math.min(5, 1 + Math.floor(a.tie * 5) + geser));
  }

  // Peta persaingan: hasil seleksi sementara dari pendaftar bot sampai hari ke-`hari` (tanpa pemain manusia).
  pratinjau(jalur: Jalur, hari = 5): Map<string, PratinjauProdi> {
    const kunciCache = `${this.minggu}|${jalur}|${hari}`;
    const ada = this.cachePratinjau.get(kunciCache);
    if (ada) return ada;
    const bot = (j: Jalur) =>
      this.pesertaJalur(j)
        .filter(
          (a) =>
            !a.kebijakan.manual && (hari >= 5 || this.hariDaftar(a) <= hari),
        )
        .map((a) => ({
          a,
          pilihan: this.pilihanAgen(a, j).filter((pid) =>
            j === "Mandiri" || j === "PTS"
              ? this.mampuBayar(a.pemain, pid, j)
              : true,
          ),
        }))
        .filter((d) => d.pilihan.length);
    const jalankan = (
      j: Jalur,
      daftar: { a: Agen; pilihan: string[] }[],
      kap: (pid: string) => number,
    ) =>
      deferredAcceptance(
        daftar.map((d) => this.pelamar(d.a, j, d.pilihan)),
        kap,
        (pid) => this.lantaiSkor(j, pid),
      );
    let hasil;
    if (jalur === "SNBP")
      hasil = jalankan("SNBP", bot("SNBP"), (pid) =>
        this.kursiJalur(pid, "SNBP"),
      );
    else if (jalur === "SNBT")
      hasil = jalankan("SNBT", bot("SNBT"), (pid) => this.kapasitasSNBT(pid));
    else {
      const m = jalankan("Mandiri", bot("Mandiri"), (pid) =>
        this.kapasitasMandiri(pid),
      );
      if (jalur === "Mandiri") hasil = m;
      else {
        const lolos = new Set(m.penempatan.keys());
        hasil = jalankan(
          "PTS",
          bot("PTS").filter((d) => !lolos.has(d.a.pemain.id)),
          (pid) => this.kursiJalur(pid, "PTS"),
        );
      }
    }
    const out = new Map<string, PratinjauProdi>();
    for (const [pid, l] of hasil.laporan)
      out.set(pid, {
        peminat: l.peminat,
        kursi: l.kursi,
        terisi: l.diterima.length,
        batas: nilaiBatas(l),
      });
    this.cachePratinjau.set(kunciCache, out);
    return out;
  }

  // Nilai batas sementara untuk prodi tanpa pendaftar lain = lantai minimum.
  batasSementara(jalur: Jalur, pid: string, hari = 5): number {
    return (
      this.pratinjau(jalur, hari).get(pid)?.batas ?? this.lantaiSkor(jalur, pid)
    );
  }

  private seleksi(jalur: "SNBP" | "SNBT") {
    const peserta = this.agen.filter(
      (a) => a.aktif && (jalur === "SNBT" || this.eligibleIds.has(a.pemain.id)),
    );
    const daftar = this.kumpulkanPilihan(jalur, peserta).filter(
      (d) => d.pilihan.length,
    );
    const pel = daftar.map((d) => this.pelamar(d.a, jalur, d.pilihan));
    // kursi SNBP yang tidak terisi dialihkan ke SNBT
    const kapasitas = (pid: string) =>
      jalur === "SNBP" ? this.kursiJalur(pid, "SNBP") : this.kapasitasSNBT(pid);
    const { penempatan, laporan } = deferredAcceptance(
      pel,
      kapasitas,
      (pid) => this.lantaiSkor(jalur, pid),
      (pl, pid) =>
        !this.kat.prodiById.get(pid)!.butuhPortofolio ||
        this.agenById(pl.id)!.pemain.stats.portofolio > 0,
    );
    this.laporan[jalur] = laporan;
    for (const [i, pl] of pel.entries()) {
      const a = daftar[i].a;
      const h = susunHasil(jalur, pl, penempatan, laporan);
      a.hasil.push(h);
      a.akhir = h;
      if (h.diterima) a.aktif = false;
    }
  }

  private seleksiMandiriPTS() {
    const peserta = this.agen.filter((a) => a.aktif);
    // Mandiri: kursi Mandiri + sisa kursi SNBP & SNBT yang tidak terisi
    const sisa = (pid: string) => this.kapasitasMandiri(pid);
    const pilM = this.kumpulkanPilihan("Mandiri", peserta).map((d) => ({
      a: d.a,
      pilihan: d.pilihan.filter((pid) =>
        this.mampuBayar(d.a.pemain, pid, "Mandiri"),
      ),
    }));
    const pilP = this.kumpulkanPilihan("PTS", peserta).map((d) => ({
      a: d.a,
      pilihan: d.pilihan.filter((pid) =>
        this.mampuBayar(d.a.pemain, pid, "PTS"),
      ),
    }));
    const dM = pilM.filter((d) => d.pilihan.length);
    const pelM = dM.map((d) => this.pelamar(d.a, "Mandiri", d.pilihan));
    const m = deferredAcceptance(pelM, sisa, (pid) =>
      this.lantaiSkor("Mandiri", pid),
    );
    this.laporan.Mandiri = m.laporan;
    const lolosMandiri = new Set(m.penempatan.keys());
    // PTS: yang sudah lolos Mandiri melepas kursi PTS-nya
    const dP = pilP.filter(
      (d) => d.pilihan.length && !lolosMandiri.has(d.a.pemain.id),
    );
    const pelP = dP.map((d) => this.pelamar(d.a, "PTS", d.pilihan));
    const t = deferredAcceptance(
      pelP,
      (pid) => this.kursiJalur(pid, "PTS"),
      (pid) => this.lantaiSkor("PTS", pid),
    );
    this.laporan.PTS = t.laporan;

    for (const [i, pl] of pelM.entries()) {
      const a = dM[i].a;
      const h = susunHasil("Mandiri", pl, m.penempatan, m.laporan);
      a.hasil.push(h);
      a.akhir = h;
    }
    for (const [i, pl] of pelP.entries()) {
      const a = dP[i].a;
      const h = susunHasil("PTS", pl, t.penempatan, t.laporan);
      a.hasil.push(h);
      if (h.diterima || !a.akhir?.diterima) a.akhir = h;
    }
    for (const a of peserta) a.aktif = false;
  }

  // Distribusi skor UTBK berbobot per rumpun (urut naik), untuk tryout angkatan berikutnya.
  distribusiUTBK(rumpun: Rumpun): number[] {
    return [...(this.distribusi.get(`UTBK|${rumpun}`) ?? [])];
  }

  agenById(id: string) {
    return this.agenMap.get(id);
  }

  // Statistik untuk dipakai angkatan berikutnya ("nilai batas angkatan lalu").
  statistik(): StatAngkatan {
    const out = {
      SNBP: new Map(),
      SNBT: new Map(),
      Mandiri: new Map(),
      PTS: new Map(),
    } as StatAngkatan;
    for (const j of ["SNBP", "SNBT", "Mandiri", "PTS"] as Jalur[]) {
      const lap = this.laporan[j];
      if (!lap) continue;
      for (const [pid, l] of lap) {
        const batas = nilaiBatas(l);
        out[j].set(pid, {
          batas,
          batasPersentil: Number.isFinite(batas)
            ? persentil(this.dist(j, pid), batas)
            : 0,
          peminat: l.peminat,
          kursi: l.kursi,
          terisi: l.diterima.length,
        });
      }
    }
    return out;
  }
}

export function buatAgen(
  pemain: Pemain,
  kebijakan: Kebijakan,
  rng: Rng,
  label?: Record<string, string>,
): Agen {
  return {
    pemain,
    kebijakan,
    rng,
    tie: rng.next(),
    noiseTryout: rng.range(-0.04, 0.04),
    aktif: true,
    hasil: [],
    label,
  };
}

export const EKONOMI_ACAK = (rng: Rng): EkonomiTier => {
  const r = rng.next();
  return (
    r < 0.15 ? 1 : r < 0.4 ? 2 : r < 0.75 ? 3 : r < 0.92 ? 4 : 5
  ) as EkonomiTier;
};
