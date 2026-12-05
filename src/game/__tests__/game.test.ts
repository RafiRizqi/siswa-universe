import { describe, expect, it } from "vitest";
import {
  PELUANG_TIER,
  PITY,
  Rng,
  SUBTES,
  tarikGacha,
  type RencanaMinggu,
} from "../../engine";
import { profilBaru, selesaikanRun } from "../profil";
import { Sesi } from "../sesi";

// Menutup minggu lewat jalur "sekaligus"; UTBK Hari H diserahkan ke kemampuan karakter.
function tutup(s: Sesi, r: Parameters<Sesi["jalani"]>[0]) {
  if (s.butuhHariH) s.jawabHariH(null);
  return s.jalani(r);
}

describe("simpan & lanjutkan", () => {
  it("memutar ulang riwayat menghasilkan keadaan yang identik", () => {
    const a = Sesi.buat(
      {
        nama: "Tes",
        ekonomi: 3,
        minat: "saintek",
        latar: "ramai",
        daerah: "kotaJawa",
      },
      777,
    );
    for (let w = 0; w < 30 && !a.selesai; w++) {
      if (a.eventTertunda) a.jawabEvent(1);
      const k = SUBTES[w % 7];
      for (const j of a.butuhPilihan())
        a.setPilihan(
          j,
          a
            .infoPilih(j)
            .prodi.slice(0, 2)
            .map((p) => p.id),
        );
      tutup(a, [
        { id: "belajar", subtes: k },
        { id: "tugas" },
        { id: w % 3 ? "istirahat" : "hiburan" },
      ] as RencanaMinggu);
    }
    const b = Sesi.pulihkan(JSON.parse(JSON.stringify(a.simpanan())));
    expect(b.minggu).toBe(a.minggu);
    expect(b.pemain.stats).toEqual(a.pemain.stats);
    expect(b.angkatan.agen.map((x) => x.pemain.stats.stres)).toEqual(
      a.angkatan.agen.map((x) => x.pemain.stats.stres),
    );
  });
});

describe("gacha", () => {
  it("peluang mendekati tabel & jaminan tidak pernah lewat dari PITY", () => {
    const rng = new Rng(5);
    let pity = 0;
    let tanpaEpik = 0;
    let maksTanpaEpik = 0;
    const hit: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const N = 20000;
    for (let i = 0; i < N; i++) {
      const r = tarikGacha(rng, pity, () => String(i));
      pity = r.pity;
      hit[r.hasil.item.tier]++;
      tanpaEpik = r.hasil.item.tier >= 4 ? 0 : tanpaEpik + 1;
      maksTanpaEpik = Math.max(maksTanpaEpik, tanpaEpik);
    }
    expect(maksTanpaEpik).toBeLessThan(PITY);
    expect(hit[1] / N).toBeGreaterThan(PELUANG_TIER[1] / 100 - 0.03);
    expect(hit[5] / N).toBeGreaterThan(0.005);
  });

  it("hadiah run hanya diberikan sekali", () => {
    const s = Sesi.buat(
      {
        nama: "Tes",
        ekonomi: 2,
        minat: "soshum",
        latar: "ramai",
        daerah: "kotaJawa",
      },
      99,
    );
    while (!s.selesai) {
      if (s.eventTertunda) s.jawabEvent(0);
      for (const j of s.butuhPilihan())
        s.setPilihan(
          j,
          s
            .infoPilih(j)
            .prodi.slice(-3)
            .map((p) => p.id),
        );
      tutup(s, [
        { id: "belajar", subtes: "PU" },
        { id: "tugas" },
        { id: "istirahat" },
      ]);
    }
    const p0 = profilBaru();
    const r1 = selesaikanRun(p0, s);
    const r2 = selesaikanRun(r1.profil, s);
    expect(r1.hadiah).not.toBeNull();
    expect(r2.hadiah).toBeNull();
    expect(r2.profil.tiket).toBe(r1.profil.tiket);
    expect(r1.profil.achievement.lulus).toBeTruthy();
  });
});

