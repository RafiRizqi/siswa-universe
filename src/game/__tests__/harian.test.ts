import { describe, expect, it } from "vitest";
import {
  alasanOpsi,
  BARANG,
  biayaEnergi,
  hargaBimbelSesi,
  upahSif,
  cuacaHari,
  GILIRAN_PER_HARI,
  hariDalamMinggu,
  OPSI_BY_ID,
  pulihMalam,
  TEMPAT,
  tempatPilihan,
  type DefOpsi,
} from "../../engine";
import { Sesi } from "../sesi";

const OPSI = {
  nama: "Tes",
  ekonomi: 3 as const,
  minat: "saintek" as const,
  latar: "ramai" as const,
  daerah: "kotaJawa" as const,
};

// Jalankan satu giliran lalu lewati soal kilat bila muncul (untuk tes yang fokus ke hal lain).
function giliran(
  s: Sesi,
  id: string,
  sub?: Parameters<Sesi["jalankanGiliran"]>[1],
) {
  const r = s.jalankanGiliran(id, sub);
  if (s.soalKilat) s.jawabKilat(null);
  return r;
}

// Satu langkah pemain sederhana: urus event/tryout/pendaftaran, pilih tempat, lalu opsi pertama yang bisa.
function langkah(s: Sesi, i: number, pilihOpsi?: (ops: DefOpsi[]) => DefOpsi) {
  if (s.eventTertunda) return s.jawabEvent(i % 2);
  if (s.tryoutTertunda)
    return s.jawabTryout(
      s.tryoutTertunda.soal.map((q, k) =>
        k % 2 ? q.kunci : (q.kunci + 1) % q.opsi.length,
      ),
    );
  if (s.soalKilat)
    return s.jawabKilat(
      i % 3 === 0
        ? null
        : i % 3 === 1
          ? s.soalKilat.kunci
          : (s.soalKilat.kunci + 1) % 4,
    );
  if (s.butuhHariH && (s.mingguPaksa || s.harian.selesaiMinggu))
    return s.jawabHariH(
      i % 2 ? null : s.soalHariH().map((q, k) => (k % 3 ? q.kunci : null)),
    );
  if (s.mingguPaksa)
    return s.jalani([
      { id: "istirahat" },
      { id: "istirahat" },
      { id: "istirahat" },
    ]);
  const h = s.harian;
  if (s.masaTunggu || h.selesaiMinggu) {
    for (const j of s.butuhPilihan()) {
      const info = s.infoPilih(j);
      s.setPilihan(
        j,
        info.prodi
          .filter((p) => info.kursi(p.id) > 0 && info.mampuBayar(p.id))
          .slice(0, info.maks)
          .map((p) => p.id),
      );
    }
    return s.masaTunggu
      ? s.jalani([{ id: "istirahat" }, { id: "bantuOrtu" }, { id: "santai" }])
      : s.akhiriMinggu();
  }
  if (h.pilihTempat) {
    const daftar = s
      .tempatPilihan()
      .filter((t) => t === h.tempat || TEMPAT[t].ongkos <= s.pemain.stats.uang);
    return s.pilihTempat(daftar[i % daftar.length]);
  }
  const ops = s
    .opsiGiliran()
    .filter((x) => !alasanOpsi(s.pemain, s.cfg, s.minggu, x));
  const o = pilihOpsi ? pilihOpsi(ops) : ops[i % ops.length];
  return s.jalankanGiliran(o.id, o.subtes === "pilih" ? "PK" : undefined);
}

