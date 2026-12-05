// Mode Kelas untuk guru/bimbel: buat kode kelas, lalu rekap kode hasil yang dikirim siswa.
import { useEffect, useMemo, useRef, useState } from "react";
import { SUBTES, SUBTES_NAMA, type Subtes } from "../engine/types";
import {
  ambilKodeHasil,
  bacaKodeHasil,
  buatKodeKelas,
  muatGuru,
  salinTeks,
  selCsv,
  simpanGuru,
  type DataGuru,
  type HasilSiswa,
} from "../game/kelas";
import { Kembali } from "../components/ui";

const seedBaru = () => Math.floor(Math.random() * 2_000_000_000);

export function ModeKelas({ onKembali }: { onKembali: () => void }) {
  const [data, setDataState] = useState<DataGuru>(() => muatGuru());
  const [namaKelas, setNamaKelas] = useState("");
  const [pilih, setPilih] = useState<string>(
    () => data.kelas[0]?.kode ?? "",
  );
  const [tempel, setTempel] = useState("");
  const [pesan, setPesan] = useState<string | null>(null);
  const timerPesan = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerPesan.current !== null) window.clearTimeout(timerPesan.current);
    };
  }, []);

  const setData = (d: DataGuru) => {
    setDataState(d);
    simpanGuru(d);
  };

  const kelasAktif = data.kelas.find((k) => k.kode === pilih) ?? data.kelas[0];
  const hasil: (HasilSiswa & { id: string })[] = useMemo(() => {
    if (!kelasAktif) return [];
    // satu kode hasil = satu baris (dua murid boleh memakai nama karakter yang sama)
    return [...new Set(data.hasil)]
      .map((kode) => ({ kode, h: bacaKodeHasil(kode) }))
      .filter(
        (x): x is { kode: string; h: HasilSiswa } =>
          !!x.h && x.h.k === kelasAktif.kode,
      )
      .map((x) => ({ ...x.h, id: x.kode }))
      .sort((a, b) => b.u - a.u);
  }, [data.hasil, kelasAktif]);

  const ringkas = useMemo(() => {
    if (!hasil.length) return null;
    const rata = (f: (h: HasilSiswa) => number) =>
      hasil.reduce((x, h) => x + f(h), 0) / hasil.length;
    const rataSub = Object.fromEntries(
      SUBTES.map((k) => [k, rata((h) => h.s[k])]),
    ) as Record<Subtes, number>;
    const lemah = [...SUBTES].sort((a, b) => rataSub[a] - rataSub[b]);
    const kilat = hasil.reduce(
      (x, h) => [x[0] + h.q[0], x[1] + h.q[1]],
      [0, 0],
    );
    const hariH = hasil.filter((h) => h.x !== null);
    return {
      n: hasil.length,
      utbk: Math.round(rata((h) => h.u)),
      diterima: Math.round(rata((h) => h.d) * 100),
      ptn: Math.round(rata((h) => h.t) * 100),
      lemah: lemah.slice(0, 2),
      rataSub,
      kilat: kilat[1] ? Math.round((kilat[0] / kilat[1]) * 100) : null,
      hariH: hariH.length
        ? Math.round(
            (hariH.reduce((x, h) => x + (h.x ?? 0), 0) / hariH.length) * 10,
          ) / 10
        : null,
    };
  }, [hasil]);

  const kabar = (t: string) => {
    setPesan(t);
    if (timerPesan.current !== null) window.clearTimeout(timerPesan.current);
    timerPesan.current = window.setTimeout(() => {
      timerPesan.current = null;
      setPesan(null);
    }, 3500);
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-4 pb-16 pt-6">
      <header className="flex items-center justify-between">
        <Kembali onClick={onKembali} label="Beranda" />
        <span className="chip bg-white">Untuk guru & bimbel</span>
      </header>
      <section>
        <h1 className="font-display text-4xl font-extrabold leading-tight">
          Mode Kelas
        </h1>
        <p className="mt-1 font-semibold text-redup">
          Satu kode, satu angkatan untuk seluruh murid. Mereka bersaing di
          angkatan yang sama, lalu mengirim kode hasil ke Anda untuk direkap.
          Tanpa akun dan tanpa server.
        </p>
      </section>

      <section
        className="kartu flex flex-col gap-3 p-4"
        aria-labelledby="judul-buat"
      >
        <h2 id="judul-buat" className="font-display text-xl font-extrabold">
          1. Buat kode kelas
        </h2>
        <label htmlFor="nama-kelas" className="text-sm font-bold">
          Nama kelas
        </label>
        <div className="flex gap-2">
          <input
            id="nama-kelas"
            value={namaKelas}
            maxLength={24}
            onChange={(e) => setNamaKelas(e.target.value)}
            placeholder="mis. XII IPA 2"
            className="min-h-12 min-w-0 flex-1 rounded-2xl border-[3px] border-navy bg-abu px-4 font-semibold"
          />
          <button
            type="button"
            className="tombol shrink-0 px-4"
            disabled={!buatKodeKelas(namaKelas, 1)}
            onClick={() => {
              const k = buatKodeKelas(namaKelas, seedBaru());
              if (!k) return;
              setData({ ...data, kelas: [k, ...data.kelas].slice(0, 12) });
              setPilih(k.kode);
              setNamaKelas("");
            }}
          >
            Buat
          </button>
        </div>
        {kelasAktif && (
          <div className="rounded-2xl border-2 border-navy bg-kuning-muda p-3">
            {data.kelas.length > 1 && (
              <select
                value={kelasAktif.kode}
                onChange={(e) => setPilih(e.target.value)}
                className="mb-2 w-full rounded-xl border-2 border-navy bg-white px-2 py-1.5 text-sm font-bold"
                aria-label="Pilih kelas"
              >
                {data.kelas.map((k) => (
                  <option key={k.kode} value={k.kode}>
                    {k.nama}
                  </option>
                ))}
              </select>
            )}
            <p className="text-xs font-extrabold text-redup">
              Kode kelas {kelasAktif.nama}
            </p>
            <p className="mt-0.5 break-all font-mono text-xl font-extrabold">
              {kelasAktif.kode}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="tombol-sekunder text-sm"
                onClick={async () =>
                  kabar(
                    (await salinTeks(kelasAktif.kode))
                      ? "Kode kelas tersalin."
                      : "Tidak bisa menyalin otomatis. Salin manual kodenya.",
                  )
                }
              >
                Salin kode
              </button>
              <button
                type="button"
                className="tombol-sekunder text-sm"
                onClick={async () =>
                  kabar(
                    (await salinTeks(
                      `Tugas Siswa Verse kelas ${kelasAktif.nama}:\n1. Buka Siswa Verse, ketuk Mulai.\n2. Pilih tab "Kelas", tempel kode: ${kelasAktif.kode}\n3. Mainkan sampai pengumuman.\n4. Di layar akhir, ketuk "Salin kode hasil" lalu kirim ke saya.`,
                    ))
                      ? "Pesan untuk murid tersalin. Tempel di grup kelas."
                      : "Tidak bisa menyalin otomatis di perangkat ini.",
                  )
                }
              >
                Salin pesan murid
              </button>
            </div>
          </div>
        )}
      </section>

      <section
        className="kartu flex flex-col gap-3 p-4"
        aria-labelledby="judul-rekap"
      >
        <h2 id="judul-rekap" className="font-display text-xl font-extrabold">
          2. Rekap hasil murid
        </h2>
        {!kelasAktif ? (
          <p className="text-sm font-semibold text-redup">
            Buat kode kelas dulu. Rekap muncul di sini setelah murid mengirim
            kode hasilnya.
          </p>
        ) : (
          <>
            <label htmlFor="tempel" className="text-sm font-bold">
              Tempel kode hasil dari murid (boleh banyak sekaligus, boleh
              bercampur teks chat)
            </label>
            <textarea
              id="tempel"
              value={tempel}
              onChange={(e) => setTempel(e.target.value)}
              rows={4}
              placeholder="SVH1.xxxx.XXXXXX"
              className="rounded-2xl border-[3px] border-navy bg-abu p-3 font-mono text-xs"
            />
            <button
              type="button"
              className="tombol"
              disabled={!tempel.trim()}
              onClick={() => {
                const kode = ambilKodeHasil(tempel);
                const valid = kode.filter((k) => bacaKodeHasil(k));
                const cocok = valid.filter(
                  (k) => bacaKodeHasil(k)!.k === kelasAktif.kode,
                );
                setData({
                  ...data,
                  hasil: [...new Set([...data.hasil, ...cocok])],
                });
                setTempel("");
                kabar(
                  !kode.length
                    ? "Tidak ada kode hasil yang terbaca."
                    : `${cocok.length} hasil ditambahkan${valid.length - cocok.length ? `, ${valid.length - cocok.length} dari kelas lain dilewati` : ""}${kode.length - valid.length ? `, ${kode.length - valid.length} rusak/salah salin` : ""}.`,
                );
              }}
            >
              Tambahkan ke rekap
            </button>

            {ringkas ? (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    ["Murid", `${ringkas.n}`],
                    ["Rata UTBK", ringkas.utbk.toLocaleString("id-ID")],
                    ["Tembus PTN", `${ringkas.ptn}%`],
                  ].map(([l, v]) => (
                    <div
                      key={l}
                      className="rounded-2xl border-2 border-navy bg-white p-2"
                    >
                      <p className="font-display text-2xl font-extrabold">
                        {v}
                      </p>
                      <p className="text-[11px] font-bold text-redup">{l}</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-2xl bg-koral-muda p-3 text-sm font-semibold">
                  <p className="font-extrabold">Perlu diperkuat bersama</p>
                  <p>
                    {ringkas.lemah
                      .map((k) => `${k} (${SUBTES_NAMA[k]})`)
                      .join(" dan ")}{" "}
                    adalah subtes dengan rata-rata terendah di kelas ini.
                  </p>
                  {ringkas.kilat !== null && (
                    <p className="mt-1">
                      Akurasi soal kilat kelas: {ringkas.kilat}%.
                      {ringkas.hariH !== null &&
                        ` Rata-rata UTBK Hari H: ${ringkas.hariH.toLocaleString("id-ID")} dari 14 benar.`}
                    </p>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full table-fixed text-left text-xs">
                    <thead>
                      <tr className="border-b-2 border-navy">
                        <th className="w-[30%] py-1.5 pr-2">Nama</th>
                        <th className="w-[18%] py-1.5 pr-2">UTBK</th>
                        <th className="py-1.5 pr-2">Hasil</th>
                        <th className="w-[14%] py-1.5">Lemah</th>
                      </tr>
                    </thead>
                    <tbody>
                      {hasil.map((h) => {
                        const lemah = [...SUBTES].sort(
                          (a, b) => h.s[a] - h.s[b],
                        )[0];
                        return (
                          <tr
                            key={h.id}
                            className="border-b border-navy/15 align-top"
                          >
                            <td className="break-words py-1.5 pr-2 font-bold">
                              {h.n}
                              {h.m === "sebulan" && (
                                <span className="block text-[10px] font-semibold text-redup">
                                  D-30
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 pr-2 tabular-nums">
                              {h.u ? h.u.toLocaleString("id-ID") : "–"}
                            </td>
                            <td
                              className={`py-1.5 pr-2 font-semibold ${h.d ? "text-tosca-tua" : "text-koral"}`}
                            >
                              {h.h}
                            </td>
                            <td className="py-1.5 font-bold">{lemah}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    className="tombol-sekunder text-sm"
                    onClick={async () => {
                      const baris = [
                        [
                          "Nama",
                          "Mode",
                          "UTBK",
                          "Hasil",
                          "PTN",
                          "Eligible SNBP",
                          "Rapor",
                          ...SUBTES,
                          "Kilat benar",
                          "Kilat total",
                          "Hari H benar",
                        ].join(","),
                        ...hasil.map((h) =>
                          [
                            selCsv(h.n),
                            selCsv(h.m),
                            h.u,
                            selCsv(h.h),
                            h.t,
                            h.e,
                            h.r,
                            ...SUBTES.map((k) => h.s[k]),
                            h.q[0],
                            h.q[1],
                            h.x ?? "",
                          ].join(","),
                        ),
                      ].join("\n");
                      kabar(
                        (await salinTeks(baris))
                          ? "Rekap CSV tersalin. Tempel di spreadsheet."
                          : "Tidak bisa menyalin otomatis di perangkat ini.",
                      );
                    }}
                  >
                    Salin rekap (CSV)
                  </button>
                  <button
                    type="button"
                    className="tombol-sekunder text-sm"
                    onClick={() => {
                      const sisa = data.hasil.filter(
                        (k) => bacaKodeHasil(k)?.k !== kelasAktif.kode,
                      );
                      setData({ ...data, hasil: sisa });
                      kabar(`Rekap ${kelasAktif.nama} dikosongkan.`);
                    }}
                  >
                    Kosongkan rekap
                  </button>
                </div>
              </>
            ) : (
              <p className="text-sm font-semibold text-redup">
                Belum ada hasil untuk {kelasAktif.nama}.
              </p>
            )}
          </>
        )}
      </section>
      <p className="text-center text-xs font-semibold text-redup">
        Data rekap hanya tersimpan di perangkat ini. Kode hasil memakai
        pemeriksa salah salin, bukan pengaman anti-curang.
      </p>
      {pesan && (
        <p
          role="status"
          className="anim-pop fixed inset-x-0 bottom-6 z-50 mx-auto w-fit max-w-[90vw] rounded-full border-[3px] border-navy bg-white px-4 py-2 text-sm font-extrabold shadow-[4px_4px_0_var(--color-navy)]"
        >
          {pesan}
        </p>
      )}
    </main>
  );
}
