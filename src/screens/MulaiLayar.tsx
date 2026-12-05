import { useMemo, useState } from "react";
import {
  bacaKode,
  DAERAH,
  LATAR,
  MODIFIER,
  modifierDariSeed,
  TANTANGAN,
  type DaerahId,
  type EkonomiTier,
  type LatarId,
  type Rumpun,
  type TantanganId,
} from "../engine";
import { Karakter } from "../components/Karakter";
import { bacaKodeKelas } from "../game/kelas";
import {
  bersihkanTeman,
  MAKS_KAPSUL,
  MAKS_TEMAN,
  type OpsiKarakter,
} from "../game/sesi";
import { EKONOMI } from "../lib/teks";
import { Kembali } from "../components/ui";

const seedBaru = () => Math.floor(Math.random() * 2_000_000_000);
type Mode = "normal" | "tantangan" | "kode" | "kelas";

export function MulaiLayar({
  onMulai,
  onKembali,
  bonus,
  kodeAwal,
  kelasAwal,
  tantanganSelesai,
  gaya,
}: {
  onMulai: (o: OpsiKarakter, seed: number) => void;
  onKembali: () => void;
  bonus: string[];
  kodeAwal?: string;
  kelasAwal?: string;
  tantanganSelesai: Record<string, string>;
  gaya: { seragam?: string[]; aksesori?: string };
}) {
  const [mode, setMode] = useState<Mode>(
    kodeAwal ? "kode" : kelasAwal ? "kelas" : "normal",
  );
  const [kodeKelas, setKodeKelas] = useState(kelasAwal ?? "");
  const [teksTeman, setTeksTeman] = useState("");
  const [kapsul, setKapsul] = useState("");
  const [puasa, setPuasa] = useState(true);
  const [nama, setNama] = useState("");
  const [ekonomi, setEkonomi] = useState<EkonomiTier>(3);
  const [minat, setMinat] = useState<Rumpun>("saintek");
  const [latar, setLatar] = useState<LatarId>(
    () => (Object.keys(LATAR) as LatarId[])[Math.floor(Math.random() * 6)],
  );
  const [daerah, setDaerah] = useState<DaerahId>("kotaJawa");
  const [seed, setSeed] = useState(seedBaru);
  const [tantangan, setTantangan] = useState<TantanganId>("dariNol");
  const [kode, setKode] = useState(kodeAwal ?? "");
  const [durasi, setDurasi] = useState<"cerita" | "sebulan">("cerita");
  const isiKode = useMemo(
    () => (mode === "kode" ? bacaKode(kode) : null),
    [mode, kode],
  );
  const isiKelas = useMemo(
    () => (mode === "kelas" ? bacaKodeKelas(kodeKelas) : null),
    [mode, kodeKelas],
  );
  const teman = bersihkanTeman(teksTeman.split(/[,\n]/));
  const t = TANTANGAN[tantangan];

  // nilai efektif sesuai mode
  const ek: EkonomiTier =
    mode === "kode" && isiKode
      ? isiKode.ekonomi
      : mode === "tantangan" && t.ekonomi
        ? t.ekonomi
        : ekonomi;
  const mi: Rumpun = mode === "kode" && isiKode ? isiKode.minat : minat;
  const la: LatarId = mode === "kode" && isiKode ? isiKode.latar : latar;
  const da: DaerahId =
    mode === "kode" && isiKode
      ? isiKode.daerah
      : mode === "tantangan" && t.daerah
        ? t.daerah
        : daerah;
  const sd =
    mode === "kode" && isiKode
      ? isiKode.seed
      : mode === "kelas" && isiKelas
        ? isiKelas.seed
        : seed;
  const modifier = mode === "tantangan" ? t.modifier : [modifierDariSeed(sd)];
  const terkunci = mode === "kode" && !!isiKode;
  const valid =
    nama.trim().length >= 2 &&
    (mode !== "kode" || !!isiKode) &&
    (mode !== "kelas" || !!isiKelas);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-4 pb-24 pt-6">
      <header className="flex items-center justify-between">
        <Kembali onClick={onKembali} label="Beranda" />
        <span className="chip bg-white">Angkatan #12</span>
      </header>

      <section className="relative flex items-end gap-2">
        <div className="anim-bob shrink-0">
          <Karakter
            pose="biasa"
            seragam={gaya.seragam}
            aksesori={gaya.aksesori}
            className="h-44 w-36"
          />
        </div>
        <div className="kartu anim-pop mb-6 p-4">
          <p className="font-display text-2xl font-extrabold leading-tight">
            Satu tahun. Satu kursi impian.
          </p>
          <p className="mt-1 text-sm text-redup">
            Jalani kelas 12, kelola stres, dan rebut kursi PTN dari ratusan
            siswa lain.
          </p>
        </div>
      </section>

      <div
        className="grid grid-cols-4 gap-1.5"
        role="tablist"
        aria-label="Mode permainan"
      >
        {(
          [
            ["normal", "Normal"],
            ["tantangan", "Tantangan"],
            ["kode", "Kode teman"],
            ["kelas", "Kelas"],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={mode === v}
            onClick={() => setMode(v)}
            className={`min-h-12 rounded-2xl border-[3px] border-navy px-0.5 text-[13px] font-bold leading-tight ${mode === v ? "bg-navy text-kuning" : "bg-white"}`}
          >
            {l}
          </button>
        ))}
      </div>

      {mode === "tantangan" && (
        <section className="flex flex-col gap-2" aria-label="Pilih tantangan">
          {Object.values(TANTANGAN).map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={tantangan === x.id}
              onClick={() => setTantangan(x.id)}
              className={`rounded-2xl border-[3px] border-navy px-4 py-3 text-left ${tantangan === x.id ? "bg-ungu text-white" : "bg-white"}`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-display text-lg font-extrabold">
                  {x.nama}
                </span>
                {tantanganSelesai[x.id] && (
                  <span className="chip shrink-0 bg-tosca text-xs text-navy">
                    Selesai ✓
                  </span>
                )}
              </span>
              <span
                className={`block text-sm ${tantangan === x.id ? "text-white/90" : "text-redup"}`}
              >
                {x.ket}
              </span>
              <span className="block text-sm font-extrabold">
                Target: {x.target} · +3 tiket saat pertama berhasil
              </span>
            </button>
          ))}
        </section>
      )}

      {mode === "kode" && (
        <section className="kartu flex flex-col gap-2 p-4">
          <label htmlFor="kode" className="font-bold">
            Kode tantangan dari temanmu
          </label>
          <input
            id="kode"
            value={kode}
            onChange={(e) => setKode(e.target.value.toUpperCase())}
            placeholder="mis. SV-K3P9QZ-3012"
            className="min-h-12 rounded-2xl border-[3px] border-navy bg-abu px-4 font-mono text-lg font-bold uppercase"
            autoCapitalize="characters"
          />
          {kode && !isiKode && (
            <p className="text-sm font-bold text-koral">
              Kode tidak valid. Formatnya SV-XXXXXX-1234.
            </p>
          )}
          {isiKode && (
            <p className="text-sm font-semibold">
              Angkatan, kejadian acak, dan karaktermu akan sama persis dengan
              temanmu. Bandingkan hasil akhirnya!
            </p>
          )}
        </section>
      )}

      {mode === "kelas" && (
        <section className="kartu flex flex-col gap-2 p-4">
          <label htmlFor="kode-kelas" className="font-bold">
            Kode kelas dari gurumu
          </label>
          <input
            id="kode-kelas"
            value={kodeKelas}
            onChange={(e) => setKodeKelas(e.target.value.toUpperCase())}
            placeholder="mis. KLS-1A2B3C-XII-IPA-2"
            className="min-h-12 rounded-2xl border-[3px] border-navy bg-abu px-4 font-mono text-lg font-bold uppercase"
            autoCapitalize="characters"
          />
          {kodeKelas && !isiKelas && (
            <p className="text-sm font-bold text-koral">
              Kode kelas tidak valid. Formatnya KLS-XXXXXX-NAMA-KELAS.
            </p>
          )}
          {isiKelas && (
            <p className="text-sm font-semibold">
              Kelas <b>{isiKelas.nama}</b>: kamu dan teman sekelasmu bersaing di
              angkatan yang sama. Di akhir permainan, salin kode hasil dan kirim
              ke gurumu.
            </p>
          )}
        </section>
      )}

      <form
        className="kartu flex flex-col gap-5 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          onMulai(
            {
              nama: nama.trim(),
              ekonomi: ek,
              minat: mi,
              latar: la,
              daerah: da,
              tantangan: mode === "tantangan" ? tantangan : undefined,
              dariKode: mode === "kode",
              mode: durasi,
              teman: teman.length ? teman : undefined,
              puasa,
              kapsul: kapsul.trim()
                ? kapsul.trim().slice(0, MAKS_KAPSUL)
                : undefined,
              kelas:
                mode === "kelas" && isiKelas
                  ? { kode: isiKelas.kode, nama: isiKelas.nama }
                  : undefined,
            },
            sd,
          );
        }}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="nama" className="font-bold">
            Nama karakter
          </label>
          <input
            id="nama"
            value={nama}
            maxLength={24}
            onChange={(e) => setNama(e.target.value)}
            placeholder="mis. Raka Pratama"
            className="min-h-12 rounded-2xl border-[3px] border-navy bg-abu px-4 text-lg font-semibold placeholder:text-redup/70"
          />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-bold">Durasi permainan</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["cerita", "Satu tahun", "Juli sampai pengumuman · ±2 jam"],
                [
                  "sebulan",
                  "Sebulan (D-30)",
                  "Mulai 30 hari sebelum UTBK · ±30 menit",
                ],
              ] as const
            ).map(([v, l, k]) => (
              <button
                key={v}
                type="button"
                aria-pressed={durasi === v}
                onClick={() => setDurasi(v)}
                className={`rounded-2xl border-[3px] border-navy px-3 py-2.5 text-left ${durasi === v ? "bg-navy text-kuning" : "bg-white"}`}
              >
                <span className="block font-bold">{l}</span>
                <span
                  className={`block text-xs font-semibold ${durasi === v ? "text-kuning-muda" : "text-redup"}`}
                >
                  {k}
                </span>
              </button>
            ))}
          </div>
          {durasi === "sebulan" && (
            <p className="text-xs font-semibold text-redup">
              Bulan Juli–Maret dijalankan otomatis dengan gaya belajar seimbang.
              Kamu mengambil alih tepat saat pendaftaran SNBP, lalu tiap hari
              terasa lebih intens.
            </p>
          )}
        </fieldset>

        <fieldset className="flex flex-col gap-2" disabled={terkunci}>
          <legend className="mb-2 font-bold">Minat rumpun</legend>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["saintek", "Saintek"],
                ["soshum", "Soshum"],
                ["seni", "Seni"],
              ] as const
            ).map(([v, l]) => (
              <button
                key={v}
                type="button"
                aria-pressed={mi === v}
                onClick={() => setMinat(v)}
                className={`min-h-12 rounded-2xl border-[3px] border-navy font-bold disabled:opacity-60 ${mi === v ? "bg-tosca" : "bg-white"}`}
              >
                {l}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset
          className="flex flex-col gap-2"
          disabled={terkunci || (mode === "tantangan" && !!t.ekonomi)}
        >
          <legend className="mb-2 font-bold">Kondisi ekonomi keluarga</legend>
          <div className="flex flex-col gap-2">
            {EKONOMI.map((e) => (
              <button
                key={e.tier}
                type="button"
                aria-pressed={ek === e.tier}
                onClick={() => setEkonomi(e.tier as EkonomiTier)}
                className={`rounded-2xl border-[3px] border-navy px-4 py-2.5 text-left disabled:opacity-60 ${ek === e.tier ? "bg-kuning" : "bg-white"}`}
              >
                <span className="font-bold">{e.nama}</span>
                <span className="mt-0.5 block text-sm text-redup">{e.ket}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2" disabled={terkunci}>
          <legend className="mb-2 flex w-full items-center justify-between font-bold">
            <span>Latar keluarga</span>
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(LATAR) as LatarId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={la === id}
                onClick={() => setLatar(id)}
                className={`min-h-12 rounded-2xl border-[3px] border-navy px-3 text-left text-sm font-bold disabled:opacity-60 ${la === id ? "bg-kuning" : "bg-white"}`}
              >
                {LATAR[id].nama}
              </button>
            ))}
          </div>
          <p className="rounded-xl bg-abu p-2 text-sm font-semibold">
            {LATAR[la].ket}
          </p>
          {!terkunci && (
            <button
              type="button"
              className="tombol-sekunder"
              onClick={() =>
                setLatar(
                  (Object.keys(LATAR) as LatarId[])[
                    Math.floor(Math.random() * 6)
                  ],
                )
              }
            >
              🎲 Acak latar
            </button>
          )}
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-bold">Saat bulan Ramadan</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                [true, "Ikut berpuasa", "Sahur, ngabuburit, tarawih"],
                [false, "Tidak berpuasa", "Hari berjalan seperti biasa"],
              ] as const
            ).map(([v, l, k]) => (
              <button
                key={l}
                type="button"
                aria-pressed={puasa === v}
                onClick={() => setPuasa(v)}
                className={`rounded-2xl border-[3px] border-navy px-3 py-2 text-left ${puasa === v ? "bg-kuning" : "bg-white"}`}
              >
                <span className="block text-sm font-bold">{l}</span>
                <span className="block text-xs font-semibold text-redup">
                  {k}
                </span>
              </button>
            ))}
          </div>
          {durasi === "sebulan" && (
            <p className="text-xs font-semibold text-redup">
              Di mode D-30, Ramadan sudah lewat saat kamu mengambil alih.
            </p>
          )}
        </fieldset>

        <fieldset
          className="flex flex-col gap-2"
          disabled={terkunci || (mode === "tantangan" && !!t.daerah)}
        >
          <legend className="mb-2 font-bold">Asal daerah</legend>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(DAERAH) as DaerahId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={da === id}
                onClick={() => setDaerah(id)}
                className={`min-h-12 rounded-2xl border-[3px] border-navy px-3 text-left text-sm font-bold disabled:opacity-60 ${da === id ? "bg-kuning" : "bg-white"}`}
              >
                {DAERAH[id].nama}
              </button>
            ))}
          </div>
          <p className="rounded-xl bg-abu p-2 text-sm font-semibold">
            {DAERAH[da].ket}
          </p>
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor="teman" className="font-bold">
            Teman sekelasmu{" "}
            <span className="font-semibold text-redup">(opsional)</span>
          </label>
          <input
            id="teman"
            value={teksTeman}
            maxLength={140}
            onChange={(e) => setTeksTeman(e.target.value)}
            placeholder="mis. Raka, Salsa, Dimas"
            className="min-h-12 rounded-2xl border-[3px] border-navy bg-abu px-4 font-semibold placeholder:text-redup/70"
          />
          <p className="text-xs font-semibold text-redup">
            Pisahkan dengan koma, maksimal {MAKS_TEMAN}. Mereka jadi teman
            sekelas dan pesaingmu: muncul di grup kelas, pengumuman, papan
            peringkat, dan reuni. Nama hanya disimpan di perangkat ini.
          </p>
          {teman.length > 0 && (
            <p className="flex flex-wrap gap-1.5">
              {teman.map((n) => (
                <span key={n} className="chip bg-tosca-muda text-xs">
                  {n}
                </span>
              ))}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="kapsul" className="font-bold">
            💌 Kapsul waktu{" "}
            <span className="font-semibold text-redup">(opsional)</span>
          </label>
          <textarea
            id="kapsul"
            value={kapsul}
            maxLength={MAKS_KAPSUL}
            rows={2}
            onChange={(e) => setKapsul(e.target.value)}
            placeholder="Tulis pesan untuk dirimu sendiri. Pesan ini dikunci sampai hari pengumuman terakhir."
            className="rounded-2xl border-[3px] border-navy bg-abu px-4 py-3 font-semibold placeholder:text-redup/70"
          />
          <p className="text-right text-xs font-semibold text-redup">
            {kapsul.length}/{MAKS_KAPSUL}
          </p>
        </div>

        <div className="rounded-2xl border-2 border-navy bg-kuning-muda p-3">
          <p className="text-sm font-extrabold">Aturan angkatan ini</p>
          {modifier.map((m) => (
            <p key={m} className="mt-1 text-sm">
              <span className="font-bold">{MODIFIER[m].nama}.</span>{" "}
              <span className="text-redup">{MODIFIER[m].ket}</span>
            </p>
          ))}
          {mode === "normal" && (
            <button
              type="button"
              className="tombol-sekunder mt-2 w-full"
              onClick={() => setSeed(seedBaru())}
            >
              🎲 Acak angkatan lain
            </button>
          )}
        </div>

        <div className="rounded-2xl border-2 border-navy bg-abu p-3">
          <p className="text-sm font-extrabold">
            Bonus perlengkapan yang dibawa
          </p>
          <p className="mt-1 text-sm text-redup">
            {bonus.length
              ? bonus.join(" · ")
              : "Belum ada. Dapatkan perlengkapan dari gacha setelah menyelesaikan run."}
          </p>
          {mode === "kode" && bonus.length > 0 && (
            <p className="mt-1 text-xs font-bold text-koral">
              Catatan: bonus perlengkapanmu dan temanmu bisa berbeda.
            </p>
          )}
        </div>

        <button type="submit" className="tombol" disabled={!valid}>
          {mode === "tantangan"
            ? `Mulai tantangan ${t.nama}`
            : durasi === "sebulan"
              ? "Mulai D-30"
              : "Mulai kelas 12"}
        </button>
        <p className="text-center text-xs text-redup">
          Prototipe single-player: kamu bersaing dengan 399 siswa bot dalam satu
          angkatan.
        </p>
      </form>
    </main>
  );
}