describe("bank soal & tryout", () => {
  it("setiap soal valid dan id unik", async () => {
    const { BANK_SOAL } = await import("../../engine");
    const ids = new Set<string>();
    for (const s of BANK_SOAL) {
      expect(ids.has(s.id)).toBe(false);
      ids.add(s.id);
      expect(s.opsi.length).toBe(4);
      expect(s.kunci).toBeGreaterThanOrEqual(0);
      expect(s.kunci).toBeLessThan(s.opsi.length);
      expect(new Set(s.opsi).size).toBe(4);
      expect(s.bahas.length).toBeGreaterThan(10);
    }
    for (const k of SUBTES)
      expect(
        BANK_SOAL.filter((s) => s.subtes === k).length,
      ).toBeGreaterThanOrEqual(8);
  });

  it("opsi diacak tapi kunci tetap menunjuk jawaban yang sama", async () => {
    const { BANK_SOAL, pilihSoalTryout } = await import("../../engine");
    const s = Sesi.buat(
      {
        nama: "Tes",
        ekonomi: 3,
        minat: "saintek",
        latar: "ramai",
        daerah: "kotaJawa",
      },
      4242,
    );
    const posisi = new Set<number>();
    for (const w of [3, 6, 11, 15]) {
      for (const q of pilihSoalTryout(s.pemain, w)) {
        expect(new Set(q.opsi).size).toBe(q.opsi.length);
        expect(q.kunci).toBeGreaterThanOrEqual(0);
        expect(q.kunci).toBeLessThan(q.opsi.length);
        const asli = BANK_SOAL.find((b) => b.id === q.id);
        if (asli) expect(q.opsi[q.kunci]).toBe(asli.opsi[asli.kunci]);
        posisi.add(q.kunci);
      }
    }
    expect(posisi.size).toBeGreaterThan(2);
  });

  it("jawaban tryout ikut tersimpan dan dipulihkan identik", () => {
    const a = Sesi.buat(
      {
        nama: "Tes",
        ekonomi: 3,
        minat: "soshum",
        latar: "ramai",
        daerah: "kotaJawa",
      },
      31337,
    );
    let dijawab = 0;
    while (a.minggu <= 12) {
      if (a.eventTertunda) a.jawabEvent(0);
      if (a.tryoutTertunda) {
        a.jawabTryout(a.tryoutTertunda.soal.map((q) => q.kunci));
        dijawab++;
      }
      tutup(a, [
        { id: "belajar", subtes: "PBM" },
        { id: "tugas" },
        { id: "istirahat" },
      ]);
    }
    expect(dijawab).toBeGreaterThanOrEqual(2);
    expect(a.pemain.tryout.every((t) => t.benar === t.total)).toBe(true);
    const b = Sesi.pulihkan(JSON.parse(JSON.stringify(a.simpanan())));
    expect(b.pemain.stats).toEqual(a.pemain.stats);
    expect(b.pemain.tryout).toEqual(a.pemain.tryout);
  });
});

describe("rapor & peta persaingan", () => {
  it("rincian pilihan konsisten: diterima ⇔ ada pilihan lolos, pilihan sebelum yang lolos memang tidak cukup", () => {
    for (const seed of [11, 12, 13]) {
      const s = Sesi.buat(
        {
          nama: "Tes",
          ekonomi: 3,
          minat: "saintek",
          latar: "ramai",
          daerah: "kotaJawa",
        },
        seed,
      );
      while (!s.selesai) {
        if (s.eventTertunda) s.jawabEvent(0);
        if (s.tryoutTertunda)
          s.jawabTryout(s.tryoutTertunda.soal.map((q) => q.kunci));
        for (const j of s.butuhPilihan()) {
          const info = s.infoPilih(j);
          const ok = info.prodi.filter(
            (p) =>
              info.kursi(p.id) > 0 &&
              info.mampuBayar(p.id) &&
              p.rumpun === "saintek" &&
              !p.butuhPortofolio,
          );
          // 3 pilihan berisiko + 1 pilihan teraman menurut peta persaingan
          const urut = [...ok].sort(
            (a, b) =>
              info.skor(a.id) / s.batasSementara(j, a.id) -
              info.skor(b.id) / s.batasSementara(j, b.id),
          );
          s.setPilihan(
            j,
            [...urut.slice(0, info.maks - 1), urut[urut.length - 1]].map(
              (p) => p.id,
            ),
          );
        }
        const lap = tutup(s, [
          { id: "belajar", subtes: "PK" },
          { id: "belajar", subtes: "PM" },
          { id: "istirahat" },
        ]);
        for (const h of lap.hasilBaru) {
          expect(h.diterima).toBe(!!h.rincian?.some((r) => r.lolos));
          if (h.diterima) {
            const k = h.pilihanKe!;
            expect(h.rincian![k - 1].prodiId).toBe(h.prodiId);
            for (const r of h.rincian!.slice(0, k - 1))
              expect(r.skor).toBeLessThanOrEqual(r.nilaiBatas);
          }
        }
      }
    }
  });

  it("pilihan teraman di peta persaingan (skor jauh di atas batas sementara) benar-benar lolos", () => {
    const s = Sesi.buat(
      {
        nama: "Tes",
        ekonomi: 3,
        minat: "soshum",
        latar: "ramai",
        daerah: "kotaJawa",
      },
      777,
    );
    let dicek = 0;
    while (!s.selesai) {
      if (s.eventTertunda) s.jawabEvent(0);
      if (s.tryoutTertunda)
        s.jawabTryout(s.tryoutTertunda.soal.map((q) => q.kunci));
      for (const j of s.butuhPilihan()) {
        const info = s.infoPilih(j);
        const aman = info.prodi.filter(
          (p) =>
            info.kursi(p.id) > 0 &&
            info.mampuBayar(p.id) &&
            info.skor(p.id) >= s.batasSementara(j, p.id) * 1.03,
        );
        s.setPilihan(
          j,
          aman.slice(0, 1).map((p) => p.id),
        );
        if (aman.length) dicek++;
      }
      const lap = tutup(s, [
        { id: "belajar", subtes: "PBM" },
        { id: "belajar", subtes: "PPU" },
        { id: "istirahat" },
      ]);
      for (const h of lap.hasilBaru)
        if (h.rincian?.length) expect(h.diterima).toBe(true);
    }
    expect(dicek).toBeGreaterThan(0);
  });
});

