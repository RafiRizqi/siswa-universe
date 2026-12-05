// Tes v21: Kota Siswa (lokasi tokoh), kalender Indonesia (puasa), bintang harian, Momen Aha!,
// otomatis, Album SMA, Rapor Belajar Nyata.
import { describe, expect, it } from "vitest";
import {
  alasanOpsi,
  biayaEnergi,
  bulanRamadan,
  faseDari,
  lokasiTokoh,
  OPSI_BY_ID,
  TEMPAT,
} from "../../engine";
import { ALBUM, fotoBaru } from "../album";
import { diagnosisNyata, rencana14Hari } from "../belajar";
import { pilihOpsiOto, pilihTempatOto } from "../otomatis";
import { Sesi } from "../sesi";

const OPSI = {
  nama: "Tes Kota",
  ekonomi: 3 as const,
  minat: "saintek" as const,
  latar: "ramai" as const,
  daerah: "kotaJawa" as const,
};

// Mainkan dengan pemilih otomatis (gaya seimbang) sampai kondisi terpenuhi.
function main(s: Sesi, sampai: (s: Sesi) => boolean, maks = 30000) {
  for (let i = 0; i < maks && !s.selesai && !sampai(s); i++) {
    if (s.eventTertunda) {
      s.jawabEvent(0);
      continue;
    }
    if (s.tryoutTertunda) {
      s.jawabTryout(
        s.tryoutTertunda.soal.map((q, k) => (k % 2 ? q.kunci : null)),
      );
      continue;
    }
    if (s.soalKilat) {
      s.jawabKilat(i % 2 ? s.soalKilat.kunci : (s.soalKilat.kunci + 1) % 4);
      continue;
    }
    const h = s.harian;
    if (s.butuhHariH && (s.mingguPaksa || h.selesaiMinggu)) {
      s.jawabHariH(s.soalHariH().map((q) => q.kunci));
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
      s.pilihTempat(pilihTempatOto(s, "seimbang"));
      continue;
    }
    const r = pilihOpsiOto(s, "seimbang")!;
    s.jalankanGiliran(r.o.id, r.sub);
  }
}

describe("Kota Siswa: tokoh di peta", () => {
  it("bila Nadia/Bima tampil di sebuah tempat, aksi bersama mereka pasti muncul di sana", () => {
    let dicek = 0;
    for (const seed of [11, 22, 33, 44, 55, 66]) {
      const s = Sesi.buat(OPSI, seed);
      // dekatkan dengan tokoh agar syarat aksi bersama terpenuhi
      s.pemain.relasi.nadia = 80;
      s.pemain.relasi.bima = 80;
      s.pemain.stats.relTeman = 80;
      main(s, (x) => x.harian.pilihTempat && !x.soalKilat && !x.eventTertunda);
      const h = s.harian;
      const fase = faseDari(h.giliran);
      const lok = lokasiTokoh(s.pemain, s.cfg, s.seed, s.minggu, h.hari, fase);
      const l = Object.values(lok)[0];
      if (!l) continue;
      expect(s.tempatPilihan()).toContain(l.tempat);
      if (TEMPAT[l.tempat].ongkos > s.pemain.stats.uang) continue;
      s.pilihTempat(l.tempat);
      expect(s.opsiGiliran().map((o) => o.id)).toContain(l.opsi);
      dicek++;
    }
    expect(dicek).toBeGreaterThan(0);
  });
});

