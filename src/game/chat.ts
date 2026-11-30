// Grup chat kelas, grup keluarga & notifikasi ponsel. Deterministik per minggu.
// Pesan grup hanya rasa; BALASAN pemain memberi efek kecil (maksimal sekali per grup per minggu).
import {
  bulanRamadan,
  cuacaHari,
  hariDalamMinggu,
  MINGGU_17AN,
  MINGGU_LEBARAN,
  MINGGU_RAMADAN,
  momenMinggu,
  namaKampus,
  Rng,
  type Agen,
} from "../engine";
import type { Sesi } from "./sesi";

export interface Pesan {
  dari: string;
  teks: string;
  warna: string;
  saya?: boolean;
}
export interface Notif {
  judul: string;
  teks: string;
}

export type Grup = "kelas" | "keluarga";

const WARNA = [
  "#2EC4B6",
  "#FF6B57",
  "#6A3FC9",
  "#E8A33D",
  "#3D7BE8",
  "#13183A",
];
const IBU = "#FF6B57";
const AYAH = "#3D7BE8";
const TANTE = "#6A3FC9";
const NADIA = "#2EC4B6";
const BIMA = "#FF6B57";

const OBROLAN = [
  "Ada yang udah ngerjain PR kimia? Nomor 5 aku stuck 😭",
  "Kantin hari ini ada mie ayam lagi, gercep",
  "Besok pakai seragam batik ya, jangan lupa",
  "Siapa yang pinjem catatan biologiku? Balikin dong",
  "Ada yang mau bareng ke toko buku Sabtu?",
  "Kelas kosong jam ke-5, gurunya rapat",
  "Tips: kerjain soal yang gampang dulu baru yang susah. Kata kakakku sih",
  "Udah pada daftar akun SNPMB belum?",
  "Kok aku baca soal literasi berasa baca novel ya",
  "Siapa yang mau belajar bareng di perpus pulang sekolah?",
  "Info: lab komputer bisa dipakai buat latihan UTBK tiap Rabu",
  "Aku baru sadar UTBK tinggal beberapa bulan lagi 🫠",
  "Jangan lupa makan, jangan lupa tidur. Ini pengingat dari ketua kelas",
  "Ada yang punya link tryout gratis yang bagus?",
  "Lapangan basket sore ini kosong, main yuk",
];

// Pesan khusus dari teman asli yang dimasukkan pemain.
const OBROLAN_TEMAN = [
  "{saya} kamu udah sampai bab berapa? Aku masih ketinggalan 😭",
  "Besok bareng ke sekolah ya {saya}",
  "Siapa yang mau taruhan nilai tryout? Yang kalah traktir es teh 😤",
  "{saya}, catatanmu boleh aku foto? Tulisanmu paling rapi",
  "Aku tadi ketiduran pas belajar, bangun-bangun buku nempel di pipi",
  "Kalau kita satu kampus nanti, ngekos bareng ya 🥹",
  "{saya} jangan begadang terus, matamu kayak panda",
];

function namaDepan(n: string) {
  return n.split(" ")[0];
}

