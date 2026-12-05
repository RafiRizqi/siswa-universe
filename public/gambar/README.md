# Aset Gambar Siswa Verse

Semua gambar statis diletakkan di bawah `public/gambar/` dan didaftarkan di `src/lib/asetGambar.ts`.

## Struktur Folder
- `tempat/` — 16/16 WebP (`960×536`, teroptimasi) sebagai latar tempat di panggung
- `tokoh/` — 6/6 WebP (`256×256`: `nadia`, `bima`, `buRatna`, `ibu`, `ayah`, `kamu`) dengan fallback SVG bawaan (`Wajah.tsx`)
- `karakter/` — tetap memakai vektor SVG dinamis (`Karakter.tsx`) agar kosmetik seragam, 7 aksesori, jejak wajah, dan 9 pose tetap interaktif
- `ui/` — aset antarmuka tambahan (opsional)
- `public/og-image.png` — kartu pratinjau media sosial berilustrasi (`1200×630`)

## Daftar Nama File `tempat/` (`TempatId`) — 16/16 Terpasang (WebP)
- `kelas.webp` — Ruang kelas
- `perpus.webp` — Perpustakaan
- `kantin.webp` — Kantin
- `bk.webp` — Ruang BK
- `lab.webp` — Lab komputer
- `lapangan.webp` — Lapangan & ekskul
- `rumah.webp` — Rumah
- `bimbel.webp` — Tempat bimbel
- `kafe.webp` — Kafe
- `taman.webp` — Taman kota
- `kerja.webp` — Tempat kerja
- `tokoBuku.webp` — Toko buku
- `pameran.webp` — Pameran kampus
- `klinik.webp` — Klinik
- `lokasiUtbk.webp` — Lokasi UTBK
- `kampung.webp` — Kampung halaman

## Daftar Nama File `tokoh/` (`Pembicara`) — 6/6 Terpasang (WebP)
- `nadia.webp` — Nadia (sahabat sebangku)
- `bima.webp` — Bima (juara umum, rivalmu)
- `buRatna.webp` — Bu Ratna (Guru BK)
- `ibu.webp` — Ibu
- `ayah.webp` — Ayah
- `kamu.webp` — Kamu (protagonis)
