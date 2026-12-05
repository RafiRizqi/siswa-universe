// Generator soal PU, PK, dan PM. Jawaban dihitung oleh kode, jadi kunci selalu benar.
// Tingkat 1 = dasar, 2 = menengah, 3 = sulit. Setiap soal deterministik dari rng.
import type { Rng } from "../rng";
import type { Subtes } from "../types";

export interface SoalMentah {
  teks: string;
  benar: string;
  pengecoh: string[];
  bahas: string;
}

export const rp = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;
const angka = (n: number) =>
  n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const pangkat = (a: number, m: number) =>
  `${a}${String(m)
    .split("")
    .map((d) => SUP[Number(d)])
    .join("")}`;
const fpb = (a: number, b: number): number =>
  b === 0 ? Math.abs(a) : fpb(b, a % b);
const pecahan = (a: number, b: number) => {
  const g = fpb(a, b);
  return b / g === 1 ? `${a / g}` : `${a / g}/${b / g}`;
};

// Pengecoh unik, tidak sama dengan jawaban, dan masuk akal (positif bila jawabannya positif).
function unik(
  benar: string,
  calon: string[],
  cadangan: () => string,
): string[] {
  const out: string[] = [];
  for (const c of calon)
    if (
      c !== benar &&
      !out.includes(c) &&
      !c.includes("NaN") &&
      !c.startsWith("-")
    )
      out.push(c);
  let jaga = 0;
  while (out.length < 3 && jaga++ < 50) {
    const c = cadangan();
    if (c !== benar && !out.includes(c)) out.push(c);
  }
  return out.slice(0, 3);
}

const n = (r: Rng, a: number, b: number) => r.int(a, b);

type Gen = (r: Rng, t: number) => SoalMentah;

