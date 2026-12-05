// Tes untuk: UTBK Hari H, teman asli, kapsul waktu, balas grup chat, krisis keluarga, Mode Kelas.
import { describe, expect, it } from "vitest";
import {
  ADEGAN_REAKTIF,
  alasanOpsi,
  buatPemain,
  DEFAULT_CONFIG,
  jenisKrisis,
  Rng,
  SUBTES,
  TEMPAT,
  terapkanHariH,
  bonusKosong,
} from "../../engine";
import { chatMinggu, keluargaMinggu, opsiBalas } from "../chat";
import {
  ambilKodeHasil,
  bacaKodeHasil,
  bacaKodeKelas,
  buatKodeHasil,
  buatKodeKelas,
  hasilDariSesi,
  slugKelas,
} from "../kelas";
import { reuni } from "../reuni";
import { bersihkanTeman, Sesi } from "../sesi";

const OPSI = {
  nama: "Tes Gebrakan",
  ekonomi: 3 as const,
  minat: "saintek" as const,
  latar: "ramai" as const,
  daerah: "kotaJawa" as const,
};

// Mainkan sampai kondisi `berhenti` terpenuhi. Hari H dijawab dengan `jawabH` saat diminta.
function mainSampai(
  s: Sesi,
  berhenti: (s: Sesi) => boolean,
  jawabH: (s: Sesi) => (number | null)[] | null = () => null,
  maks = 20000,
) {
  for (let i = 0; i < maks && !s.selesai && !berhenti(s); i++) {
    if (s.eventTertunda) {
      s.jawabEvent(0);
      continue;
    }
    if (s.tryoutTertunda) {
      s.jawabTryout(s.tryoutTertunda.soal.map((q) => q.kunci));
      continue;
    }
    if (s.soalKilat) {
      s.jawabKilat(null);
      continue;
    }
    const h = s.harian;
    if (s.butuhHariH && (s.mingguPaksa || h.selesaiMinggu)) {
      s.jawabHariH(jawabH(s));
      continue;
    }
    if (s.mingguPaksa) {
      s.jalani([{ id: "istirahat" }, { id: "istirahat" }, { id: "istirahat" }]);
      continue;
    }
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
      if (s.masaTunggu)
        s.jalani([{ id: "istirahat" }, { id: "bantuOrtu" }, { id: "santai" }]);
      else s.akhiriMinggu();
      continue;
    }
    if (h.pilihTempat) {
      const d = s
        .tempatPilihan()
        .filter(
          (t) => t === h.tempat || TEMPAT[t].ongkos <= s.pemain.stats.uang,
        );
      s.pilihTempat(d[i % d.length]);
      continue;
    }
    const ops = s
      .opsiGiliran()
      .filter((x) => !alasanOpsi(s.pemain, s.cfg, s.minggu, x));
    const o = ops[i % ops.length];
    s.jalankanGiliran(o.id, o.subtes === "pilih" ? "PK" : undefined);
  }
}

describe("UTBK Hari H", () => {
  it("rumus 30%: semua benar +15%, setengah ±0, semua salah −15%", () => {
    const skor = Object.fromEntries(SUBTES.map((k) => [k, 400])) as Record<
      (typeof SUBTES)[number],
      number
    >;
    expect(terapkanHariH(skor, undefined)).toEqual(skor);
    const r = terapkanHariH(skor, { PU: 1, PPU: 0.5, PBM: 0 });
    expect(r.PU).toBe(460);
    expect(r.PPU).toBe(400);
    expect(r.PBM).toBe(340);
    expect(r.PK).toBe(400); // subtes tanpa data tidak berubah
  });

  it("minggu UTBK tidak bisa ditutup sebelum Hari H; jawaban sempurna menaikkan skor tepat 15%", () => {
    const a = Sesi.buat({ ...OPSI, mode: "sebulan" }, 4242);
    const b = Sesi.buat({ ...OPSI, mode: "sebulan" }, 4242);
    const sampaiH = (s: Sesi) => s.butuhHariH && s.harian.selesaiMinggu;
    mainSampai(a, sampaiH);
    mainSampai(b, sampaiH);
    expect(a.butuhHariH).toBe(true);
    expect(() => a.akhiriMinggu()).toThrow(/Hari H/);
    const soal = a.soalHariH();
    expect(soal).toHaveLength(14);
    for (const k of SUBTES)
      expect(soal.filter((q) => q.subtes === k)).toHaveLength(2);
    expect(new Set(soal.map((q) => q.id)).size).toBe(14);
    expect(b.soalHariH().map((q) => q.teks)).toEqual(soal.map((q) => q.teks));

    a.jawabHariH(soal.map((q) => q.kunci));
    b.jawabHariH(null);
    expect(a.hasilHariH).toMatchObject({ serah: false, benar: 14, total: 14 });
    expect(b.hasilHariH).toEqual({ serah: true });
    expect(() => a.jawabHariH(null)).toThrow();
    a.akhiriMinggu();
    b.akhiriMinggu();
    for (const k of SUBTES)
      expect(a.pemain.skorUTBK![k]).toBe(
        Math.round(b.pemain.skorUTBK![k] * 1.15),
      );
  });

  it("Hari H tersimpan di log dan dipulihkan sama persis", () => {
    const s = Sesi.buat({ ...OPSI, mode: "sebulan" }, 5151);
    mainSampai(
      s,
      (x) => x.minggu > x.cfg.mingguUTBK,
      (x) => x.soalHariH().map((q, i) => (i % 2 ? q.kunci : null)),
    );
    const p = Sesi.pulihkan(s.simpanan());
    expect(p.pemain.skorUTBK).toEqual(s.pemain.skorUTBK);
    expect(p.hasilHariH).toEqual(s.hasilHariH);
    expect(p.pemain.hariH).toEqual(s.pemain.hariH);
  });
});