describe("kalender Indonesia", () => {
  it("puasa: makan siang terkunci, energi siang lebih mahal; tidak puasa: normal", () => {
    const a = Sesi.buat({ ...OPSI, puasa: true }, 3131);
    const b = Sesi.buat({ ...OPSI, puasa: false }, 3131);
    expect(a.pemain.flags.puasa).toBe(true);
    expect(b.pemain.flags.puasa).toBeFalsy();
    for (const s of [a, b]) s.pemain.minggu = 32; // minggu Ramadan
    expect(bulanRamadan(32)).toBe(true);
    const makan = OPSI_BY_ID.get("kantin.makan")!;
    const belajar = OPSI_BY_ID.get("rumah.belajar")!;
    expect(alasanOpsi(a.pemain, a.cfg, 32, makan)).toMatch(/puasa/);
    expect(alasanOpsi(b.pemain, b.cfg, 32, makan)).toBeNull();
    expect(biayaEnergi(a.pemain, belajar)).toBe(
      biayaEnergi(b.pemain, belajar) + 2,
    );
    // di luar Ramadan sama saja
    a.pemain.minggu = 20;
    b.pemain.minggu = 20;
    expect(alasanOpsi(a.pemain, a.cfg, 20, makan)).toBeNull();
    expect(biayaEnergi(a.pemain, belajar)).toBe(biayaEnergi(b.pemain, belajar));
  });

  it("opsi musiman hanya muncul di minggunya", () => {
    const p = Sesi.buat(OPSI, 1).pemain;
    const cek = (id: string, w: number) => {
      p.minggu = w;
      return OPSI_BY_ID.get(id)!.syarat!(p);
    };
    expect(cek("lapangan.lomba17", 6)).toBe(true);
    expect(cek("lapangan.lomba17", 7)).toBe(false);
    expect(cek("taman.ngabuburit", 31)).toBe(true);
    expect(cek("taman.ngabuburit", 30)).toBe(false);
    expect(cek("kampung.silaturahmi", 35)).toBe(true);
    p.flags.puasa = false;
    expect(cek("rumah.tarawih", 32)).toBe(false);
    p.flags.puasa = true;
    expect(cek("rumah.tarawih", 32)).toBe(true);
  });
});

describe("bintang harian, Momen Aha!, otomatis", () => {
  it("setiap hari selesai memberi 0–3 bintang; otomatis tidak pernah membuat pingsan; replay sama persis", () => {
    const s = Sesi.buat(OPSI, 8080);
    main(s, (x) => x.minggu >= 12);
    const b = s.harian.bintang ?? [];
    expect(b.length).toBeGreaterThan(15);
    expect(b.every((n) => n >= 0 && n <= 3)).toBe(true);
    expect(s.harian.totalPingsan).toBe(0);
    const p = Sesi.pulihkan(s.simpanan());
    expect(p.pemain.stats).toEqual(s.pemain.stats);
    expect(p.harian.bintang).toEqual(s.harian.bintang);
    expect(p.harian.ahaTotal).toBe(s.harian.ahaTotal);
  });

  it("Momen Aha! muncul sesekali dan dicatat", () => {
    let total = 0;
    for (const seed of [1, 2, 3]) {
      const s = Sesi.buat(OPSI, seed);
      main(s, (x) => x.minggu >= 10);
      total += s.harian.ahaTotal ?? 0;
    }
    expect(total).toBeGreaterThan(0);
  });
});

describe("Album SMA & Rapor Belajar Nyata", () => {
  it("foto & diagnosis terisi dari run yang selesai", () => {
    const s = Sesi.buat({ ...OPSI, mode: "sebulan" }, 4545);
    main(s, () => false);
    expect(s.selesai).toBe(true);
    const foto = fotoBaru(s, {});
    expect(foto.length).toBeGreaterThan(0);
    expect(foto).toContain("ruangUtbk");
    expect(foto).not.toContain("hariPertama"); // D-30 tidak mengalami hari pertama
    expect(fotoBaru(s, Object.fromEntries(foto.map((f) => [f, "x"])))).toEqual(
      [],
    );
    expect(new Set(ALBUM.map((f) => f.id)).size).toBe(ALBUM.length);
    const d = diagnosisNyata(s);
    // 14 soal Hari H selalu terhitung (dijawab benar semua di sini)
    expect(d.total).toBeGreaterThanOrEqual(14);
    expect(d.per.reduce((a, x) => a + x.total, 0)).toBe(d.total);
    expect(rencana14Hari(d.lemah)).toHaveLength(8);
  });
});
