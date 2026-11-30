// Analisis peluang Tier 1 dengan sistem tempat: kursi yang tersedia, lalu strategi terbaik vs pesaing.
import { Sesi } from "../src/game/sesi";
import { STRATEGI, pilihCerdas } from "./strategi";
import { namaKampus, type Jalur } from "../src/engine/index";

// Pilihan "mengejar Tier 1": semua PTN Tier 1 yang masih realistis dulu, lalu satu cadangan aman.
function pilihAmbisius(s: Sesi, j: Jalur) {
  const info = s.infoPilih(j);
  const minat = s.pemain.minat;
  const ok = info.prodi
    .filter(
      (p) =>
        info.kursi(p.id) > 0 &&
        info.mampuBayar(p.id) &&
        p.rumpun === minat &&
        !p.butuhPortofolio,
    )
    .map((p) => ({
      id: p.id,
      k: info.kategori(p.id),
      m: info.skor(p.id) / s.batasSementara(j, p.id) - 1,
    }));
  const t1 = ok
    .filter((x) => x.k === 1 && x.m > -0.05)
    .sort((a, b) => b.m - a.m);
  const t2 = ok
    .filter((x) => x.k === 2 && x.m > -0.02)
    .sort((a, b) => b.m - a.m);
  const aman = ok
    .filter((x) => x.m >= 0.03)
    .sort(
      (a, b) =>
        (typeof a.k === "number" ? a.k : 4) -
        (typeof b.k === "number" ? b.k : 4),
    );
  const hasil: string[] = [];
  for (const x of [...t1, ...t2])
    if (hasil.length < info.maks - 1 && !hasil.includes(x.id)) hasil.push(x.id);
  for (const x of aman)
    if (hasil.length < info.maks && !hasil.includes(x.id)) hasil.push(x.id);
  if (!hasil.length) return pilihCerdas(s, j);
  s.setPilihan(j, hasil);
}

const N = Number(process.argv[2] ?? 24);
const nama = process.argv[3] ?? "tempat optimal";
const c = { n: 0, t1: 0, t1snbp: 0, t1snbt: 0, t1mandiri: 0, t12: 0, ptn: 0 };
const perEko: Record<number, [number, number]> = {};
const perMinat: Record<string, [number, number]> = {};
let kursiInfo = "";
for (let i = 0; i < N; i++) {
  const ekonomi = ((i % 5) + 1) as 1 | 2 | 3 | 4 | 5;
  const minat = i % 2 ? "soshum" : "saintek";
  const s = Sesi.buat(
    { nama: "Sim", ekonomi, minat, latar: "ramai", daerah: "kotaJawa" },
    9100 + i * 17,
  );
  if (i === 0) {
    const t1 = s.kat.prodi.filter(
      (p) =>
        s.kat.kampusById.get(p.kampusId)!.jenis === "PTN" &&
        s.kat.kampusById.get(p.kampusId)!.kategori === 1,
    );
    const tot = (j: "SNBP" | "SNBT" | "Mandiri") =>
      t1.reduce((a, p) => a + s.angkatan.kursiJalur(p.id, j), 0);
    kursiInfo = `Kursi PTN Tier 1 per angkatan 400 siswa: SNBP ${tot("SNBP")}, SNBT ${tot("SNBT")}, Mandiri ${tot("Mandiri")} (total ${tot("SNBP") + tot("SNBT") + tot("Mandiri")}) di ${t1.filter((p) => s.angkatan.kursi.get(p.id)!.total > 0).length} dari ${t1.length} prodi`;
  }
  while (!s.selesai) {
    if (s.eventTertunda) s.jawabEvent(0);
    if (s.tryoutTertunda)
      s.jawabTryout(
        s.tryoutTertunda.soal.map((q, k) =>
          (i * 7 + s.minggu * 3 + k) % 4 === 0
            ? (q.kunci + 1) % q.opsi.length
            : q.kunci,
        ),
      );
    for (const j of s.butuhPilihan()) pilihAmbisius(s, j);
    if (s.butuhHariH) s.jawabHariH(null);
    s.jalani(STRATEGI[nama](s.pemain, s.minggu, s));
  }
  const a = s.manusia.akhir;
  const k =
    a?.diterima && a.prodiId
      ? s.kat.kampusById.get(s.kat.prodiById.get(a.prodiId)!.kampusId)!
      : null;
  c.n++;
  const t1 = !!k && k.jenis === "PTN" && k.kategori === 1;
  if (k?.jenis === "PTN") c.ptn++;
  if (k && k.jenis === "PTN" && (k.kategori === 1 || k.kategori === 2)) c.t12++;
  if (t1) {
    c.t1++;
    if (a!.jalur === "SNBP") c.t1snbp++;
    if (a!.jalur === "SNBT") c.t1snbt++;
    if (a!.jalur === "Mandiri") c.t1mandiri++;
  }
  perEko[ekonomi] ??= [0, 0];
  perEko[ekonomi][0]++;
  if (t1) perEko[ekonomi][1]++;
  perMinat[minat] ??= [0, 0];
  perMinat[minat][0]++;
  if (t1) perMinat[minat][1]++;
  process.stdout.write(
    `run ${i + 1}: ${k ? `${a!.jalur} ${namaKampus(k.nama)} (T${k.kategori} ${k.jenis})` : "gagal"} · modifier ${s.modifier.join(",")}\n`,
  );
}
const pct = (x: number, n = c.n) => `${Math.round((x / n) * 100)}%`;
console.log("\n" + kursiInfo);
console.log(
  `${nama} + pilihan mengejar Tier 1 (${c.n} run): PTN ${pct(c.ptn)} · Tier 1–2 ${pct(c.t12)} · TIER 1 ${pct(c.t1)} (SNBP ${c.t1snbp}, SNBT ${c.t1snbt}, Mandiri ${c.t1mandiri})`,
);
console.log(
  "Tier 1 per ekonomi:",
  Object.entries(perEko)
    .map(([e, [n, t]]) => `eko${e} ${t}/${n}`)
    .join(" · "),
);
console.log(
  "Tier 1 per rumpun:",
  Object.entries(perMinat)
    .map(([m, [n, t]]) => `${m} ${t}/${n}`)
    .join(" · "),
);