describe("sistem harian ala KSS", () => {
  it("satu hari sekolah: 4 giliran pagi di sekolah, lalu pilih tempat sore & malam", () => {
    const s = Sesi.buat(OPSI, 101);
    const h = s.harian;
    expect(h.tempat).toBe("kelas");
    expect(h.pilihTempat).toBe(false);
    for (let g = 0; g < 4; g++) {
      const ops = s.opsiGiliran();
      expect(ops.length).toBeGreaterThan(0);
      expect(ops.length).toBeLessThanOrEqual(4);
      // jam istirahat (giliran ke-3) memakai kantin/perpus/lapangan/BK, jam pelajaran memakai kelas/lab
      const asal = new Set(ops.map((o) => o.tempat));
      if (g === 2)
        expect(
          [...asal].every((t) =>
            ["kantin", "perpus", "lapangan", "bk"].includes(t),
          ),
        ).toBe(true);
      else
        expect([...asal].every((t) => ["kelas", "lab"].includes(t))).toBe(true);
      giliran(s, ops.find((o) => (o.energi ?? 0) <= 2)?.id ?? ops[0].id, "PU");
    }
    expect(h.giliran).toBe(4);
    expect(h.pilihTempat).toBe(true);
    expect(s.opsiGiliran()).toEqual([]);
    expect(s.tempatPilihan()).toContain("perpus");
    expect(() => s.jalankanGiliran("rumah.istirahat")).toThrow();
    s.pilihTempat("rumah");
    giliran(s, "rumah.istirahat");
    giliran(s, "rumah.istirahat");
    expect(h.pilihTempat).toBe(true);
    const malam = s.tempatPilihan();
    expect(malam).toContain("rumah");
    expect(malam).not.toContain("taman");
    expect(malam).not.toContain("perpus");
    s.pilihTempat("rumah");
    giliran(s, "rumah.istirahat");
    giliran(s, "rumah.istirahat");
    // hari kedua (akhir pekan) mulai di rumah
    expect(h.hari).toBe(1);
    expect(h.giliran).toBe(0);
    expect(h.tempat).toBe("rumah");
    expect(h.catatanSebelum?.label).toBe("Hari sekolah");
  });

  it("opsi deterministik dari seed & riwayat, opsi di luar daftar ditolak", () => {
    const a = Sesi.buat(OPSI, 202);
    const b = Sesi.buat(OPSI, 202);
    expect(a.opsiGiliran().map((o) => o.id)).toEqual(
      b.opsiGiliran().map((o) => o.id),
    );
    const asing = [...OPSI_BY_ID.keys()].find(
      (id) => !a.opsiGiliran().some((o) => o.id === id),
    )!;
    expect(() => a.jalankanGiliran(asing)).toThrow();
    const sebelum = a
      .opsiGiliran()
      .map((o) => o.id)
      .join();
    a.acakUlang();
    expect(a.harian.tiket).toBe(2);
    expect(a.opsiGiliran().length).toBeGreaterThan(0);
    // acak ulang bersifat deterministik
    b.acakUlang();
    expect(a.opsiGiliran().map((o) => o.id)).toEqual(
      b.opsiGiliran().map((o) => o.id),
    );
    void sebelum;
  });

  it("ongkos dibayar sekali saat pindah tempat, tetap di tempat yang sama gratis", () => {
    const s = Sesi.buat({ ...OPSI, ekonomi: 5 }, 303);
    for (let g = 0; g < 4; g++) giliran(s, s.opsiGiliran()[0].id, "PU");
    const uang = s.pemain.stats.uang;
    s.pilihTempat("kafe");
    expect(s.pemain.stats.uang).toBe(uang - TEMPAT.kafe.ongkos);
    giliran(
      s,
      s.opsiGiliran().find((o) => !o.biaya)?.id ?? s.opsiGiliran()[0].id,
      "PU",
    );
    giliran(
      s,
      s.opsiGiliran().find((o) => !o.biaya)?.id ?? s.opsiGiliran()[0].id,
      "PU",
    );
    const u2 = s.pemain.stats.uang;
    s.pilihTempat("kafe");
    expect(s.pemain.stats.uang).toBe(u2);
  });

  it("energi habis: pingsan, sisa hari hilang, pagi berikutnya energi minimal 35", () => {
    const s = Sesi.buat(OPSI, 404);
    const h = s.harian;
    let pingsan = false;
    for (let i = 0; i < 200 && !pingsan; i++) {
      if (h.pilihTempat) {
        s.pilihTempat(s.tempatPilihan().includes("kerja") ? "kerja" : "rumah");
        continue;
      }
      if (h.selesaiMinggu) {
        s.akhiriMinggu();
        continue;
      }
      if (s.eventTertunda) s.jawabEvent(0);
      if (s.tryoutTertunda) s.jawabTryout([]);
      const ops = s.opsiGiliran();
      const berat = [...ops].sort(
        (a, b) => biayaEnergi(s.pemain, b) - biayaEnergi(s.pemain, a),
      )[0];
      const r = giliran(s, berat.id, "PU");
      if (r.pingsan) {
        pingsan = true;
        expect(r.hariSelesai).toBe(true);
        expect(h.catatanSebelum?.pingsan).toBe(true);
        expect(h.energi).toBeGreaterThanOrEqual(35);
        expect(h.totalPingsan).toBe(1);
      }
    }
    expect(pingsan).toBe(true);
  });

  it("target mingguan, laporan berisi semua giliran, minggu berikutnya siap", () => {
    const s = Sesi.buat(OPSI, 505);
    const t = s.harian.target;
    expect(t).toBeDefined();
    let lap;
    for (let i = 0; i < 400 && !lap; i++) {
      const r = langkah(s, i);
      if (r && typeof r === "object" && "minggu" in r) lap = r;
    }
    expect(lap!.minggu).toBe(1);
    expect(lap!.aksi.length).toBe(2 * GILIRAN_PER_HARI);
    expect(s.minggu).toBe(2);
    expect(s.harian.hari).toBe(0);
    expect(s.harian.aksiMinggu.length).toBe(0);
    expect(s.harian.selesaiMinggu).toBe(false);
  });

  it("koperasi: alat yang sama digabung naik tier, tas maksimal 3", () => {
    const s = Sesi.buat({ ...OPSI, ekonomi: 5 }, 606);
    const h = s.harian;
    s.pemain.stats.uang = 5_000_000;
    h.koperasi = [
      { id: "jam", tier: 1 },
      { id: "jam", tier: 1 },
      { id: "map", tier: 1 },
      { id: "earphone", tier: 2 },
      { id: "kalkulator", tier: 1 },
      { id: "roti" },
    ];
    s.beli(0); // jam C
    s.beli(0); // jam C lagi → digabung jadi B
    expect(h.tas).toEqual([{ id: "jam", subtes: undefined, tier: 2 }]);
    s.beli(0); // map
    s.beli(0); // earphone
    expect(h.tas.length).toBe(3);
    expect(() => s.beli(0)).toThrow(); // kalkulator: tas penuh
    const e = (h.energi = 50);
    s.beli(1); // roti
    expect(h.energi).toBe(e + 25);
    expect(BARANG.roti.alat).toBeUndefined();
  });

  it("riwayat harian (tempat, giliran, acak, belanja, akhir minggu) dipulihkan identik", () => {
    const a = Sesi.buat({ ...OPSI, minat: "soshum" }, 707);
    for (let i = 0; i < 700 && a.minggu <= 6; i++) {
      if (i % 37 === 5 && a.harian.tiket > 0 && a.opsiGiliran().length)
        a.acakUlang();
      if (
        i % 53 === 7 &&
        a.harian.koperasi.length &&
        !a.harian.selesaiMinggu &&
        !a.mingguPaksa &&
        !a.eventTertunda &&
        !a.tryoutTertunda
      ) {
        try {
          a.beli(a.harian.koperasi.length - 1);
        } catch {
          /* uang kurang / tas penuh */
        }
      }
      langkah(a, i);
    }
    const b = Sesi.pulihkan(JSON.parse(JSON.stringify(a.simpanan())));
    expect(b.minggu).toBe(a.minggu);
    expect(b.pemain.stats).toEqual(a.pemain.stats);
    expect(b.harian.energi).toBe(a.harian.energi);
    expect(b.harian.tas).toEqual(a.harian.tas);
    expect(b.harian.target).toEqual(a.harian.target);
    expect(b.harian.giliran).toBe(a.harian.giliran);
    expect(b.harian.tiket).toBe(a.harian.tiket);
    expect(
      b.angkatan.agen.slice(1, 40).map((x) => x.pemain.stats.stres),
    ).toEqual(a.angkatan.agen.slice(1, 40).map((x) => x.pemain.stats.stres));
  });

  it("minggu yang sudah berjalan per giliran tidak bisa dijalankan sekaligus", () => {
    const s = Sesi.buat(OPSI, 808);
    giliran(s, s.opsiGiliran()[0].id, "PU");
    expect(() =>
      s.jalani([{ id: "istirahat" }, { id: "istirahat" }, { id: "istirahat" }]),
    ).toThrow();
    expect(() => s.akhiriMinggu()).toThrow();
  });

  it("mode sebulan: mulai minggu SNBP, 7 hari per minggu, minggu UTBK hanya hari-H", () => {
    const s = Sesi.buat({ ...OPSI, mode: "sebulan" }, 909);
    expect(s.minggu).toBe(s.cfg.mingguSNBP);
    expect(s.pemain.nilaiRapor).toBeDefined();
    expect(hariDalamMinggu("sebulan", s.minggu, s.cfg)).toBe(7);
    expect(hariDalamMinggu("sebulan", s.cfg.mingguUTBK, s.cfg)).toBe(1);
    expect(s.riwayat.length).toBe(s.cfg.mingguSNBP - 1);
    // sebulan juga bisa disimpan & dipulihkan
    for (let i = 0; i < 60; i++) langkah(s, i);
    const b = Sesi.pulihkan(JSON.parse(JSON.stringify(s.simpanan())));
    expect(b.pemain.stats).toEqual(s.pemain.stats);
    expect(Sesi.mingguDariSimpanan(s.simpanan())).toBe(s.minggu);
  });

  it("permainan penuh sistem harian selesai tanpa galat", () => {
    const s = Sesi.buat(OPSI, 1001);
    let n = 0;
    while (!s.selesai && n++ < 3000)
      langkah(s, n, (ops) =>
        ops.find((o) => (o.energi ?? 0) < 0) && s.harian.energi < 30
          ? ops.find((o) => (o.energi ?? 0) < 0)!
          : ops[n % ops.length],
      );
    expect(s.selesai).toBe(true);
    expect(s.manusia.akhir).toBeDefined();
  });

  it('jam pelajaran sebelum rapor selalu menyediakan "Dengarkan guru"', () => {
    const s = Sesi.buat(OPSI, 1111);
    for (let g = 0; g < 4; g++) {
      const ops = s.opsiGiliran();
      if (g !== 2)
        expect(ops.some((o) => o.id === "kelas.perhatikan")).toBe(true);
      giliran(s, ops[0].id, "PU");
    }
  });

  it("begadang hanya muncul malam & mengurangi pemulihan energi", () => {
    const s = Sesi.buat(OPSI, 1212);
    const h = s.harian;
    // bukan malam: tidak pernah ada begadang
    for (let g = 0; g < 6; g++) {
      if (h.pilihTempat) s.pilihTempat("rumah");
      expect(s.opsiGiliran().some((o) => o.id === "rumah.begadang")).toBe(
        false,
      );
      giliran(
        s,
        s
          .opsiGiliran()
          .find((o) => (o.energi ?? 0) < 0 || o.aksi === "istirahat")?.id ??
          s.opsiGiliran()[0].id,
        "PU",
      );
    }
    s.pilihTempat("rumah");
    const normal = pulihMalam(s.pemain);
    h.utangTidur = 22;
    expect(pulihMalam(s.pemain)).toBe(normal - 22);
    h.utangTidur = 0;
  });

  it("hujan menutup taman & lapangan sore itu", () => {
    let ketemu = false;
    for (let seed = 1; seed < 400 && !ketemu; seed++) {
      for (let w = 17; w <= 30 && !ketemu; w++) {
        if (!cuacaHari(seed, w, 0).hujan) continue;
        const s = Sesi.buat(OPSI, 5);
        const daftar = tempatPilihan(s.pemain, s.cfg, w, 0, "sore", seed);
        expect(daftar).not.toContain("taman");
        expect(daftar).not.toContain("lapangan");
        expect(tempatPilihan(s.pemain, s.cfg, w, 0, "sore")).toContain("taman");
        ketemu = true;
      }
    }
    expect(ketemu).toBe(true);
  });

  it("mode sebulan: amnesia mengembalikan kemampuan UTBK ke titik awal, rapor tetap", () => {
    const a = Sesi.buat({ ...OPSI, mode: "sebulan" }, 1313);
    const b = Sesi.buat(OPSI, 1313);
    expect(a.pemain.flags.amnesia).toBe(true);
    expect(a.pemain.stats.subtes).toEqual(b.pemain.stats.subtes);
    expect(a.pemain.nilaiRapor).toBeGreaterThan(0);
  });

  it("setelah UTBK tidak ada giliran harian (masa menunggu)", () => {
    const s = Sesi.buat({ ...OPSI, mode: "sebulan" }, 1414);
    let n = 0;
    while (!s.masaTunggu && !s.selesai && n++ < 2000) langkah(s, n);
    if (!s.selesai) {
      expect(s.minggu).toBe(s.cfg.mingguUTBK + 1);
      expect(s.opsiGiliran()).toEqual([]);
    }
  });

  it("tidak pernah semua kotak terkunci (uang & relasi habis)", () => {
    const s = Sesi.buat(OPSI, 1515);
    const p = s.pemain;
    const h = s.harian;
    p.stats.uang = 0;
    p.stats.relTeman = 10;
    for (const t of [
      "kafe",
      "bimbel",
      "tokoBuku",
      "taman",
      "kerja",
      "rumah",
    ] as const) {
      h.tempat = t;
      h.giliran = 4;
      h.pilihTempat = false;
      for (let k = 0; k < 25; k++) {
        h.acakKe = k;
        const ops = s.opsiGiliran();
        expect(ops.length).toBeGreaterThan(0);
        expect(ops.some((o) => !alasanOpsi(p, s.cfg, s.minggu, o))).toBe(true);
      }
    }
  });

  it("keuangan nyata: bimbel bayar penuh per sesi, uang kurang = terkunci, kerja dapat upah sif", () => {
    const s = Sesi.buat({ ...OPSI, ekonomi: 5 }, 1616);
    const p = s.pemain;
    const h = s.harian;
    h.tempat = "bimbel";
    h.giliran = 4;
    h.pilihTempat = false;
    let kelas: DefOpsi | undefined;
    for (let k = 0; k < 30 && !kelas; k++) {
      h.acakKe = k;
      kelas = s.opsiGiliran().find((o) => o.id === "bimbel.kelas");
    }
    expect(kelas).toBeDefined();
    const harga = hargaBimbelSesi(p, s.cfg);
    expect(harga).toBeGreaterThanOrEqual(50_000);
    p.stats.uang = harga - 1;
    expect(alasanOpsi(p, s.cfg, s.minggu, kelas!)).toMatch(/Uang kurang/);
    p.stats.uang = harga + 5_000;
    giliran(s, "bimbel.kelas", "PK");
    expect(p.stats.uang).toBe(5_000);
    // kerja satu sif
    h.tempat = "kerja";
    h.acakKe = 0;
    const uang = p.stats.uang;
    const sif = s.opsiGiliran().find((o) => o.id === "kerja.sif")!;
    giliran(s, sif.id);
    expect(p.stats.uang).toBe(uang + upahSif(p));
  });

  it("energi tepat habis: hari langsung berganti tanpa pingsan", () => {
    const s = Sesi.buat(OPSI, 1717);
    const h = s.harian;
    const o = s.opsiGiliran().find((x) => biayaEnergi(s.pemain, x) > 0)!;
    h.energi = biayaEnergi(s.pemain, o);
    const r = giliran(s, o.id, "PU");
    expect(r.hariSelesai).toBe(true);
    expect(r.pingsan).toBe(false);
    expect(h.totalPingsan).toBe(0);
    expect(h.hari).toBe(1);
    expect(h.catatanSebelum?.pingsan).toBe(false);
  });

  it("soal kilat muncul setelah belajar, menahan giliran, dan tercatat di riwayat", () => {
    const s = Sesi.buat(OPSI, 1818);
    let n = 0;
    while (!s.soalKilat && n++ < 600) langkah(s, n * 2 + 1);
    expect(s.soalKilat).toBeDefined();
    const q = s.soalKilat!;
    expect(q.opsi.length).toBe(4);
    expect(q.kunci).toBeGreaterThanOrEqual(0);
    expect(() => s.jalankanGiliran(s.opsiGiliran()[0]?.id ?? "x")).toThrow();
    const sebelum = s.pemain.stats.subtes[q.subtes];
    expect(s.jawabKilat(q.kunci)).toBe(true);
    expect(s.pemain.stats.subtes[q.subtes]).toBeGreaterThan(sebelum);
    expect(s.soalKilat).toBeUndefined();
    const b = Sesi.pulihkan(JSON.parse(JSON.stringify(s.simpanan())));
    expect(b.pemain.stats).toEqual(s.pemain.stats);
    expect(b.harian.kilatBenar).toBe(s.harian.kilatBenar);
  });
});
