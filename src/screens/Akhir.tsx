import { useMemo, useState } from "react";
import { epilog, namaKampus, TOKOH } from "../engine";
import { Avatar } from "../components/Wajah";
import { Ikon } from "../components/Ikon";
import { Karakter } from "../components/Karakter";
import { peringkatAngkatan } from "../game/meta";
import { reuni } from "../game/reuni";
import { ALBUM } from "../game/album";
import { RaporBelajar } from "../components/RaporBelajar";
import { Polaroid } from "./AlbumLayar";
import { buatKodeHasil, hasilDariSesi, salinTeks } from "../game/kelas";
import { ACHIEVEMENT, type HadiahRun } from "../game/profil";
import type { Sesi } from "../game/sesi";
import { bulat, NAMA_JALUR } from "../lib/teks";
import { GrafikGaris } from "../components/ui";

export function Akhir({
  sesi,
  hadiah,
  tiket,
  bisaGapYear,
  gaya,
  onUlang,
  onLihatRapor,
  onGacha,
  onBeranda,
  onGapYear,
}: {
  sesi: Sesi;
  hadiah: HadiahRun | null;
  tiket: number;
  bisaGapYear: boolean;
  gaya: { seragam?: string[]; aksesori?: string };
  onUlang: () => void;
  onLihatRapor: () => void;
  onGacha: () => void;
  onBeranda: () => void;
  onGapYear: () => void;
}) {
  const [semuaPeringkat, setSemuaPeringkat] = useState(false);
  const [disalin, setDisalin] = useState<string | null>(null);
  const hasilKelas = useMemo(() => hasilDariSesi(sesi), [sesi]);
  const kodeHasil = hasilKelas ? buatKodeHasil(hasilKelas) : null;
  const a = sesi.manusia;
  const akhir = a.akhir;
  const lolos = !!akhir?.diterima;
  const n = akhir?.prodiId ? sesi.namaProdi(akhir.prodiId) : null;
  const semua = sesi.angkatan.agen;
  const diterima = semua.filter((x) => x.akhir?.diterima);
  const ptn = diterima.filter(
    (x) =>
      sesi.kat.kampusById.get(
        sesi.kat.prodiById.get(x.akhir!.prodiId!)!.kampusId,
      )!.jenis === "PTN",
  );
  const peringkat = useMemo(() => peringkatAngkatan(sesi), [sesi]);
  const posisi = peringkat.findIndex((r) => r.manusia) + 1;
  const r = sesi.riwayat;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-10 pt-6">
      <header className="flex items-center justify-between">
        <span className="rounded-full bg-navy px-3 py-1.5 font-display font-extrabold tracking-widest text-kuning">
          SISWA VERSE
        </span>
        <span className="chip bg-white">
          {sesi.opsi.gapYear ? "Gap year selesai" : "Kelas 12 selesai"}
        </span>
      </header>
      <section className="flex items-end gap-2">
        <div className="anim-bob shrink-0">
          <Karakter
            pose={lolos ? "senang" : "semangat"}
            seragam={gaya.seragam}
            aksesori={gaya.aksesori}
            className="h-40 w-32"
          />
        </div>
        <div className="kartu mb-4 p-4">
          <p className="font-display text-2xl font-extrabold leading-tight">
            {lolos && n
              ? `Kuliah di ${namaKampus(n.kampus)}`
              : "Belum dapat kursi tahun ini"}
          </p>
          <p className="text-sm font-semibold text-redup">
            {lolos && n
              ? `${n.prodi} · lewat ${NAMA_JALUR[akhir!.jalur]}`
              : "Kamu bisa mencoba lagi lewat gap year."}
          </p>
        </div>
      </section>

      {hadiah && (
        <section
          className="kartu anim-pop bg-ungu p-4 text-white"
          aria-labelledby="judul-ending"
        >
          <p className="text-xs font-extrabold tracking-[0.25em] text-kuning-muda">
            ENDING{hadiah.endingBaru ? " BARU" : ""}
          </p>
          <h2
            id="judul-ending"
            className="font-display text-3xl font-extrabold leading-tight"
          >
            {hadiah.ending.judul}
          </h2>
          <p className="mt-1 text-sm font-semibold text-white/90">
            {hadiah.ending.ket}
          </p>
          {hadiah.gelar.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {hadiah.gelar.map((g) => (
                <span
                  key={g.id}
                  className={`chip ${hadiah.gelarBaru.includes(g.id) ? "bg-kuning text-navy" : "border-white bg-white/10 text-white"}`}
                  title={g.ket}
                >
                  ★ {g.nama}
                  {hadiah.gelarBaru.includes(g.id) ? " · baru" : ""}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {hadiah?.tantangan && (
        <section
          className={`kartu p-4 ${hadiah.tantangan.berhasil ? "bg-tosca-muda" : "bg-koral-muda"}`}
        >
          <p className="text-xs font-extrabold tracking-wider text-redup">
            MODE TANTANGAN
          </p>
          <p className="font-display text-xl font-extrabold">
            {hadiah.tantangan.nama}:{" "}
            {hadiah.tantangan.berhasil ? "BERHASIL" : "belum berhasil"}
          </p>
          <p className="text-sm font-semibold">
            Target: {hadiah.tantangan.target}
          </p>
          {hadiah.tantangan.tiket > 0 && (
            <p className="mt-1 text-sm font-extrabold">
              +{hadiah.tantangan.tiket} tiket (pertama kali berhasil)
            </p>
          )}
        </section>
      )}

      {hadiah && (
        <section
          className="kartu anim-pop bg-navy p-4 text-white"
          aria-labelledby="judul-hadiah"
        >
          <h2
            id="judul-hadiah"
            className="flex items-center gap-2 font-display text-xl font-extrabold text-kuning"
          >
            <Ikon nama="tiket" /> +{hadiah.tiket} tiket gacha
          </h2>
          <ul className="mt-2 flex flex-col gap-1 text-sm font-semibold">
            <li>+{hadiah.dariHasil} dari hasil seleksi</li>
            {hadiah.achievementBaru.map((id) => {
              const ach = ACHIEVEMENT.find((x) => x.id === id);
              return (
                <li key={id}>
                  +1 achievement{ach?.rahasia ? " rahasia" : ""}: {ach?.nama}
                </li>
              );
            })}
            {hadiah.lencanaBaru && (
              <li>Lencana almamater baru terbuka di Profil</li>
            )}
          </ul>
        </section>
      )}

      {hadiah && hadiah.fotoBaru.length > 0 && (
        <section className="kartu p-4" aria-labelledby="judul-foto">
          <h2 id="judul-foto" className="font-display text-lg font-extrabold">
            📸 {hadiah.fotoBaru.length} foto baru di Album SMA
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {ALBUM.filter((f) => hadiah.fotoBaru.includes(f.id)).map((f, i) => (
              <Polaroid
                key={f.id}
                foto={f}
                terbuka
                miring={i % 2 ? 1.5 : -1.5}
                gaya={gaya}
              />
            ))}
          </div>
        </section>
      )}

      {kodeHasil && sesi.opsi.kelas && (
        <section
          className="kartu border-ungu bg-ungu-muda p-4"
          aria-labelledby="judul-kelas"
        >
          <h2 id="judul-kelas" className="font-display text-lg font-extrabold">
            Kirim hasilmu ke guru kelas {sesi.opsi.kelas.nama}
          </h2>
          <p className="mt-1 text-sm font-semibold text-redup">
            Salin kode hasil, lalu kirim ke gurumu lewat chat. Gurumu
            menempelkan kode ini di Mode Kelas untuk merekap seluruh kelas.
          </p>
          <p className="mt-2 break-all rounded-xl bg-white p-2 font-mono text-[11px] font-bold">
            {kodeHasil}
          </p>
          <button
            type="button"
            className="tombol mt-2 w-full"
            onClick={async () =>
              setDisalin(
                (await salinTeks(
                  `Hasil Siswa Verse ${sesi.pemain.nama} (kelas ${sesi.opsi.kelas!.nama}): ${kodeHasil}`,
                ))
                  ? "Kode hasil tersalin. Tempel di chat ke gurumu."
                  : "Tidak bisa menyalin otomatis. Tekan lama kode di atas untuk menyalin.",
              )
            }
          >
            Salin kode hasil
          </button>
          {disalin && (
            <p className="mt-2 text-sm font-bold" role="status">
              {disalin}
            </p>
          )}
        </section>
      )}

      <RaporBelajar sesi={sesi} />

      {sesi.opsi.kapsul && (
        <section className="kartu p-4" aria-labelledby="judul-kapsul-akhir">
          <p
            id="judul-kapsul-akhir"
            className="text-xs font-extrabold tracking-wider text-koral"
          >
            💌 KAPSUL WAKTU
          </p>
          <blockquote className="mt-1 border-l-4 border-kuning pl-3 font-display text-lg font-extrabold leading-snug">
            “{sesi.opsi.kapsul}”
          </blockquote>
          <p className="mt-2 text-sm font-semibold text-redup">
            Ditulis oleh {sesi.pemain.nama.split(" ")[0]} di minggu{" "}
            {sesi.mingguMulai}, dibuka di akhir perjalanan.
          </p>
        </section>
      )}

      <section
        className="kartu bg-kuning-muda p-4"
        aria-labelledby="judul-epilog"
      >
        <h2 id="judul-epilog" className="font-display text-lg font-extrabold">
          Epilog
        </h2>
        <ol className="mt-2 flex flex-col gap-3">
          {epilog(
            sesi.pemain,
            lolos && n
              ? { kampus: namaKampus(n.kampus), prodi: n.prodi }
              : null,
          ).map((b, i) =>
            b.siapa === "narasi" ? (
              <li key={i} className="text-sm font-semibold italic">
                {b.teks}
              </li>
            ) : (
              <li key={i} className="flex items-start gap-2">
                <Avatar siapa={b.siapa} kecil />
                <p className="rounded-2xl rounded-tl-sm border-[3px] border-navy bg-white p-3 text-sm font-semibold">
                  <span className="block text-xs font-extrabold">
                    {TOKOH[b.siapa].nama}
                  </span>
                  {b.teks}
                </p>
              </li>
            ),
          )}
        </ol>
      </section>

      <section
        className="kartu overflow-hidden p-0"
        aria-labelledby="judul-reuni"
      >
        <div className="bg-navy px-4 py-3 text-white">
          <p className="text-xs font-extrabold tracking-[0.25em] text-kuning">
            📸 5 TAHUN KEMUDIAN
          </p>
          <h2 id="judul-reuni" className="font-display text-xl font-extrabold">
            Reuni angkatan
          </h2>
        </div>
        <ul className="flex flex-col divide-y-2 divide-navy/10">
          {reuni(sesi).map((b, i) => (
            <li key={i} className="flex items-start gap-3 px-4 py-3">
              {b.tokoh ? (
                <Avatar siapa={b.tokoh} kecil />
              ) : (
                <span
                  className="grid size-9 shrink-0 place-items-center rounded-full border-[3px] border-navy bg-kuning-muda text-lg"
                  aria-hidden
                >
                  {b.ikon}
                </span>
              )}
              <p className="text-sm font-semibold leading-snug">
                <span className="block text-xs font-extrabold">
                  {b.nama}{" "}
                  <span className="font-bold text-redup">· {b.peran}</span>
                </span>
                {b.teks}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {r.length > 3 && (
        <section className="kartu p-4" aria-labelledby="judul-kilas">
          <h2 id="judul-kilas" className="font-display text-lg font-extrabold">
            Kilas balik setahun
          </h2>
          <GrafikGaris
            label="Grafik perjalanan stat selama setahun"
            seri={[
              {
                nama: "Kemampuan",
                warna: "#13183A",
                data: r.map((x) => x.rata),
              },
              {
                nama: "Stres",
                warna: "#FF6B57",
                data: r.map((x) => x.stres),
                skala: [0, 100],
              },
              {
                nama: "Motivasi",
                warna: "#6A3FC9",
                data: r.map((x) => x.motivasi),
                skala: [0, 100],
              },
            ]}
          />
          <ol className="mt-3 flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-1">
            {sesi.momenPenting.map((m, i) => (
              <li
                key={i}
                className={`flex gap-2 rounded-xl px-3 py-1.5 text-sm ${m.jenis === "baik" ? "bg-tosca-muda" : m.jenis === "buruk" ? "bg-koral-muda" : "bg-abu"}`}
              >
                <span className="w-10 shrink-0 font-extrabold tabular-nums">
                  M{m.minggu}
                </span>
                <span className="font-semibold">{m.teks}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="kartu p-4" aria-labelledby="judul-perjalanan">
        <h2
          id="judul-perjalanan"
          className="font-display text-lg font-extrabold"
        >
          Perjalanan seleksimu
        </h2>
        <ul className="mt-2 flex flex-col gap-2">
          {a.hasil.length === 0 && (
            <li className="text-sm font-bold">
              Kamu tidak mendaftar di jalur mana pun.
            </li>
          )}
          {a.hasil.map((h, i) => {
            const pid = h.prodiId ?? h.pilihanTerdekat;
            const nm = pid ? sesi.namaProdi(pid) : null;
            return (
              <li
                key={i}
                className={`rounded-xl border-2 border-navy p-3 text-sm ${h.diterima ? "bg-tosca-muda" : "bg-koral-muda"}`}
              >
                <span className="font-extrabold">
                  {NAMA_JALUR[h.jalur]}:{" "}
                  {h.diterima ? "Diterima" : "Tidak diterima"}
                </span>
                {nm && (
                  <span className="block font-semibold">
                    {h.diterima ? "" : "Paling dekat: "}
                    {namaKampus(nm.kampus)} · {nm.prodi}
                    {h.diterima && h.pilihanKe
                      ? ` · pilihan ke-${h.pilihanKe}`
                      : ""}
                    {h.peringkatPendaftar
                      ? ` · peringkat #${h.peringkatPendaftar} dari ${h.jumlahPeminat}`
                      : ""}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="kartu p-4" aria-labelledby="judul-peringkat">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="judul-peringkat"
            className="font-display text-lg font-extrabold"
          >
            Papan peringkat angkatan
          </h2>
          <span className="chip bg-kuning">
            Kamu #{posisi}/{peringkat.length}
          </span>
        </div>
        <p className="text-xs font-semibold text-redup">
          Urut kampus tertinggi yang ditembus, lalu total skor UTBK. Peringkat
          global antarpemain butuh mode online.
        </p>
        <ol className="mt-2 flex flex-col gap-1">
          {(semuaPeringkat ? peringkat : peringkat.slice(0, 10)).map((x, i) => (
            <li
              key={x.id}
              className={`grid grid-cols-[2.25rem_1fr_auto] items-center gap-2 rounded-xl px-2 py-1.5 text-sm ${x.manusia ? "border-2 border-navy bg-kuning font-extrabold" : x.teman ? "border-2 border-tosca bg-tosca-muda" : i % 2 ? "bg-abu" : ""}`}
            >
              <span className="font-display font-extrabold tabular-nums">
                #{i + 1}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-bold">
                  {x.manusia
                    ? `${x.nama} (kamu)`
                    : x.teman
                      ? `${x.nama} (temanmu)`
                      : x.nama}
                </span>
                <span className="block truncate text-xs font-semibold text-redup">
                  {x.hasil}
                </span>
              </span>
              <span className="text-xs font-bold tabular-nums">
                {x.utbk ? bulat(x.utbk) : "SNBP"}
              </span>
            </li>
          ))}
          {!semuaPeringkat &&
            peringkat.map((x, i) =>
              i >= 10 && (x.teman || x.manusia) ? (
                <li
                  key={x.id}
                  className={`grid grid-cols-[2.25rem_1fr_auto] items-center gap-2 rounded-xl border-2 px-2 py-1.5 text-sm ${x.manusia ? "border-navy bg-kuning font-extrabold" : "border-tosca bg-tosca-muda"}`}
                >
                  <span className="font-display font-extrabold tabular-nums">
                    #{i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-bold">
                      {x.nama} {x.manusia ? "(kamu)" : "(temanmu)"}
                    </span>
                    <span className="block truncate text-xs font-semibold text-redup">
                      {x.hasil}
                    </span>
                  </span>
                  <span className="text-xs font-bold tabular-nums">
                    {x.utbk ? bulat(x.utbk) : "SNBP"}
                  </span>
                </li>
              ) : null,
            )}
        </ol>
        <button
          type="button"
          className="tombol-sekunder mt-2 w-full"
          onClick={() => setSemuaPeringkat(!semuaPeringkat)}
        >
          {semuaPeringkat
            ? "Tampilkan 10 besar"
            : `Tampilkan semua ${peringkat.length}`}
        </button>
      </section>

      <section className="kartu p-4" aria-labelledby="judul-angkatan">
        <h2 id="judul-angkatan" className="font-display text-lg font-extrabold">
          Angkatan #{sesi.nomorAngkatan}
          {sesi.namaModifier.length > 0 && (
            <span className="font-bold text-redup">
              {" "}
              · {sesi.namaModifier.map((m) => m.nama).join(", ")}
            </span>
          )}
        </h2>
        <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-abu p-2">
            <dt className="text-xs font-bold text-redup">Peserta</dt>
            <dd className="font-display text-2xl font-extrabold">
              {bulat(semua.length)}
            </dd>
          </div>
          <div className="rounded-xl bg-abu p-2">
            <dt className="text-xs font-bold text-redup">Tembus PTN</dt>
            <dd className="font-display text-2xl font-extrabold">
              {Math.round((ptn.length / semua.length) * 100)}%
            </dd>
          </div>
          <div className="rounded-xl bg-abu p-2">
            <dt className="text-xs font-bold text-redup">Dapat kampus</dt>
            <dd className="font-display text-2xl font-extrabold">
              {Math.round((diterima.length / semua.length) * 100)}%
            </dd>
          </div>
        </dl>
        <p className="mt-2 text-sm font-semibold">
          Kode tantangan:{" "}
          <span className="font-mono font-extrabold">{sesi.kode}</span>
        </p>
      </section>

      {akhir && (
        <button
          type="button"
          className="tombol-sekunder"
          onClick={onLihatRapor}
        >
          Lihat & bagikan rapor
        </button>
      )}
      {bisaGapYear && (
        <button type="button" className="tombol bg-ungu" onClick={onGapYear}>
          Coba lagi lewat Gap Year
        </button>
      )}
      <button
        type="button"
        className="tombol"
        onClick={onGacha}
        disabled={tiket < 1}
      >
        <Ikon nama="tiket" className="size-5" /> Buka gacha · {tiket} tiket
      </button>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="tombol-sekunder" onClick={onUlang}>
          Main lagi
        </button>
        <button type="button" className="tombol-sekunder" onClick={onBeranda}>
          Beranda
        </button>
      </div>
    </main>
  );
}
