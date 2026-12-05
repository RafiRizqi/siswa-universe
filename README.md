# Siswa Verse (prototipe single-player)

Simulasi kelas 12 SMA Indonesia: jalani 50 minggu, kelola stres, lalu rebut kursi PTN/PTS lewat SNBP, SNBT, Mandiri, dan Seleksi PTS melawan 399 siswa bot dalam satu angkatan.

Stack: React 19 + Vite + Tailwind CSS v4 + TypeScript. PWA (manifest + service worker sederhana).

## Menjalankan

```bash
npm install
npm run dev          # buka http://localhost:5173
npm test             # unit test engine (algoritma penempatan, kursi, determinisme)
npm run build        # build PWA ke dist/
npm run build:artifact  # build satu file HTML ke dist-artifact/
```

## Simulasi balancing

```bash
npm run sim            # semua eksperimen (baseline, variasi K, variasi ukuran angkatan)
npm run sim:baseline   # baseline saja (angkatan 1.000 bot, 4 seed)
npm run playtest       # 9 run otomatis lewat lapisan sesi yang sama dengan UI
```

Hasil tersimpan di `sim/hasil/hasil-*.json` dan `sim/hasil/hasil-semua.txt`. Jalankan ulang setiap kali angka di `src/engine/config.ts` diubah: di sistem peringkat, selisih skor kecil berdampak besar.

## Struktur

```
src/
  App.tsx              Router layar & orkestrasi sesi
  engine/              Logika game murni, tanpa UI (dipakai ulang untuk server & Android nanti)
    config.ts          SEMUA angka balancing (kursi, lantai, K, biaya, stres, dll.)
    types.ts           Definisi tipe inti engine
    kalender.ts        Pemetaan minggu → bulan/bab dan jadwal tryout
    rng.ts             PRNG deterministik
    data/              Data & konten statis (catalog, cerita, ending, perlengkapan, soal, soalGen, tempat)
    simulasi/          Mesin simulasi & aturan (player, season, selection, bots, harian, dinamika, cuaca, modifier)
    __tests__/         Unit test engine
  game/                State & jembatan non-UI (sesi, profil, simpanan, chat, kelas, meta, album, worker, __tests__)
  screens/             Layar utama aplikasi React (Beranda, MainLayar, MulaiLayar, Rapor, Akhir, Menu, dll.)
  components/          Komponen UI & visual bersama (ui, Karakter, Wajah, Panggung, KotaSiswa, sheet, dll.)
  lib/                 Utilitas UI & aset (asetGambar, kartuPng, suara, teks, tips)
sim/                   Skrip simulasi & playtest
  cek/                 Skrip pengecekan/kalibrasi cepat
  hasil/               Output JSON/TXT hasil simulasi
```

## Meta-progresi

- Beranda: Mulai, Lanjutkan, Achievement, Pengaturan, Kredit, Keluar + Profil & Perlengkapan.
- Perlengkapan 4 slot (Buku, Pena, Pensil, Penghapus), tier Biasa–Legendaris, dari gacha (`src/engine/data/perlengkapan.ts`).
- Lencana almamater dari kampus/prodi yang pernah ditembus.
- Profil & permainan tersimpan di localStorage (`src/game/profil.ts`); simpan/lanjutkan memakai seed + riwayat keputusan (`Sesi.pulihkan`).
- `npx tsx sim/perlengkapan.ts` mengukur dampak perlengkapan terhadap peluang tembus PTN.

## Cerita, tryout & ekonomi

- `src/engine/data/cerita.ts`: 12 bab, 25 adegan terjadwal, tokoh Nadia/Bima/Bu Ratna/orang tua, flag & epilog.
- `src/engine/data/soal.ts`: bank soal orisinal + Tryout Akbar bulanan; tambah soal di sini.
- `src/engine/kalender.ts`: pemetaan minggu → bulan/bab dan jadwal tryout.
- Ekonomi: uang jajan − kebutuhan rutin tiap minggu; aksi tak terjangkau dikunci di UI (`proyeksiAnggaran`).

## Anti-monoton & balancing (v4)

- `src/engine/simulasi/dinamika.ts`: kejenuhan per aksi/materi, sinergi aksi, kondisi mingguan, latar keluarga, asal daerah.
- Rapor = nilai harian 40% + PTS 30% + PAS 30% (ujian sekolah menguji pemahaman, bukan hanya tugas).
- Burnout berulang makin lama (2 → 3 → 4 minggu) dan materi terlupa.
- `npx tsx sim/strategi.ts 18` mengukur strategi pemain (monoton, malas, variatif, optimal, fokus rapor).

## Variasi permainan

- `src/engine/simulasi/modifier.ts`: modifier angkatan (dari seed), 6 mode tantangan, kode tantangan teman `SV-<seed>-<karakter>`.
- Gap year: run lanjutan sebagai alumni (tanpa SNBP, membawa 90% kemampuan).
- `src/engine/data/soalGen.ts`: generator soal PU/PK/PM adaptif (3 tingkat); `soal.ts`: bank soal tulisan.
- `src/engine/data/cerita.ts`: adegan terjadwal, rute tokoh, adegan reaktif, adegan gap year, 9 ending.
- `src/game/meta.ts`: kosmetik, gelar, milestone Koleksi Kampus, papan peringkat angkatan.

## Catatan prototipe

- Karakter 2D adalah vektor acuan gaya; ganti dengan aset ilustrator untuk rilis.
- Kartu rapor PNG (canvas) + QR berisi tautan kode tantangan. Peringkat global antarpemain butuh server.
- Nama dan logo kampus: tanggung jawab pemilik proyek sebelum rilis publik.