describe("teman asli & kapsul waktu", () => {
  it("nama dibersihkan: tanpa duplikat, maksimal 5, maksimal 20 huruf", () => {
    expect(
      bersihkanTeman([
        "  Raka  ",
        "raka",
        "S",
        "Salsa<b>",
        "Nama yang sangat sangat panjang sekali",
        "Dimas",
        "Fajar",
        "Putri",
        "Galih",
      ]),
    ).toEqual(["Raka", "Salsab", "Nama yang sangat san", "Dimas", "Fajar"]);
  });

  it("teman asli menjadi teman sekelas tanpa mengubah jalannya simulasi", () => {
    const a = Sesi.buat(OPSI, 777);
    const b = Sesi.buat(
      { ...OPSI, teman: ["Raka", "Salsa"], kapsul: "Aku pasti bisa" },
      777,
    );
    expect(b.temanAsli.map((x) => x.pemain.nama)).toEqual(["Raka", "Salsa"]);
    expect(a.temanAsli).toEqual([]);
    // kemampuan & id teman sekelas sama: hanya nama yang berganti
    expect(b.angkatan.agen.map((x) => x.pemain.id)).toEqual(
      a.angkatan.agen.map((x) => x.pemain.id),
    );
    expect(b.angkatan.agen[1].pemain.stats).toEqual(
      a.angkatan.agen[1].pemain.stats,
    );
    // teman muncul di grup kelas dalam beberapa minggu
    let muncul = false;
    for (let w = 1; w <= 12; w++)
      if (chatMinggu(b, w).some((m) => m.dari === "Raka" || m.dari === "Salsa"))
        muncul = true;
    expect(muncul).toBe(true);
    // kapsul ikut tersimpan
    expect(Sesi.pulihkan(b.simpanan()).opsi.kapsul).toBe("Aku pasti bisa");
  });

  it("reuni menampilkan teman asli lebih dulu", () => {
    const s = Sesi.buat(
      { ...OPSI, mode: "sebulan", teman: ["Raka", "Salsa"] },
      3131,
    );
    mainSampai(s, () => false);
    expect(s.selesai).toBe(true);
    const r = reuni(s);
    const teman = r.filter((x) => x.peran === "Temanmu").map((x) => x.nama);
    expect(teman).toEqual(["Raka", "Salsa"]);
    expect(
      r.filter((x) => x.peran === "Teman sekelas").length,
    ).toBeLessThanOrEqual(1);
  });
});

describe("balas grup chat", () => {
  it("sekali per grup per minggu, efek kecil, tampil di chat, dan ikut dipulihkan", () => {
    const s = Sesi.buat(OPSI, 2020);
    mainSampai(s, (x) => x.minggu >= 3);
    const w = s.mingguBalas;
    expect(w).toBe(s.minggu - 1);
    const sebelum = s.pemain.stats.relTeman;
    const o = opsiBalas(s, "kelas", w)[0];
    expect(s.bisaBalas("kelas")).toBe(true);
    s.balas("kelas", w, 0);
    expect(s.bisaBalas("kelas")).toBe(false);
    expect(() => s.balas("kelas", w, 1)).toThrow();
    expect(() => s.balas("keluarga", w - 1, 0)).toThrow();
    expect(s.pemain.stats.relTeman).toBeCloseTo(
      Math.min(100, sebelum + (o.efek.relTeman ?? 0)),
    );
    const chat = chatMinggu(s, w);
    expect(chat.some((m) => m.saya && m.teks === o.teks)).toBe(true);
    s.balas("keluarga", w, opsiBalas(s, "keluarga", w).length - 1);
    expect(keluargaMinggu(s, w).some((m) => m.saya)).toBe(true);
    const p = Sesi.pulihkan(s.simpanan());
    expect(p.pemain.stats).toEqual(s.pemain.stats);
    expect(p.balasanDi("kelas", w)).toBe(0);
    expect(chatMinggu(p, w)).toEqual(chat);
  });

  it("setiap grup selalu punya 3 pilihan balasan", () => {
    const s = Sesi.buat({ ...OPSI, teman: ["Raka"] }, 6060);
    for (let w = 1; w <= 8; w++) {
      expect(opsiBalas(s, "kelas", w)).toHaveLength(3);
      expect(opsiBalas(s, "keluarga", w)).toHaveLength(3);
    }
  });
});