describe("koleksi kampus", () => {
  it("jejak mencatat pilihan yang diproses saja dan status sesuai hasil", async () => {
    const { catatJejak, statusProdi, profilBaru, selesaikanRun } =
      await import("../profil");
    const s = Sesi.buat(
      {
        nama: "Tes",
        ekonomi: 4,
        minat: "saintek",
        latar: "ramai",
        daerah: "kotaJawa",
      },
      4242,
    );
    while (!s.selesai) {
      if (s.eventTertunda) s.jawabEvent(0);
      if (s.tryoutTertunda)
        s.jawabTryout(s.tryoutTertunda.soal.map((q) => q.kunci));
      for (const j of s.butuhPilihan()) {
        const info = s.infoPilih(j);
        const ok = info.prodi.filter(
          (p) =>
            info.kursi(p.id) > 0 &&
            info.mampuBayar(p.id) &&
            p.rumpun === "saintek",
        );
        const urut = [...ok].sort(
          (a, b) =>
            info.skor(a.id) / s.batasSementara(j, a.id) -
            info.skor(b.id) / s.batasSementara(j, b.id),
        );
        s.setPilihan(
          j,
          [urut[0], urut[urut.length - 1], urut[urut.length - 2]].map(
            (p) => p.id,
          ),
        );
      }
      tutup(s, [
        { id: "belajar", subtes: "PK" },
        { id: "bimbel", subtes: "PM" },
        { id: "istirahat" },
      ]);
    }
    const jejak = catatJejak({}, s);
    let diproses = 0;
    for (const h of s.manusia.hasil)
      diproses += h.pilihanKe ? h.pilihanKe : (h.rincian?.length ?? 0);
    expect(Object.values(jejak).reduce((a, j) => a + j.coba, 0)).toBe(diproses);
    const { profil } = selesaikanRun(profilBaru(), s);
    const akhir = s.manusia.akhir;
    if (akhir?.diterima)
      expect(statusProdi(profil, akhir.prodiId!)).toBe("almamater");
    for (const [id, j] of Object.entries(profil.jejak)) {
      const st = statusProdi(profil, id);
      expect(j.lolos > 0 ? ["lolos", "almamater"] : ["gagal"]).toContain(st);
    }
    // idempoten: run yang sama tidak dicatat dua kali
    expect(selesaikanRun(profil, s).profil.jejak).toEqual(profil.jejak);
  });
});