// ---------------------------------------------------------------- PK
const PK: Gen[] = [
  (r, t) => {
    const p = r.pick(
      t === 1
        ? [10, 20, 25, 50]
        : t === 2
          ? [5, 15, 30, 40, 60, 75]
          : [12, 35, 45, 65, 85],
    );
    const b = 20 * n(r, 3, t === 3 ? 40 : 20);
    const v = (p * b) / 100;
    return {
      teks: `${p}% dari ${angka(b)} adalah...`,
      benar: angka(v),
      pengecoh: unik(
        angka(v),
        [
          angka((p * b) / 10),
          angka(v + b / 20),
          angka(Math.abs(v - b / 20)),
          angka(b - v),
        ],
        () => angka(v + 5 * n(r, 1, 9)),
      ),
      bahas: `${p}% × ${angka(b)} = ${p}/100 × ${angka(b)} = ${angka(v)}.`,
    };
  },
  (r, t) => {
    const x = n(r, 2, 12);
    if (t === 1) {
      const a = n(r, 2, 6);
      const b = n(r, 1, 15);
      const c = a * x + b;
      return {
        teks: `Jika ${a}x + ${b} = ${c}, maka nilai x adalah...`,
        benar: `${x}`,
        pengecoh: unik(
          `${x}`,
          [`${x + 1}`, `${x - 1}`, `${c - b}`, `${x + 2}`],
          () => `${n(r, 1, 20)}`,
        ),
        bahas: `${a}x = ${c} − ${b} = ${c - b}, jadi x = ${c - b} ÷ ${a} = ${x}.`,
      };
    }
    if (t === 2) {
      const a = n(r, 4, 9);
      const c = n(r, 1, a - 2);
      const b = n(r, 1, 12);
      const d = (a - c) * x - b;
      const kanan = d >= 0 ? `${c}x + ${d}` : `${c}x − ${-d}`;
      return {
        teks: `Jika ${a}x − ${b} = ${kanan}, maka nilai x adalah...`,
        benar: `${x}`,
        pengecoh: unik(
          `${x}`,
          [`${x + 1}`, `${x - 1}`, `${x + 2}`, `${d + b}`],
          () => `${n(r, 1, 20)}`,
        ),
        bahas: `${a}x − ${c}x = ${d + b}, sehingga ${a - c}x = ${d + b} dan x = ${x}.`,
      };
    }
    const a = r.pick([2, 3, 4, 5]);
    const xx = a * n(r, 2, 8);
    const b = n(r, 2, 9);
    const c = xx / a + b;
    return {
      teks: `Jika x/${a} + ${b} = ${c}, maka nilai 2x adalah...`,
      benar: `${2 * xx}`,
      pengecoh: unik(
        `${2 * xx}`,
        [`${xx}`, `${2 * (c - b)}`, `${2 * xx + a}`, `${xx + b}`],
        () => `${n(r, 2, 60)}`,
      ),
      bahas: `x/${a} = ${c} − ${b} = ${c - b}, jadi x = ${xx} dan 2x = ${2 * xx}.`,
    };
  },
  (r, t) => {
    const awal = 1000 * r.pick([20, 25, 40, 50, 80, 100, 120, 150, 200]);
    const pct = r.pick(t === 1 ? [10, 20, 25, 50] : [15, 30, 40, 60, 75]);
    const turun = t >= 2 && r.chance(0.5);
    const akhir = turun
      ? (awal * (100 - pct)) / 100
      : (awal * (100 + pct)) / 100;
    return {
      teks: `Harga ${turun ? "turun" : "naik"} dari ${rp(awal)} menjadi ${rp(akhir)}. Persentase ${turun ? "penurunannya" : "kenaikannya"} adalah...`,
      benar: `${pct}%`,
      pengecoh: unik(
        `${pct}%`,
        [
          `${Math.round((Math.abs(akhir - awal) / akhir) * 100)}%`,
          `${pct + 5}%`,
          `${pct - 5}%`,
          `${pct * 2}%`,
        ],
        () => `${5 * n(r, 1, 18)}%`,
      ),
      bahas: `Selisihnya ${rp(Math.abs(akhir - awal))}. Dibagi harga awal ${rp(awal)} = ${pct}%. Persentase perubahan selalu dibandingkan dengan nilai awal.`,
    };
  },
  (r, t) => {
    if (t === 1) {
      const p = n(r, 4, 15);
      const l = n(r, 2, p - 1);
      const v = 2 * (p + l);
      return {
        teks: `Keliling persegi panjang dengan panjang ${p} cm dan lebar ${l} cm adalah...`,
        benar: `${v} cm`,
        pengecoh: unik(
          `${v} cm`,
          [`${p * l} cm`, `${p + l} cm`, `${v + 2} cm`, `${2 * p * l} cm`],
          () => `${n(r, 10, 60)} cm`,
        ),
        bahas: `Keliling = 2 × (${p} + ${l}) = ${v} cm.`,
      };
    }
    if (t === 2) {
      const a = 2 * n(r, 3, 12);
      const h = n(r, 3, 15);
      const v = (a * h) / 2;
      return {
        teks: `Luas segitiga dengan alas ${a} cm dan tinggi ${h} cm adalah...`,
        benar: `${v} cm²`,
        pengecoh: unik(
          `${v} cm²`,
          [
            `${a * h} cm²`,
            `${a + h} cm²`,
            `${v + h} cm²`,
            `${(a * h) / 4} cm²`,
          ],
          () => `${n(r, 10, 120)} cm²`,
        ),
        bahas: `Luas = ½ × alas × tinggi = ½ × ${a} × ${h} = ${v} cm².`,
      };
    }
    const rr = 7 * n(r, 1, 3);
    const v = (22 / 7) * rr * rr;
    return {
      teks: `Luas lingkaran berjari-jari ${rr} cm (π = 22/7) adalah...`,
      benar: `${angka(v)} cm²`,
      pengecoh: unik(
        `${angka(v)} cm²`,
        [
          `${angka(2 * (22 / 7) * rr)} cm²`,
          `${angka((22 / 7) * rr)} cm²`,
          `${angka(v * 2)} cm²`,
          `${angka(v / 2)} cm²`,
        ],
        () => `${n(r, 50, 1500)} cm²`,
      ),
      bahas: `Luas = π × r² = 22/7 × ${rr} × ${rr} = ${angka(v)} cm².`,
    };
  },
  (r, t) => {
    const k = t === 1 ? 4 : t === 2 ? 5 : 6;
    const rata = n(r, 6, 20) * (t === 3 ? 5 : 1);
    const data: number[] = [];
    for (let i = 0; i < k - 1; i++)
      data.push(rata + n(r, -5, 5) * (t === 3 ? 2 : 1));
    data.push(rata * k - data.reduce((a, b) => a + b, 0));
    if (data[k - 1] <= 0) data[k - 1] = rata; // jaga positif (rata-rata bisa bergeser sedikit)
    const jumlah = data.reduce((a, b) => a + b, 0);
    const v = jumlah / k;
    return {
      teks: `Rata-rata dari ${data.join(", ")} adalah...`,
      benar: angka(v),
      pengecoh: unik(
        angka(v),
        [angka(v + 1), angka(v - 1), angka(jumlah), angka(jumlah / (k - 1))],
        () => angka(v + n(r, 2, 6)),
      ),
      bahas: `Jumlahnya ${jumlah}, dibagi ${k} data = ${angka(v)}.`,
    };
  },
  (r, t) => {
    if (t === 1) {
      const pilih = r.pick([
        { s: "mata dadu genap", a: 3 },
        { s: "mata dadu lebih dari 4", a: 2 },
        { s: "mata dadu prima", a: 3 },
        { s: "mata dadu kelipatan 3", a: 2 },
      ]);
      const v = pecahan(pilih.a, 6);
      return {
        teks: `Peluang muncul ${pilih.s} pada satu kali pelemparan dadu adalah...`,
        benar: v,
        pengecoh: unik(
          v,
          [
            pecahan(pilih.a + 1, 6),
            pecahan(1, 6),
            pecahan(pilih.a, 12),
            pecahan(6 - pilih.a, 6),
          ],
          () => pecahan(n(r, 1, 5), 6),
        ),
        bahas: `Ada ${pilih.a} kejadian yang diharapkan dari 6 kemungkinan, jadi peluangnya ${pilih.a}/6 = ${v}.`,
      };
    }
    const m = n(r, 2, 7);
    const b = n(r, 2, 7);
    const h = t === 3 ? n(r, 1, 5) : 0;
    const tot = m + b + h;
    if (t === 2) {
      const v = pecahan(m, tot);
      return {
        teks: `Dalam kantong ada ${m} bola merah dan ${b} bola biru. Satu bola diambil acak. Peluang terambil bola merah adalah...`,
        benar: v,
        pengecoh: unik(
          v,
          [pecahan(b, tot), pecahan(m, b), pecahan(1, 2), pecahan(m, tot + 1)],
          () => pecahan(n(r, 1, tot - 1), tot),
        ),
        bahas: `Peluang = banyak bola merah ÷ total bola = ${m}/${tot} = ${v}.`,
      };
    }
    // dua pengambilan tanpa pengembalian, keduanya merah
    const v = pecahan(m * (m - 1), tot * (tot - 1));
    return {
      teks: `Dalam kantong ada ${m} bola merah, ${b} biru, dan ${h} hijau. Dua bola diambil satu per satu tanpa pengembalian. Peluang keduanya merah adalah...`,
      benar: v,
      pengecoh: unik(
        v,
        [
          pecahan(m * m, tot * tot),
          pecahan(m, tot),
          pecahan(m - 1, tot - 1),
          pecahan(2 * m, tot),
        ],
        () => pecahan(n(r, 1, 20), 50),
      ),
      bahas: `Pengambilan pertama ${m}/${tot}, kedua ${m - 1}/${tot - 1}. Dikalikan: ${m * (m - 1)}/${tot * (tot - 1)} = ${v}.`,
    };
  },
  (r, t) => {
    const a = n(r, 2, t === 1 ? 4 : 6);
    const m = n(r, 2, t === 1 ? 4 : 5);
    const b = n(r, 2, 5);
    const k = n(r, 2, 3);
    const v = a ** m - b ** k;
    return {
      teks: `Nilai dari ${pangkat(a, m)} − ${pangkat(b, k)} adalah...`,
      benar: angka(v),
      pengecoh: unik(
        angka(v),
        [
          angka(a * m - b * k),
          angka(a ** m + b ** k),
          angka(v + 1),
          angka(a ** m - b * k),
        ],
        () => angka(v + n(r, 2, 15)),
      ),
      bahas: `${pangkat(a, m)} = ${angka(a ** m)} dan ${pangkat(b, k)} = ${angka(b ** k)}, jadi ${angka(a ** m)} − ${angka(b ** k)} = ${angka(v)}.`,
    };
  },
  (r, t) => {
    const x = n(r, 1, 4);
    const y = n(r, x + 1, 7);
    const satuan = 1000 * r.pick([5, 10, 15, 20, 25]);
    const total = (x + y) * satuan * (t === 3 ? 2 : 1);
    const vB = (y / (x + y)) * total;
    return {
      teks: `Uang A dan B berbanding ${x} : ${y}. Jika jumlah uang mereka ${rp(total)}, uang B adalah...`,
      benar: rp(vB),
      pengecoh: unik(
        rp(vB),
        [
          rp((x / (x + y)) * total),
          rp(total / 2),
          rp(vB + satuan),
          rp(total - satuan),
        ],
        () => rp(1000 * n(r, 5, 200)),
      ),
      bahas: `Uang B = ${y}/${x + y} × ${rp(total)} = ${rp(vB)}.`,
    };
  },
  (r) => {
    const x = n(r, 3, 15);
    const y = n(r, 1, x - 1);
    return {
      teks: `Jika x + y = ${x + y} dan x − y = ${x - y}, maka nilai x × y adalah...`,
      benar: `${x * y}`,
      pengecoh: unik(
        `${x * y}`,
        [`${x + y}`, `${(x + y) * (x - y)}`, `${x * y + x}`, `${x * x}`],
        () => `${n(r, 5, 150)}`,
      ),
      bahas: `Jumlahkan kedua persamaan: 2x = ${2 * x}, jadi x = ${x} dan y = ${y}. Maka x × y = ${x * y}.`,
    };
  },
  (r) => {
    const k = n(r, 5, 12);
    const v = (k * (k - 1)) / 2;
    return {
      teks: `Dalam sebuah pertemuan ada ${k} orang. Setiap orang berjabat tangan tepat satu kali dengan setiap orang lainnya. Banyak jabat tangan adalah...`,
      benar: `${v}`,
      pengecoh: unik(
        `${v}`,
        [`${k * (k - 1)}`, `${k * k}`, `${k * 2}`, `${v + k}`],
        () => `${n(r, 10, 80)}`,
      ),
      bahas: `Banyak pasangan = C(${k}, 2) = ${k} × ${k - 1} ÷ 2 = ${v}.`,
    };
  },
];

