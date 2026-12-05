import { describe, expect, it } from "vitest";
import {
  buatAngkatanBot,
  buatKatalog,
  DEFAULT_CONFIG,
  deferredAcceptance,
  dr,
  hitungKursi,
  kuantil,
  persentil,
  type Pelamar,
} from "../index";

const pel = (id: string, skor: number, pilihan: string[]): Pelamar => ({
  id,
  pilihan,
  skor: () => skor,
  tie: 0,
});

describe("deferredAcceptance", () => {
  it("skor lebih tinggi menggeser skor lebih rendah", () => {
    const { penempatan } = deferredAcceptance(
      [pel("a", 50, ["X", "Y"]), pel("b", 90, ["X"]), pel("c", 70, ["X", "Y"])],
      (p) => (p === "X" ? 1 : 1),
      () => -Infinity,
    );
    expect(penempatan.get("b")).toBe("X");
    expect(penempatan.get("c")).toBe("Y");
    expect(penempatan.has("a")).toBe(false);
  });

  it("hasil stabil: tidak ada pasangan yang saling ingin bertukar", () => {
    const pelamar: Pelamar[] = [];
    for (let i = 0; i < 200; i++) {
      const skor = (i * 7919) % 1000;
      const pilihan = ["A", "B", "C", "D"].sort(() => ((i * 31) % 3) - 1);
      pelamar.push(pel(`p${i}`, skor, pilihan));
    }
    const cap = (p: string) => ({ A: 10, B: 20, C: 30, D: 40 })[p as "A"];
    const { penempatan, laporan } = deferredAcceptance(
      pelamar,
      cap,
      () => -Infinity,
    );
    for (const a of pelamar) {
      const tempat = penempatan.get(a.id);
      const batasPilihan = tempat
        ? a.pilihan.indexOf(tempat)
        : a.pilihan.length;
      for (const lebihSuka of a.pilihan.slice(0, batasPilihan)) {
        const l = laporan.get(lebihSuka)!;
        const terendah = l.diterima[l.diterima.length - 1];
        // prodi yang lebih disukai harus penuh dengan orang berskor >= dia
        expect(l.diterima.length).toBe(l.kursi);
        expect(terendah.skor).toBeGreaterThanOrEqual(a.skor(lebihSuka));
      }
    }
  });

  it("menghormati lantai minimum", () => {
    const { penempatan } = deferredAcceptance(
      [pel("a", 40, ["X"])],
      () => 5,
      () => 50,
    );
    expect(penempatan.has("a")).toBe(false);
  });
});

describe("utilitas", () => {
  it("diminishing returns turun tapi tidak pernah nol", () => {
    expect(dr(0, 300)).toBe(1);
    expect(dr(300, 300)).toBeCloseTo(0.5);
    expect(dr(3000, 300)).toBeGreaterThan(0);
  });
  it("kuantil & persentil konsisten", () => {
    const arr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(kuantil(arr, 0.9)).toBe(9);
    expect(persentil(arr, 9)).toBe(0.8);
  });
  it("porsi kursi & porsi jalur per kategori tepat, walau tiap prodi berkursi kecil", () => {
    const kat = buatKatalog();
    const k = hitungKursi(kat, DEFAULT_CONFIG, 1000);
    for (const tier of [1, 2, 3, 4] as const) {
      const rows = [...k].filter(
        ([id]) =>
          id.startsWith("ptn-") &&
          kat.kampusById.get(kat.prodiById.get(id)!.kampusId)!.kategori ===
            tier,
      );
      const total = rows.reduce((s, [, v]) => s + v.total, 0);
      expect(total).toBe(Math.round(DEFAULT_CONFIG.porsiPTN[tier] * 1000));
      const snbp = rows.reduce((s, [, v]) => s + v.SNBP, 0);
      expect(
        Math.abs(snbp - total * DEFAULT_CONFIG.porsiJalur.SNBP),
      ).toBeLessThanOrEqual(1);
      for (const [, v] of rows)
        expect(v.SNBP + v.SNBT + v.Mandiri).toBe(v.total);
    }
  });

  it("kursi proporsional terhadap jumlah pemain", () => {
    const kat = buatKatalog();
    const a = hitungKursi(kat, DEFAULT_CONFIG, 1000);
    const b = hitungKursi(kat, DEFAULT_CONFIG, 10000);
    const totalPTN = (m: typeof a) =>
      [...m]
        .filter(([id]) => id.startsWith("ptn-"))
        .reduce((s, [, k]) => s + k.total, 0);
    expect(totalPTN(b)).toBeGreaterThan(totalPTN(a) * 5);
  });
});

describe("angkatan penuh", () => {
  it("satu angkatan 300 bot berjalan sampai selesai dan deterministik", () => {
    const kat = buatKatalog();
    const run = () => {
      const ang = buatAngkatanBot(kat, DEFAULT_CONFIG, 300, 42);
      ang.jalankanSampaiSelesai();
      return ang.agen
        .map(
          (a) => `${a.pemain.id}:${a.akhir?.diterima ? a.akhir.prodiId : "-"}`,
        )
        .join("|");
    };
    const r1 = run();
    expect(r1).toBe(run());
    const ang = buatAngkatanBot(kat, DEFAULT_CONFIG, 300, 42);
    ang.jalankanSampaiSelesai();
    expect(ang.selesai).toBe(true);
    expect(ang.agen.every((a) => !a.aktif)).toBe(true);
    // tidak ada prodi yang melebihi kursinya
    for (const j of ["SNBP", "SNBT", "PTS"] as const) {
      for (const l of ang.laporan[j]?.values() ?? [])
        expect(l.diterima.length).toBeLessThanOrEqual(l.kursi);
    }
  });
});