describe("krisis keluarga", () => {
  it("langka, paling banyak sekali per pemain, dan jenisnya sesuai keadaan", () => {
    let kena = 0;
    const N = 300;
    for (let i = 0; i < N; i++) {
      const p = buatPemain(new Rng(9000 + i), DEFAULT_CONFIG, {
        nama: "X",
        ekonomi: 1,
        minat: "saintek",
        latar: "ramai",
        daerah: "kotaJawa",
        bonus: bonusKosong(),
      });
      // ekonomi terbawah tidak bisa terkena PHK
      expect(jenisKrisis(p)).not.toBe("phk");
      let terjadi = 0;
      for (let w = 1; w <= 50; w++) {
        p.minggu = w;
        const a = ADEGAN_REAKTIF.find(
          (r) => r.id.startsWith("k_") && r.kapan(p),
        );
        if (a) {
          a.opsi[0].efek(p);
          terjadi++;
        }
      }
      expect(terjadi).toBeLessThanOrEqual(1);
      if (terjadi) {
        expect(p.krisis!.minggu).toBeGreaterThanOrEqual(6);
        expect(p.krisis!.minggu).toBeLessThanOrEqual(32);
        kena++;
      }
    }
    // ±1,2% per minggu selama 27 minggu ≈ 28% pemain
    expect(kena / N).toBeGreaterThan(0.15);
    expect(kena / N).toBeLessThan(0.42);
  });
});

describe("Mode Kelas", () => {
  it("kode kelas bolak-balik dan menolak format salah", () => {
    expect(slugKelas(" xii ipa-2 ")).toBe("XII-IPA-2");
    const k = buatKodeKelas("XII IPA 2", 123456789)!;
    expect(k.kode).toBe(
      `KLS-${(123456789).toString(36).toUpperCase()}-XII-IPA-2`,
    );
    expect(bacaKodeKelas(k.kode.toLowerCase())).toEqual(k);
    expect(bacaKodeKelas("KLS--XII")).toBeNull();
    expect(bacaKodeKelas("SV-ABC-1234")).toBeNull();
    expect(buatKodeKelas("   ", 1)).toBeNull();
  });

  it("satu kode kelas = angkatan yang sama; kode hasil terbaca dan tahan salah salin", () => {
    const k = buatKodeKelas("XII IPS 1", 98765)!;
    const kelas = { kode: k.kode, nama: k.nama };
    const a = Sesi.buat(
      { ...OPSI, nama: "Ani", mode: "sebulan", kelas },
      k.seed,
    );
    const b = Sesi.buat(
      { ...OPSI, nama: "Budi", ekonomi: 2, mode: "sebulan", kelas },
      k.seed,
    );
    expect(a.angkatan.agen.slice(1, 50).map((x) => x.pemain.id)).toEqual(
      b.angkatan.agen.slice(1, 50).map((x) => x.pemain.id),
    );
    expect(hasilDariSesi(a)).toBeNull(); // belum selesai
    mainSampai(
      a,
      () => false,
      (s) => s.soalHariH().map((q) => q.kunci),
    );
    const h = hasilDariSesi(a)!;
    expect(h.k).toBe(k.kode);
    expect(h.n).toBe("Ani");
    expect(h.x).toBe(14);
    const kode = buatKodeHasil(h);
    expect(bacaKodeHasil(kode)).toEqual(h);
    // salah salin satu huruf → ditolak
    const rusak =
      kode.slice(0, 10) + (kode[10] === "A" ? "B" : "A") + kode.slice(11);
    expect(bacaKodeHasil(rusak)).toBeNull();
    // bisa diambil dari tempelan chat yang bercampur teks lain
    expect(ambilKodeHasil(`Bu, ini hasilku: ${kode} makasih`)).toEqual([kode]);
  });
});