describe("fitur baru lewat Sesi", () => {
  const opsi = {
    nama: "Tes",
    ekonomi: 3 as const,
    minat: "saintek" as const,
    latar: "ramai" as const,
    daerah: "kotaJawa" as const,
  };
  const mainkan = (s: Sesi, n = 60) => {
    for (let i = 0; i < n && !s.selesai; i++) {
      if (s.eventTertunda) s.jawabEvent(i % 2);
      if (s.tryoutTertunda)
        s.jawabTryout(
          s.tryoutTertunda.soal.map((q, k) =>
            k % 2 ? q.kunci : (q.kunci + 1) % q.opsi.length,
          ),
        );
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
      tutup(s, [
        { id: "belajar", subtes: "PK" },
        { id: "kelompok", subtes: "PK" },
        { id: "istirahat" },
      ]);
    }
  };

  it("permainan dengan event berisiko, tantangan, dan modifier dipulihkan identik", () => {
    const a = Sesi.buat({ ...opsi, tantangan: "angkatanNeraka" }, 777);
    mainkan(a, 30);
    const b = Sesi.pulihkan(JSON.parse(JSON.stringify(a.simpanan())));
    expect(b.minggu).toBe(a.minggu);
    expect(b.pemain.stats).toEqual(a.pemain.stats);
    expect(b.pemain.kondisi).toBe(a.pemain.kondisi);
    expect(b.pemain.jenuh).toEqual(a.pemain.jenuh);
  });

  it("mode Tanpa Bimbel mengubah bimbel jadi belajar mandiri", () => {
    const s = Sesi.buat({ ...opsi, ekonomi: 5, tantangan: "tanpaBimbel" }, 11);
    const lap = tutup(s, [
      { id: "bimbel", subtes: "PU" },
      { id: "istirahat" },
      { id: "istirahat" },
    ]);
    expect(lap.aksi[0].id).toBe("belajar");
  });

  it("mode Satu Tembakan membatasi satu pilihan per jalur", () => {
    const s = Sesi.buat({ ...opsi, tantangan: "satuTembakan" }, 12);
    expect(s.cfg.maksPilihan.SNBT).toBe(1);
  });

  it("gap year: alumni tidak bisa SNBP dan membawa kemampuan", () => {
    const subtes = {
      PU: 400,
      PPU: 400,
      PBM: 400,
      PK: 400,
      LBI: 400,
      LBE: 400,
      PM: 400,
    };
    const s = Sesi.buat(
      { ...opsi, gapYear: { subtes, prestasi: 5, portofolio: 0 } },
      13,
    );
    expect(s.pemain.flags.alumni).toBe(true);
    expect(s.pemain.stats.subtes.PU).toBe(360);
    mainkan(s, 24);
    expect(s.pemain.eligibleSNBP).toBe(false);
  });

  it("kode tantangan menghasilkan angkatan yang sama persis", () => {
    const a = Sesi.buat(opsi, 4242);
    const b = Sesi.buat({ ...opsi, nama: "Teman" }, 4242);
    expect(a.kode).toBe(b.kode);
    expect(a.angkatan.agen.slice(1, 6).map((x) => x.pemain.nama)).toEqual(
      b.angkatan.agen.slice(1, 6).map((x) => x.pemain.nama),
    );
  });

  it("kosmetik: duplikat jadi pecahan, 3 pecahan = 1 tiket", async () => {
    const { tarikKos } = await import("../profil");
    const { KOSMETIK } = await import("../meta");
    const p = {
      ...profilBaru(),
      tiket: 200,
      kosmetik: KOSMETIK.filter((k) => !k.hadiah).map((k) => k.id),
    };
    const r = tarikKos(p, 3);
    expect(r.hasil.every((h) => h.duplikat)).toBe(true);
    expect(r.profil.tiket).toBe(200 - 3 + 1);
    expect(r.profil.pecahan).toBe(0);
  });

  it("milestone hanya bisa diklaim sekali", async () => {
    const { klaimMilestone } = await import("../profil");
    const { buatKatalog } = await import("../../engine");
    const kat = buatKatalog();
    const pid = kat.prodi[0].id;
    let p: ReturnType<typeof profilBaru> = {
      ...profilBaru(),
      jejak: { [pid]: { coba: 1, lolos: 1, selisihTerbaik: null } },
    };
    p = klaimMilestone(p, kat, "m1");
    const t = p.tiket;
    p = klaimMilestone(p, kat, "m1");
    expect(p.tiket).toBe(t);
  });
});

describe("sistem tempat lewat Sesi", () => {
  it("minggu berisi aksi tempat tersimpan dan dipulihkan identik", async () => {
    const { opsiDiTempat, aksiDariOpsi, subtesOpsi, tempatTersedia } =
      await import("../../engine");
    const opsi = {
      nama: "Tes",
      ekonomi: 3 as const,
      minat: "soshum" as const,
      latar: "ramai" as const,
      daerah: "kotaJawa" as const,
    };
    const a = Sesi.buat(opsi, 2025);
    for (let i = 0; i < 20 && !a.selesai; i++) {
      if (a.eventTertunda) a.jawabEvent(0);
      if (a.tryoutTertunda)
        a.jawabTryout(a.tryoutTertunda.soal.map((q) => q.kunci));
      const r = ([0, 1, 2] as const).map((slot) => {
        const t = tempatTersedia(a.pemain, a.cfg, a.minggu, slot)[i % 2];
        const o =
          opsiDiTempat(a.pemain, a.seed, a.minggu, slot, t)[1] ??
          opsiDiTempat(a.pemain, a.seed, a.minggu, slot, t)[0];
        return aksiDariOpsi(o, subtesOpsi(o, a.pemain, a.seed, a.minggu, slot));
      });
      tutup(a, r as RencanaMinggu);
    }
    const b = Sesi.pulihkan(JSON.parse(JSON.stringify(a.simpanan())));
    expect(b.pemain.stats).toEqual(a.pemain.stats);
    expect(b.minggu).toBe(a.minggu);
  });
});

