import { describe, expect, it } from "vitest";
import {
  bacaKode,
  buatKode,
  buatPemain,
  DEFAULT_CONFIG,
  deteksiSinergi,
  faktorJenuh,
  GENERATOR,
  hitungRapor,
  jalankanMinggu,
  KONDISI,
  rataSubtes,
  Rng,
  SUBTES,
  tentukanEnding,
  terapkanModifier,
  type RencanaMinggu,
} from "../index";

const pemain = (seed = 1) =>
  buatPemain(new Rng(seed), DEFAULT_CONFIG, {
    nama: "T",
    ekonomi: 3,
    minat: "saintek",
    latar: "ramai",
    daerah: "kotaJawa",
  });

describe("anti-monoton", () => {
  it("mengulang materi yang sama membuat kejenuhan naik dan efek turun", () => {
    const p = pemain();
    const sebelum = faktorJenuh(p, { id: "belajar", subtes: "PU" });
    const rng = new Rng(9);
    for (let w = 1; w <= 4; w++) {
      p.minggu = w;
      p.kondisi = "normal";
      jalankanMinggu(
        p,
        [
          { id: "belajar", subtes: "PU" },
          { id: "belajar", subtes: "PU" },
          { id: "belajar", subtes: "PU" },
        ],
        rng,
        DEFAULT_CONFIG,
      );
    }
    expect(faktorJenuh(p, { id: "belajar", subtes: "PU" })).toBeLessThan(
      sebelum * 0.75,
    );
    // materi lain tetap segar
    expect(faktorJenuh(p, { id: "belajar", subtes: "LBE" })).toBeGreaterThan(
      faktorJenuh(p, { id: "belajar", subtes: "PU" }),
    );
  });

  it("strategi bervariasi + istirahat mengalahkan belajar materi sama terus", () => {
    const jalan = (f: (w: number) => RencanaMinggu) => {
      let tot = 0;
      for (let seed = 1; seed <= 8; seed++) {
        const p = pemain(seed);
        const rng = new Rng(seed);
        for (let w = 1; w <= 41; w++) {
          p.minggu = w;
          jalankanMinggu(p, f(w), rng, DEFAULT_CONFIG);
        }
        tot += rataSubtes(p.stats);
      }
      return tot / 8;
    };
    const monoton = jalan(() => [
      { id: "belajar", subtes: "PU" },
      { id: "belajar", subtes: "PU" },
      { id: "belajar", subtes: "PU" },
    ]);
    const variatif = jalan((w) => [
      { id: "belajar", subtes: SUBTES[w % 7] },
      { id: "kelompok", subtes: SUBTES[w % 7] },
      { id: "istirahat" },
    ]);
    expect(variatif).toBeGreaterThan(monoton * 1.2);
  });

  it("sinergi terdeteksi dari kombinasi aksi", () => {
    expect(
      deteksiSinergi([
        { id: "belajar", subtes: "PK" },
        { id: "kelompok", subtes: "PK" },
        { id: "istirahat" },
      ]).map((s) => s.id),
    ).toEqual(expect.arrayContaining(["diskusi", "seimbang"]));
    expect(
      deteksiSinergi([
        { id: "belajar", subtes: "PK" },
        { id: "belajar", subtes: "PK" },
        { id: "belajar", subtes: "PK" },
      ]),
    ).toHaveLength(0);
  });

  it("kondisi minggu depan sudah diundi di akhir minggu", () => {
    const p = pemain();
    jalankanMinggu(
      p,
      [{ id: "istirahat" }, { id: "istirahat" }, { id: "istirahat" }],
      new Rng(3),
      DEFAULT_CONFIG,
    );
    expect(Object.keys(KONDISI)).toContain(p.kondisi);
  });

  it("rapor = 40% nilai harian + 30% PTS + 30% PAS", () => {
    const p = pemain();
    p.stats.mapel = 100;
    p.ujianSekolah = { PTS: 80, PAS: 60 };
    expect(hitungRapor(p)).toBeCloseTo(100 * 0.4 + 80 * 0.3 + 60 * 0.3);
  });

  it("burnout berikutnya makin lama", () => {
    const p = pemain();
    const rng = new Rng(5);
    p.stats.stres = 99;
    jalankanMinggu(
      p,
      [
        { id: "belajar", subtes: "PU" },
        { id: "belajar", subtes: "PM" },
        { id: "belajar", subtes: "PK" },
      ],
      rng,
      DEFAULT_CONFIG,
    );
    expect(p.burnoutSisa).toBe(2);
    p.burnoutSisa = 0;
    p.stats.stres = 99;
    jalankanMinggu(
      p,
      [
        { id: "belajar", subtes: "PU" },
        { id: "belajar", subtes: "PM" },
        { id: "belajar", subtes: "PK" },
      ],
      rng,
      DEFAULT_CONFIG,
    );
    expect(p.burnoutSisa).toBe(3);
  });
});