// ---------------------------------------------------------------- PM
const PM: Gen[] = [
  (r, t) => {
    const h = 1000 * r.pick([50, 75, 100, 120, 150]);
    const s = r.pick([4, 5, 8, 10, 12]);
    const d = r.pick(t === 1 ? [10, 20, 25] : [15, 30, 40]);
    const v = (h * s * (100 - d)) / 100;
    return {
      teks: `Biaya bimbel ${rp(h)} per sesi. Paket ${s} sesi mendapat diskon ${d}%. Harga paketnya adalah...`,
      benar: rp(v),
      pengecoh: unik(
        rp(v),
        [
          rp(h * s),
          rp(h * s - (h * d) / 100),
          rp((h * s * d) / 100),
          rp(v + h),
        ],
        () => rp(1000 * n(r, 100, 1500)),
      ),
      bahas: `${s} × ${rp(h)} = ${rp(h * s)}. Dipotong ${d}% menjadi ${rp(v)}.`,
    };
  },
  (r, t) => {
    const v = r.pick([10, 12, 15, 20, 30, 40, 60]);
    const menit = r.pick(t === 1 ? [30, 60, 90] : [15, 20, 45, 50, 75]);
    const d = (v * menit) / 60;
    if (!Number.isInteger(d * 2)) return PM[1](r, 1);
    return {
      teks: `Jarak rumah ke sekolah ${angka(d)} km. Dengan kecepatan rata-rata ${v} km/jam, waktu tempuhnya adalah...`,
      benar: `${menit} menit`,
      pengecoh: unik(
        `${menit} menit`,
        [
          `${menit + 10} menit`,
          `${Math.max(5, menit - 10)} menit`,
          `${Math.round((d / v) * 100)} menit`,
          `${menit * 2} menit`,
        ],
        () => `${5 * n(r, 2, 24)} menit`,
      ),
      bahas: `Waktu = jarak ÷ kecepatan = ${angka(d)} ÷ ${v} jam = ${menit} menit.`,
    };
  },
  (r, t) => {
    const s = 1000 * r.pick([5, 10, 15, 20, 25]);
    const w = n(r, 6, t === 1 ? 20 : 40);
    const sudah = t >= 2 ? s * n(r, 1, 4) : 0;
    const T = s * w + sudah;
    return {
      teks: `Andi menabung ${rp(s)} per minggu${sudah ? ` dan sudah punya ${rp(sudah)}` : ""}. Ia butuh ${rp(T)}. Berapa minggu lagi ia harus menabung?`,
      benar: `${w}`,
      pengecoh: unik(
        `${w}`,
        [`${w + 1}`, `${w - 1}`, `${T / s}`, `${w + 2}`],
        () => `${n(r, 5, 45)}`,
      ),
      bahas: `${sudah ? `Kekurangannya ${rp(T)} − ${rp(sudah)} = ${rp(T - sudah)}. ` : ""}${rp(T - sudah)} ÷ ${rp(s)} = ${w} minggu.`,
    };
  },
  (r) => {
    const k = n(r, 3, 25);
    const rasio = n(r, 6, 40);
    return {
      teks: `Sebuah prodi punya ${k} kursi dan ${k * rasio} peminat. Rasio keketatannya adalah...`,
      benar: `1 : ${rasio}`,
      pengecoh: unik(
        `1 : ${rasio}`,
        [
          `1 : ${k}`,
          `1 : ${rasio + 2}`,
          `1 : ${Math.max(2, rasio - 3)}`,
          `${k} : ${rasio}`,
        ],
        () => `1 : ${n(r, 5, 45)}`,
      ),
      bahas: `${k * rasio} ÷ ${k} = ${rasio}, jadi 1 kursi diperebutkan ${rasio} orang.`,
    };
  },
  (r) => {
    const S = r.pick([500, 600, 800, 1000]);
    const a = r.pick([10, 20]);
    const v = (S * (100 + a) * (100 - a)) / 10000;
    return {
      teks: `Skor tryout ${S} naik ${a}%, lalu turun ${a}%. Skor akhirnya adalah...`,
      benar: angka(v),
      pengecoh: unik(
        angka(v),
        [
          angka(S),
          angka(S + (S * a) / 100),
          angka(S - (S * a) / 100),
          angka(v + 10),
        ],
        () => angka(S - n(r, 1, 30)),
      ),
      bahas: `${S} × ${angka((100 + a) / 100)} = ${angka((S * (100 + a)) / 100)}, lalu × ${angka((100 - a) / 100)} = ${angka(v)}. Naik lalu turun dengan persen yang sama tidak kembali ke nilai awal.`,
    };
  },
  (r, t) => {
    const k = t === 1 ? 2 : t === 2 ? 3 : 4;
    const A = 10 * n(r, 50, 65);
    const B = A + 10 * n(r, 1, 4);
    const x = B * (k + 1) - A * k;
    return {
      teks: `Rata-rata ${k} subtes adalah ${A}. Agar rata-rata ${k + 1} subtes menjadi ${B}, skor subtes berikutnya harus...`,
      benar: `${x}`,
      pengecoh: unik(
        `${x}`,
        [`${B}`, `${B + (B - A)}`, `${x - 10}`, `${x + 20}`],
        () => `${10 * n(r, 55, 85)}`,
      ),
      bahas: `Total yang dibutuhkan ${k + 1} × ${B} = ${B * (k + 1)}. Dikurangi ${k} × ${A} = ${A * k}, sisanya ${x}.`,
    };
  },
  (r) => {
    const m = n(r, 2, 4);
    const h = 500 * n(r, 2, 8);
    const N = (m + 1) * n(r, 2, 5);
    const v = (N / (m + 1)) * m * h;
    return {
      teks: `Promo "beli ${m} gratis 1". Harga satu pensil ${rp(h)}. Untuk mendapat ${N} pensil, kamu membayar...`,
      benar: rp(v),
      pengecoh: unik(
        rp(v),
        [rp(N * h), rp((N - 1) * h), rp((N / m) * h), rp(v + h)],
        () => rp(500 * n(r, 10, 120)),
      ),
      bahas: `Setiap ${m + 1} pensil cukup membayar ${m}. ${N} pensil = ${N / (m + 1)} paket, jadi bayar ${(N / (m + 1)) * m} × ${rp(h)} = ${rp(v)}.`,
    };
  },
  (r) => {
    const M = 1_000_000 * n(r, 1, 6);
    const b = r.pick([6, 12]);
    const bulan = r.pick([3, 6, 9, 12]);
    const v = (M * b * bulan) / 1200;
    return {
      teks: `Tabungan ${rp(M)} mendapat bunga tunggal ${b}% per tahun. Besar bunga setelah ${bulan} bulan adalah...`,
      benar: rp(v),
      pengecoh: unik(
        rp(v),
        [rp((M * b) / 100), rp((M * b * bulan) / 100), rp(v * 2), rp(v / 2)],
        () => rp(5000 * n(r, 2, 80)),
      ),
      bahas: `Bunga = ${rp(M)} × ${b}% × ${bulan}/12 = ${rp(v)}.`,
    };
  },
  (r) => {
    const [a, b, v] = r.pick([
      [3, 6, 2],
      [4, 12, 3],
      [6, 12, 4],
      [10, 15, 6],
      [12, 24, 8],
      [20, 30, 12],
    ] as const);
    return {
      teks: `Rani dapat menyelesaikan sebuah poster dalam ${a} hari, sedangkan Doni dalam ${b} hari. Jika bekerja bersama, poster selesai dalam...`,
      benar: `${v} hari`,
      pengecoh: unik(
        `${v} hari`,
        [
          `${angka((a + b) / 2)} hari`,
          `${a + b} hari`,
          `${Math.abs(b - a)} hari`,
          `${v + 1} hari`,
        ],
        () => `${n(r, 2, 15)} hari`,
      ),
      bahas: `Dalam sehari mereka menyelesaikan 1/${a} + 1/${b} = ${pecahan(a + b, a * b)} bagian. Waktunya ${a}×${b} ÷ (${a}+${b}) = ${v} hari.`,
    };
  },
  (r) => {
    const skala = r.pick([100_000, 200_000, 250_000, 500_000]);
    const cm = n(r, 2, 12);
    const km = (cm * skala) / 100_000;
    return {
      teks: `Pada peta berskala 1 : ${angka(skala)}, jarak dua kota ${cm} cm. Jarak sebenarnya adalah...`,
      benar: `${angka(km)} km`,
      pengecoh: unik(
        `${angka(km)} km`,
        [
          `${angka(km * 10)} km`,
          `${angka(km / 10)} km`,
          `${angka(cm * skala)} km`,
          `${angka(km + cm)} km`,
        ],
        () => `${n(r, 2, 90)} km`,
      ),
      bahas: `${cm} × ${angka(skala)} = ${angka(cm * skala)} cm = ${angka(km)} km (1 km = 100.000 cm).`,
    };
  },
];