describe("keamanan mode kelas & determinisme angkatanLalu", () => {
  it("selCsv menetralkan formula injection dan tanda kutip", async () => {
    const { selCsv } = await import("../kelas");
    expect(selCsv('=HYPERLINK("http://x","klik")')).toBe(
      `"'=HYPERLINK(""http://x"",""klik"")"`,
    );
    expect(selCsv("+1+1")).toBe(`"'+1+1"`);
    expect(selCsv("-cmd")).toBe(`"'-cmd"`);
    expect(selCsv("@SUM(A1)")).toBe(`"'@SUM(A1)"`);
    expect(selCsv("\tTAB")).toBe(`"'\tTAB"`);
    expect(selCsv('Budi "Juara"')).toBe(`"Budi ""Juara"""`);
  });

  it("bacaKodeHasil menolak nilai tidak valid atau non-finite", async () => {
    const { bacaKodeHasil, buatKodeHasil } = await import("../kelas");
    const valid = {
      v: 1 as const,
      k: "KLS-123-XII-IPA",
      n: "Siti",
      m: "cerita" as const,
      u: 645,
      s: { PU: 650, PPU: 620, PBM: 630, PK: 640, LBI: 660, LBE: 655, PM: 660 },
      h: "SNBT · UGM · Psikologi",
      d: 1 as const,
      t: 1 as const,
      e: 1 as const,
      r: 89,
      q: [4, 5] as [number, number],
      x: 11,
    };
    expect(bacaKodeHasil(buatKodeHasil(valid))).toEqual(valid);

    const buatDenganPayload = (payload: Record<string, unknown>) => {
      const bytes = new TextEncoder().encode(JSON.stringify(payload));
      let bin = "";
      bytes.forEach((b) => (bin += String.fromCharCode(b)));
      const isi = btoa(bin)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
      let h = 2166136261;
      for (let i = 0; i < isi.length; i++)
        h = Math.imul(h ^ isi.charCodeAt(i), 16777619);
      const chk = (h >>> 0).toString(36).toUpperCase().padStart(7, "0").slice(-6);
      return `SVH1.${isi}.${chk}`;
    };

    expect(bacaKodeHasil(buatDenganPayload({ ...valid, u: -10 }))).toBeNull();
    expect(bacaKodeHasil(buatDenganPayload({ ...valid, u: null }))).toBeNull();
    expect(bacaKodeHasil(buatDenganPayload({ ...valid, m: "lain" }))).toBeNull();
    expect(bacaKodeHasil(buatDenganPayload({ ...valid, d: 2 }))).toBeNull();
    expect(
      bacaKodeHasil(
        buatDenganPayload({ ...valid, s: { ...valid.s, PU: -5 } }),
      ),
    ).toBeNull();
  });

  it("Sesi.buat dengan hitungAngkatanLalu identik dengan simulasi penuh", async () => {
    const { hitungAngkatanLalu } = await import("../angkatanLalu");
    const opsi = {
      nama: "Deterministik",
      ekonomi: 3 as const,
      minat: "saintek" as const,
      latar: "ramai" as const,
      daerah: "kotaJawa" as const,
    };
    const tanpaPra = Sesi.buat(opsi, 515151);
    const pra = hitungAngkatanLalu(515151);
    const denganPra = Sesi.buat(opsi, 515151, undefined, pra);
    expect(denganPra.pemain.stats).toEqual(tanpaPra.pemain.stats);
    expect(denganPra.pemain.nama).toBe(tanpaPra.pemain.nama);
    expect(denganPra.angkatan.agen.map((a) => a.pemain.nama)).toEqual(
      tanpaPra.angkatan.agen.map((a) => a.pemain.nama),
    );
    expect(denganPra.angkatan.agen.map((a) => a.pemain.stats)).toEqual(
      tanpaPra.angkatan.agen.map((a) => a.pemain.stats),
    );
  });
});