function hashTeks(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Pesan grup kelas sebelum balasan pemain.
function chatDasar(sesi: Sesi, minggu: number): Pesan[] {
  const rng = new Rng((sesi.seed * 31 + minggu * 977) >>> 0);
  const teman = sesi.angkatan.agen
    .filter((a) => a !== sesi.manusia)
    .slice(0, 40);
  const nama = (i: number) => namaDepan(teman[i % teman.length].pemain.nama);
  const out: Pesan[] = [];
  const kirim = (dari: string, teks: string, warna = rng.pick(WARNA)) =>
    out.push({ dari, teks, warna });
  const cfg = sesi.cfg;
  const momen = momenMinggu(minggu);

  if (momen) kirim("Ketua Kelas", `📌 ${momen.nama}: ${momen.ket}`, "#13183A");
  if (cfg.mingguTryout.includes(minggu + 1))
    kirim(
      nama(rng.int(0, 39)),
      "Minggu depan Tryout Akbar! Siapa yang udah siap? 😬",
    );
  if (minggu + 1 === cfg.mingguPTS || minggu + 1 === cfg.mingguPAS)
    kirim(
      "Ketua Kelas",
      `Minggu depan ${minggu + 1 === cfg.mingguPTS ? "PTS" : "PAS"}. Nilainya masuk rapor 30%, jangan cuma ngandelin tugas!`,
      "#13183A",
    );
  if (minggu + 1 === cfg.mingguTKA)
    kirim("Nadia", "TKA minggu depan… doain aku ya 🙏", NADIA);
  if (minggu + 2 === cfg.mingguUTBK)
    kirim(
      "Bima",
      "Dua minggu lagi UTBK. Jangan begadang terus, otak butuh tidur. (iya ini gue yang ngomong)",
      BIMA,
    );

  // pengumuman hasil seleksi memakai data angkatanmu sendiri (teman asli didahulukan)
  const jalur = jalurMinggu(sesi, minggu);
  if (jalur) {
    const asli = new Set(sesi.temanAsli);
    const lolos = sesi.angkatan.agen
      .filter(
        (a) =>
          a !== sesi.manusia &&
          a.hasil.some((h) => h.jalur === jalur && h.diterima),
      )
      .sort((a, b) => Number(asli.has(b)) - Number(asli.has(a)))
      .slice(0, 3);
    for (const a of lolos) {
      const h = a.hasil.find((x) => x.jalur === jalur && x.diterima)!;
      const k = sesi.kat.kampusById.get(
        sesi.kat.prodiById.get(h.prodiId!)!.kampusId,
      )!;
      kirim(
        namaDepan(a.pemain.nama),
        `ALHAMDULILLAH LOLOS ${jalur} ${namaKampus(k.nama).toUpperCase()}!!! 😭🎉`,
      );
    }
    if (lolos.length)
      kirim(
        "Ketua Kelas",
        "Selamat buat yang lolos! Yang belum, masih ada jalur berikutnya. Kita saling dukung ya 🤝",
        "#13183A",
      );
  }

  // kalender Indonesia
  if (minggu === MINGGU_17AN)
    kirim(
      "Ketua Kelas",
      "Yang mau ikut balap karung & panjat pinang daftar ke aku ya! 🇮🇩",
      "#13183A",
    );
  if (bulanRamadan(minggu))
    kirim(
      nama(minggu * 7 + 3),
      minggu === MINGGU_RAMADAN[0]
        ? "Selamat menunaikan ibadah puasa semuanya 🙏 Bukber kelas kapan nih?"
        : "Ngabuburit di taman kota yuk, sambil cari takjil 🍹",
    );
  if (minggu === MINGGU_LEBARAN)
    kirim(
      "Ketua Kelas",
      "Mohon maaf lahir dan batin, teman-teman 🙏✨",
      "#13183A",
    );

  // cuaca minggu itu (sistem harian)
  const hariMain = hariDalamMinggu(sesi.mode, minggu, cfg);
  const cuaca = Array.from({ length: hariMain }, (_, i) =>
    cuacaHari(sesi.seed, minggu, i),
  );
  if (cuaca.some((c) => c.hujan))
    kirim(
      nama(rng.int(0, 39)),
      rng.pick([
        "Hujan deres banget, jalan depan sekolah banjir 🌧️",
        "Taman kota tutup gara-gara hujan, gagal jogging deh",
        "Siapa yang bawa payung lebih? 🥲",
      ]),
    );
  if (cuaca.some((c) => c.matiLampu))
    kirim(
      nama(rng.int(0, 39)),
      rng.pick([
        "MATI LAMPU PAS MAU BELAJAR 😭",
        "Belajar pakai senter HP, berasa uji nyali",
        "Listrik padam, ada yang punya powerbank?",
      ]),
    );
  // reaksi tryout angkatan
  if (cfg.mingguTryout.includes(minggu))
    kirim(
      nama(rng.int(0, 39)),
      rng.pick([
        "Tryout tadi soal PK-nya sadis banget",
        "Literasi Inggrisnya panjang banget, mataku 🥲",
        "Aku nebak 3 soal terakhir, doakan",
        "Yang bikin soal PU pasti lagi patah hati",
      ]),
    );

  const banyak = rng.int(1, 3);
  for (let i = 0; i < banyak; i++)
    kirim(nama(rng.int(0, 39)), rng.pick(OBROLAN));

  // teman asli lebih sering muncul (pakai rng terpisah agar pesan lain tidak bergeser)
  const asli = sesi.temanAsli;
  if (asli.length) {
    const r2 = new Rng(hashTeks(`temanAsli|${sesi.seed}|${minggu}`));
    if (r2.chance(0.6)) {
      const a = r2.pick(asli);
      out.push({
        dari: namaDepan(a.pemain.nama),
        teks: r2
          .pick(OBROLAN_TEMAN)
          .replaceAll("{saya}", namaDepan(sesi.pemain.nama)),
        warna: WARNA[hashTeks(a.pemain.nama) % WARNA.length],
      });
    }
  }
  return out;
}

function jalurMinggu(sesi: Sesi, minggu: number) {
  const cfg = sesi.cfg;
  return minggu === cfg.mingguSNBP
    ? "SNBP"
    : minggu === cfg.mingguSNBT
      ? "SNBT"
      : minggu === cfg.mingguMandiri
        ? "Mandiri"
        : null;
}

export function notifMinggu(sesi: Sesi, minggu: number): Notif[] {
  const cfg = sesi.cfg;
  const out: Notif[] = [];
  if (minggu === 1)
    out.push({
      judul: "Info Sekolah",
      teks: "Selamat datang di kelas XII. Jadwal Tryout Akbar dan ujian sekolah sudah ditempel di mading.",
    });
  if (minggu === cfg.mingguRapor)
    out.push({
      judul: "Info Sekolah",
      teks: "Rapor semester 5 dikunci minggu ini. Daftar siswa eligible SNBP diumumkan sebentar lagi.",
    });
  if (minggu === cfg.mingguSNBP - 6)
    out.push({
      judul: "SNPMB",
      teks: "Pendaftaran SNBP dibuka untuk siswa eligible. Pastikan prodi pilihanmu cermat.",
    });
  if (minggu === cfg.mingguUTBK - 3)
    out.push({
      judul: "SNPMB",
      teks: "Kartu peserta UTBK sudah bisa dicetak. Cek lokasi tesmu!",
    });
  if (sesi.pemain.flags.kipk && minggu === 35)
    out.push({
      judul: "KIP Kuliah",
      teks: "Status KIP Kuliah kamu: terverifikasi.",
    });
  return out;
}

// Grup keluarga: Ibu, Ayah, om/tante, dan "kata tetangga".
const BROADCAST = [
  "[Diteruskan] 7 makanan penambah daya ingat: tempe, telur, pisang, ikan... jangan lupa minum air putih 8 gelas 💧",
  "[Diteruskan] Tips belajar ala juara olimpiade: tidur cukup, jangan begadang, sarapan dulu!",
  "[Diteruskan] Doa sebelum belajar biar ilmunya nempel 🤲",
  "[Diteruskan] PENTING!! Katanya UTBK tahun ini soalnya beda. (belum tentu benar ya, cuma nerusin)",
  "[Diteruskan] Jangan main HP sambil makan, nanti otaknya lelah. Kata dokter di grup sebelah",
];

function keluargaDasar(sesi: Sesi, minggu: number): Pesan[] {
  const rng = new Rng((sesi.seed * 53 + minggu * 1201) >>> 0);
  const p = sesi.pemain;
  const nama = namaDepan(p.nama);
  const out: Pesan[] = [];
  const kirim = (dari: string, teks: string, warna: string) =>
    out.push({ dari, teks, warna });
  const r = sesi.riwayat.find((x) => x.minggu === minggu);
  const t = p.tryout.find((x) => x.minggu === minggu);
  if (t) {
    if (t.benar >= 4)
      kirim(
        "Ibu",
        `${nama} tryout-nya ${t.benar}/${t.total} benar?! Ibu pamer ke grup arisan ya 😆`,
        IBU,
      );
    else if (t.benar <= 2)
      kirim(
        "Ibu",
        `Anaknya Bu Tini tryout-nya bagus lho katanya… ${nama} semangat ya, Ibu doakan 🤲`,
        IBU,
      );
    else
      kirim(
        "Ayah",
        "Tryout kemarin gimana? Yang penting belajar dari yang salah.",
        AYAH,
      );
  }
  if (r && r.stres > 75)
    kirim(
      "Ayah",
      `${nama}, jangan dipaksa terus. Istirahat itu juga bagian dari belajar.`,
      AYAH,
    );
  if (r && r.uang < 30_000)
    kirim(
      "Ibu",
      "Uang jajannya hemat-hemat ya Nak, akhir bulan Ibu juga lagi ngepas 🙏",
      IBU,
    );
  // krisis keluarga (adegan cerita) dan kabar lanjutannya
  const k = p.krisis;
  if (k) {
    const d = minggu - k.minggu;
    if (k.jenis === "phk") {
      if (d === 0) {
        kirim(
          "Ayah",
          "Maaf ya Nak, Ayah lagi cari kerja baru. Kamu tetap fokus belajar, urusan ini biar Ayah yang pikirkan.",
          AYAH,
        );
        kirim(
          "Ibu",
          "Mulai minggu ini kita masak di rumah saja ya, lebih hemat 🙏",
          IBU,
        );
      }
      if (d === 2)
        kirim(
          "Tante Rini",
          "Tante dengar kabar Ayahmu. Kalau perlu apa-apa bilang Tante ya ❤️",
          TANTE,
        );
      if (d === 5)
        kirim(
          "Ayah",
          "Alhamdulillah, Ayah dapat kerja lagi walau gajinya belum seperti dulu. Doakan ya.",
          AYAH,
        );
    } else if (k.jenis === "usaha") {
      if (d === 0)
        kirim(
          "Ibu",
          "Warung sepi lagi hari ini… tapi Ibu tetap buka. Rezeki nggak akan tertukar.",
          IBU,
        );
      if (d === 3)
        kirim(
          "Ibu",
          "Alhamdulillah hari ini lumayan ramai. Ada yang beli banyak buat arisan 😆",
          IBU,
        );
    } else {
      if (d === 0)
        kirim(
          "Ibu",
          "Adik masih di rumah sakit, trombositnya mulai naik. Doakan ya 🤲",
          IBU,
        );
      if (d === 1)
        kirim(
          "Ayah",
          "Adik sudah boleh pulang! Terima kasih sudah sabar ya Nak ❤️",
          AYAH,
        );
    }
  }
  if (bulanRamadan(minggu) && p.flags.puasa)
    kirim(
      "Ibu",
      minggu === MINGGU_RAMADAN[0]
        ? `${nama}, sahur jam 3 ya. Ibu bangunkan, jangan diulang-ulang alarmnya 😄`
        : "Buka puasa hari ini Ibu masak kolak 🍲",
      IBU,
    );
  if (minggu === 35)
    kirim(
      "Tante Rini",
      `${nama} kapan kuliah? Mau ambil apa? Kedokteran aja biar nanti bisa periksa Tante 😄`,
      TANTE,
    );
  if (minggu === 24)
    kirim(
      "Om Budi",
      "Libur semester jangan cuma rebahan ya. Om dulu libur tetap ke perpustakaan (katanya).",
      TANTE,
    );
  for (const h of sesi.manusia.hasil.filter(
    (x) =>
      (x.jalur === "SNBP" && minggu === sesi.cfg.mingguSNBP) ||
      (x.jalur === "SNBT" && minggu === sesi.cfg.mingguSNBT) ||
      ((x.jalur === "Mandiri" || x.jalur === "PTS") &&
        minggu === sesi.cfg.mingguMandiri),
  )) {
    if (h.diterima)
      kirim(
        "Ibu",
        `MasyaAllah ${nama} keterima ${h.jalur}!!! Ibu nangis 😭❤️ Ayah langsung beli martabak`,
        IBU,
      );
    else
      kirim(
        "Ayah",
        `Belum rezeki di ${h.jalur}, Nak. Ayah bangga kamu sudah berjuang. Masih ada jalan.`,
        AYAH,
      );
  }
  if (rng.chance(0.35)) {
    const ibu = rng.chance(0.6);
    kirim(ibu ? "Ibu" : "Tante Rini", rng.pick(BROADCAST), ibu ? IBU : TANTE);
  }
  if (!out.length && rng.chance(0.4))
    kirim(
      "Ayah",
      rng.pick([
        "Sudah makan?",
        "Jangan lupa salat dan istirahat.",
        "Nanti pulang hati-hati, hujan.",
        "Ayah transfer pulsa ya.",
      ]),
      AYAH,
    );
  return out;
}

// ---------------------------------------------------------------- balasan pemain

export interface EfekBalas {
  relTeman?: number;
  relKeluarga?: number;
  motivasi?: number;
  stres?: number;
  nadia?: number;
}
export interface OpsiBalas {
  teks: string;
  efek: EfekBalas;
  tanggapan: Pesan[];
}

export function ketEfekBalas(e: EfekBalas): string {
  const bagian: string[] = [];
  const f = (label: string, v?: number) => {
    if (v) bagian.push(`${label} ${v > 0 ? "+" : "−"}${Math.abs(v)}`);
  };
  f("Teman", e.relTeman);
  f("Keluarga", e.relKeluarga);
  f("Motivasi", e.motivasi);
  f("Stres", e.stres);
  f("Nadia", e.nadia);
  return bagian.join(" · ");
}

function penanggapKelas(sesi: Sesi, minggu: number, i: number): Pesan {
  const asli = sesi.temanAsli;
  const h = hashTeks(`tanggap|${sesi.seed}|${minggu}|${i}`);
  let a: Agen;
  if (asli.length) a = asli[h % asli.length];
  else {
    const teman = sesi.angkatan.agen
      .filter((x) => x !== sesi.manusia)
      .slice(0, 40);
    a = teman[h % teman.length];
  }
  return {
    dari: namaDepan(a.pemain.nama),
    teks: "",
    warna: WARNA[hashTeks(a.pemain.nama) % WARNA.length],
  };
}

export function opsiBalas(sesi: Sesi, g: Grup, minggu: number): OpsiBalas[] {
  const saya = namaDepan(sesi.pemain.nama);
  if (g === "kelas") {
    const dasar = chatDasar(sesi, minggu);
    const t = (i: number, teks: string): Pesan => ({
      ...penanggapKelas(sesi, minggu, i),
      teks,
    });
    const ada = (kata: string) =>
      dasar.some((m) => m.teks.toLowerCase().includes(kata));
    const opsi: OpsiBalas[] = [
      {
        teks: "Semangat semua! Kita pasti bisa 💪",
        efek: { relTeman: 2, motivasi: 1 },
        tanggapan: [t(0, `Makasih ${saya}! Semangat juga 🔥`)],
      },
      {
        teks: "Ada yang mau belajar bareng besok?",
        efek: { relTeman: 2, nadia: 1 },
        tanggapan: [
          t(1, "Aku ikut!! Di perpus ya"),
          {
            dari: "Nadia",
            teks: "Ikut dong, aku bawa camilan 🍪",
            warna: NADIA,
          },
        ],
      },
    ];
    if (jalurMinggu(sesi, minggu))
      opsi.push({
        teks: "Selamat yang lolos! Yang belum, kita lanjut bareng 🤝",
        efek: { relTeman: 3, stres: -1 },
        tanggapan: [t(2, `${saya} baik banget 🥹 makasih`)],
      });
    else if (ada("tryout") || ada("soal"))
      opsi.push({
        teks: "Sama, aku juga ngeblank 😭",
        efek: { stres: -2, relTeman: 1 },
        tanggapan: [t(2, "Syukurlah bukan cuma aku 😭😭")],
      });
    else
      opsi.push({
        teks: "😂😂😂",
        efek: { stres: -2 },
        tanggapan: [t(2, "Kok ketawa doang 😤")],
      });
    return opsi;
  }
  const dasar = keluargaDasar(sesi, minggu);
  const broadcast = dasar.some((m) => m.teks.startsWith("[Diteruskan]"));
  const krisis = sesi.pemain.krisis;
  const opsi: OpsiBalas[] = [];
  if (krisis && minggu - krisis.minggu >= 0 && minggu - krisis.minggu <= 2)
    opsi.push({
      teks: "Aku di sini, Bu, Yah. Kita hadapi bareng ❤️",
      efek: { relKeluarga: 4, motivasi: 2 },
      tanggapan: [
        {
          dari: "Ibu",
          teks: `Ibu bersyukur punya kamu, ${saya} 🥹`,
          warna: IBU,
        },
      ],
    });
  opsi.push({
    teks: "Makasih Bu, Yah 🙏",
    efek: { relKeluarga: 2 },
    tanggapan: [{ dari: "Ibu", teks: "Sama-sama sayang ❤️", warna: IBU }],
  });
  if (broadcast && opsi.length < 3)
    opsi.push({
      teks: "Bu, itu hoaks lho 😅",
      efek: { stres: -1, relKeluarga: 1 },
      tanggapan: [
        {
          dari: "Ibu",
          teks: "Oh iya ya? Ibu hapus deh 🙈",
          warna: IBU,
        },
        { dari: "Om Budi", teks: "Wkwkwk", warna: TANTE },
      ],
    });
  if (opsi.length < 3)
    opsi.push({
      teks: "Doain ya, aku lagi berjuang 🤲",
      efek: { motivasi: 2, relKeluarga: 1 },
      tanggapan: [
        {
          dari: "Ayah",
          teks: "Selalu, Nak. Ayah doakan tiap hari.",
          warna: AYAH,
        },
      ],
    });
  if (opsi.length < 3)
    opsi.push({
      teks: "Aku lagi capek banget…",
      efek: { stres: -3, relKeluarga: 1 },
      tanggapan: [
        {
          dari: "Ayah",
          teks: "Istirahat dulu. Nanti malam Ayah belikan martabak.",
          warna: AYAH,
        },
      ],
    });
  return opsi.slice(0, 3);
}

function denganBalasan(
  sesi: Sesi,
  g: Grup,
  minggu: number,
  dasar: Pesan[],
): Pesan[] {
  const i = sesi.balasanDi(g, minggu);
  if (i === undefined) return dasar;
  const o = opsiBalas(sesi, g, minggu)[i];
  if (!o) return dasar;
  return [
    ...dasar,
    {
      dari: namaDepan(sesi.pemain.nama),
      teks: o.teks,
      warna: "#075E54",
      saya: true,
    },
    ...o.tanggapan,
  ];
}

export function chatMinggu(sesi: Sesi, minggu: number): Pesan[] {
  return denganBalasan(sesi, "kelas", minggu, chatDasar(sesi, minggu));
}
export function keluargaMinggu(sesi: Sesi, minggu: number): Pesan[] {
  return denganBalasan(sesi, "keluarga", minggu, keluargaDasar(sesi, minggu));
}