// ---------------------------------------------------------------- PU
const BENDA = [
  ["siswa kelas XII-A", "peserta tryout", "anggota OSIS"],
  ["pelari", "atlet", "pelajar"],
  ["buku di rak itu", "buku pelajaran", "buku bersampul biru"],
  ["dokter", "lulusan kedokteran", "penulis"],
  ["kucing di rumah itu", "hewan berbulu", "hewan yang suka tidur siang"],
];
// [P, Q, bukan P, bukan Q] — negasi ditulis utuh agar kalimatnya wajar
const SYARAT = [
  ["hujan turun", "jalan basah", "hujan tidak turun", "jalan tidak basah"],
  [
    "Rina lolos SNBT",
    "Rina kuliah di Bandung",
    "Rina tidak lolos SNBT",
    "Rina tidak kuliah di Bandung",
  ],
  [
    "listrik padam",
    "kelas memakai lampu darurat",
    "listrik tidak padam",
    "kelas tidak memakai lampu darurat",
  ],
  [
    "nilai tryout Dimas naik",
    "Dimas masuk kelas unggulan",
    "nilai tryout Dimas tidak naik",
    "Dimas tidak masuk kelas unggulan",
  ],
];
const kapital = (x: string) => x[0].toUpperCase() + x.slice(1);
const NAMA = ["Ani", "Budi", "Citra", "Dodi", "Eka", "Fajar", "Gita", "Hana"];
const HURUF = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const PU: Gen[] = [
  (r, t) => {
    const a = n(r, 1, 9);
    if (t === 1) {
      const d = n(r, 2, 9);
      const s = [0, 1, 2, 3, 4].map((i) => a + d * i);
      const v = a + d * 5;
      return {
        teks: `Lanjutan barisan ${s.join(", ")}, ... adalah...`,
        benar: `${v}`,
        pengecoh: unik(
          `${v}`,
          [`${v + d}`, `${v - 1}`, `${v + 1}`, `${s[4] + d + 2}`],
          () => `${v + n(r, 2, 9)}`,
        ),
        bahas: `Setiap suku bertambah ${d}. ${s[4]} + ${d} = ${v}.`,
      };
    }
    if (t === 2) {
      const d0 = n(r, 1, 4);
      const k = n(r, 1, 3);
      const s = [a];
      for (let i = 0; i < 5; i++) s.push(s[i] + d0 + k * i);
      const v = s[5];
      return {
        teks: `Lanjutan barisan ${s.slice(0, 5).join(", ")}, ... adalah...`,
        benar: `${v}`,
        pengecoh: unik(
          `${v}`,
          [`${s[4] + d0 + k * 3}`, `${v + k}`, `${v - 1}`, `${v + 2}`],
          () => `${v + n(r, 2, 9)}`,
        ),
        bahas: `Selisihnya ${[0, 1, 2, 3].map((i) => d0 + k * i).join(", ")} (naik ${k}). Selisih berikutnya ${d0 + k * 4}, jadi ${s[4]} + ${d0 + k * 4} = ${v}.`,
      };
    }
    // dua barisan berselang-seling
    const b = n(r, 10, 30);
    const d1 = n(r, 2, 5);
    const d2 = n(r, 1, 4);
    const s = [a, b, a + d1, b - d2, a + 2 * d1, b - 2 * d2];
    const v = a + 3 * d1;
    return {
      teks: `Lanjutan barisan ${s.join(", ")}, ... adalah...`,
      benar: `${v}`,
      pengecoh: unik(
        `${v}`,
        [`${b - 3 * d2}`, `${v + 1}`, `${v - d1}`, `${s[5] + d1}`],
        () => `${v + n(r, 2, 7)}`,
      ),
      bahas: `Ada dua barisan berselang-seling: ${a}, ${a + d1}, ${a + 2 * d1}, ... (naik ${d1}) dan ${b}, ${b - d2}, ${b - 2 * d2}, ... (turun ${d2}). Suku berikutnya milik barisan pertama: ${v}.`,
    };
  },
  (r, t) => {
    const a = n(r, 1, 4);
    const q = r.pick(t === 1 ? [2, 3] : [2, 3, 4]);
    const s = [0, 1, 2, 3].map((i) => a * q ** i);
    const v = a * q ** 4;
    return {
      teks: `Lanjutan barisan ${s.join(", ")}, ... adalah...`,
      benar: `${v}`,
      pengecoh: unik(
        `${v}`,
        [
          `${s[3] + (s[3] - s[2])}`,
          `${v / q + q}`,
          `${v + q}`,
          `${s[3] * (q + 1)}`,
        ],
        () => `${v + n(r, 3, 20)}`,
      ),
      bahas: `Setiap suku dikali ${q}: ${s[3]} × ${q} = ${v}.`,
    };
  },
  (r, t) => {
    const awal = n(r, 0, 4);
    const langkah = t === 1 ? [2, 2, 2, 2, 2] : [1, 2, 3, 4, 5];
    const tambah = t === 1 ? n(r, 2, 4) : 0;
    const pos = [awal];
    for (let i = 0; i < 5; i++)
      pos.push(pos[i] + (t === 1 ? tambah : langkah[i]));
    if (pos[5] >= 26) return PU[2](r, 1);
    const s = pos.slice(0, 5).map((i) => HURUF[i]);
    const v = HURUF[pos[5]];
    const lain = [pos[5] + 1, pos[5] - 1, pos[5] + 2]
      .filter((i) => i >= 0 && i < 26)
      .map((i) => HURUF[i]);
    return {
      teks: `Lanjutan pola huruf ${s.join(", ")}, ... adalah...`,
      benar: v,
      pengecoh: unik(v, lain, () => HURUF[n(r, 0, 25)]),
      bahas: `Urutan abjadnya ${pos
        .slice(0, 5)
        .map((i) => i + 1)
        .join(
          ", ",
        )}. ${t === 1 ? `Selalu bertambah ${tambah}` : "Selisihnya bertambah 1 setiap langkah"}, jadi berikutnya urutan ke-${pos[5] + 1}, yaitu ${v}.`,
    };
  },
  (r) => {
    const orang = r.shuffle([...NAMA]).slice(0, 4); // urutan dari paling tinggi
    const fakta = [0, 1, 2].map((i) =>
      r.chance(0.5)
        ? `${orang[i]} lebih tinggi dari ${orang[i + 1]}`
        : `${orang[i + 1]} lebih pendek dari ${orang[i]}`,
    );
    const tanyaPendek = r.chance(0.5);
    const v = tanyaPendek ? orang[3] : orang[0];
    return {
      teks: `${r.shuffle(fakta).join(". ")}. Siapa yang paling ${tanyaPendek ? "pendek" : "tinggi"}?`,
      benar: v,
      pengecoh: unik(
        v,
        orang.filter((o) => o !== v),
        () => orang[1],
      ),
      bahas: `Urutan dari paling tinggi: ${orang.join(" > ")}.`,
    };
  },
  (r, t) => {
    if (t <= 2) {
      const [A, B, C] = r.pick(BENDA);
      const v = `Ada ${B} yang merupakan ${A}`;
      return {
        teks: `Semua ${A} adalah ${B}. Sebagian ${B} adalah ${C}. Simpulan yang pasti benar adalah...`,
        benar: v,
        pengecoh: [
          `Semua ${B} adalah ${A}`,
          `Sebagian ${A} adalah ${C}`,
          `Semua ${C} adalah ${B}`,
        ],
        bahas: `Karena semua ${A} termasuk ${B}, pasti ada ${B} yang merupakan ${A}. Hubungan ${A} dengan ${C} tidak bisa dipastikan dari premis.`,
      };
    }
    const [P, Q, nP, nQ] = r.pick(SYARAT);
    const jenis = r.pick(["tollens", "ponens", "konsekuen"] as const);
    if (jenis === "tollens")
      return {
        teks: `Jika ${P}, maka ${Q}. Ternyata ${nQ}. Simpulannya...`,
        benar: kapital(nP),
        pengecoh: [kapital(P), kapital(Q), "Tidak dapat disimpulkan"],
        bahas: "Modus tollens: jika P maka Q; bukan Q, maka bukan P.",
      };
    if (jenis === "ponens")
      return {
        teks: `Jika ${P}, maka ${Q}. Ternyata ${P}. Simpulannya...`,
        benar: kapital(Q),
        pengecoh: [kapital(nQ), kapital(nP), "Tidak dapat disimpulkan"],
        bahas: "Modus ponens: jika P maka Q; P terjadi, maka Q terjadi.",
      };
    return {
      teks: `Jika ${P}, maka ${Q}. Ternyata ${Q}. Simpulannya...`,
      benar: "Tidak dapat disimpulkan",
      pengecoh: [kapital(P), kapital(nP), kapital(nQ)],
      bahas:
        'Q bisa terjadi karena sebab lain. Dari "Q terjadi" kita tidak bisa memastikan P (kesalahan menegaskan konsekuen).',
    };
  },
  (r) => {
    // perbandingan kuantitatif P vs Q
    const a = n(r, 2, 9);
    const b = n(r, 2, 9);
    const P = a * a + b * b;
    const Q = (a + b) * (a + b);
    const pilih = r.pick(["jumlah", "persen"] as const);
    if (pilih === "jumlah") {
      return {
        teks: `P = ${a}² + ${b}², Q = (${a} + ${b})². Hubungan P dan Q yang benar adalah...`,
        benar: "P < Q",
        pengecoh: ["P > Q", "P = Q", "Tidak dapat ditentukan"],
        bahas: `P = ${P}, Q = ${Q}. (a + b)² = a² + 2ab + b², selalu lebih besar dari a² + b² untuk a, b positif.`,
      };
    }
    const x = 100 * n(r, 2, 9);
    const p1 = r.pick([20, 25, 40]);
    const PP = (x * p1) / 100;
    const QQ = (p1 * x) / 100;
    return {
      teks: `P = ${p1}% dari ${x}, Q = ${x / 100}% dari ${p1 * 100}. Hubungan P dan Q yang benar adalah...`,
      benar: "P = Q",
      pengecoh: ["P > Q", "P < Q", "Tidak dapat ditentukan"],
      bahas: `P = ${PP}. Q = ${x / 100}/100 × ${p1 * 100} = ${QQ}. Keduanya sama.`,
    };
  },
];

export const GENERATOR: Partial<Record<Subtes, Gen[]>> = { PK, PM, PU };

// Tingkat soal sesuai kemampuan saat ini.
export function tingkatDari(stat: number): number {
  return stat < 200 ? 1 : stat < 290 ? 2 : 3;
}

// Jumlah template generator per subtes (untuk info "bank soal").
export const JUMLAH_TEMPLATE = Object.fromEntries(
  Object.entries(GENERATOR).map(([k, v]) => [k, v!.length]),
);