describe("variasi & kode", () => {
  it("kode tantangan bisa dibaca kembali utuh", () => {
    const isi = {
      seed: 1234567890,
      ekonomi: 2 as const,
      minat: "soshum" as const,
      latar: "merantau" as const,
      daerah: "tigaT" as const,
    };
    expect(bacaKode(buatKode(isi))).toEqual(isi);
    expect(bacaKode("SV-ZZZ")).toBeNull();
  });

  it("modifier mengubah config tanpa menyentuh default", () => {
    const c = terapkanModifier(DEFAULT_CONFIG, ["snbpKecil", "inflasi"]);
    expect(c.porsiJalur.SNBP).toBe(0.2);
    expect(c.biayaBimbel).toBeGreaterThan(DEFAULT_CONFIG.biayaBimbel);
    expect(DEFAULT_CONFIG.porsiJalur.SNBP).toBe(0.25);
  });

  it("ending ditentukan hasil + relasi", () => {
    const p = pemain();
    expect(tentukanEnding(p, null).id).toBe("rencanaB");
    p.relasi.nadia = 20;
    p.stats.relKeluarga = 20;
    expect(tentukanEnding(p, { jalur: "SNBT", tier: 1, jenis: "PTN" }).id).toBe(
      "sendiriPuncak",
    );
    p.relasi.nadia = 80;
    p.flags.ruteNadia = true;
    expect(tentukanEnding(p, { jalur: "SNBT", tier: 2, jenis: "PTN" }).id).toBe(
      "puncakBersama",
    );
  });
});

describe("generator soal", () => {
  it("ribuan soal generator selalu valid: 4 opsi unik, tanpa angka rusak", () => {
    for (const gens of Object.values(GENERATOR))
      gens!.forEach((g, gi) => {
        for (let seed = 1; seed <= 300; seed++)
          for (const t of [1, 2, 3]) {
            const m = g(new Rng(seed * 17 + gi), t);
            const ops = [m.benar, ...m.pengecoh];
            expect(new Set(ops).size).toBe(4);
            expect(ops.join("|") + m.teks).not.toMatch(
              /NaN|undefined|Infinity/,
            );
          }
      });
  });
});

describe("sistem tempat", () => {
  it("opsi tempat deterministik, maksimal 4, selalu memuat aksi inti", async () => {
    const { opsiDiTempat, TEMPAT } = await import("../index");
    const p = pemain();
    for (const t of Object.keys(TEMPAT) as (keyof typeof TEMPAT)[]) {
      const a = opsiDiTempat(p, 42, 5, 1, t).map((o) => o.id);
      const b = opsiDiTempat(p, 42, 5, 1, t).map((o) => o.id);
      expect(a).toEqual(b);
      expect(a.length).toBeLessThanOrEqual(4);
      expect(a.length).toBeGreaterThanOrEqual(2);
      expect(new Set(a).size).toBe(a.length);
      expect(opsiDiTempat(p, 42, 5, 1, t).some((o) => o.inti)).toBe(true);
    }
  });

  it("opsi berganti antarminggu (kejutan), aksi inti tetap", async () => {
    const { opsiDiTempat } = await import("../index");
    const p = pemain();
    const variasi = new Set<string>();
    for (let w = 1; w <= 12; w++)
      variasi.add(
        opsiDiTempat(p, 7, w, 0, "kelas")
          .map((o) => o.id)
          .join(","),
      );
    expect(variasi.size).toBeGreaterThan(2);
  });

  it("ongkos & biaya opsi dibayar, efek khusus berlaku", async () => {
    const { jalankanAksi, OPSI_BY_ID, aksiDariOpsi } = await import("../index");
    const p = pemain();
    p.stats.uang = 100_000;
    const stresAwal = p.stats.stres;
    jalankanAksi(
      p,
      aksiDariOpsi(OPSI_BY_ID.get("kafe.belajar")!, "PK"),
      DEFAULT_CONFIG,
    );
    expect(p.stats.uang).toBe(100_000 - 10_000 - 25_000);
    expect(p.stats.stres).toBeLessThan(stresAwal + 3);
  });

  it("uang tidak cukup: tidak ke tempat berbayar, istirahat di rumah", async () => {
    const { jalankanAksi, OPSI_BY_ID, aksiDariOpsi } = await import("../index");
    const p = pemain();
    p.stats.uang = 0;
    const r = jalankanAksi(
      p,
      aksiDariOpsi(OPSI_BY_ID.get("toko.beli")!, "PK"),
      DEFAULT_CONFIG,
    );
    expect(r.id).toBe("istirahat");
    expect(p.stats.uang).toBe(0);
  });

  it("jam sekolah hanya tempat sekolah; hari-H UTBK hanya lokasi UTBK", async () => {
    const { tempatTersedia, TEMPAT } = await import("../index");
    const p = pemain();
    expect(
      tempatTersedia(p, DEFAULT_CONFIG, 5, 0).every(
        (t) => TEMPAT[t].sekolah || TEMPAT[t].kejadian,
      ),
    ).toBe(true);
    expect(
      tempatTersedia(p, DEFAULT_CONFIG, DEFAULT_CONFIG.mingguUTBK, 0),
    ).toEqual(["lokasiUtbk"]);
    p.flags.alumni = true;
    expect(tempatTersedia(p, DEFAULT_CONFIG, 5, 0)).not.toContain("kelas");
  });
});
