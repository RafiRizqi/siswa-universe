import { useDeferredValue, useMemo, useState } from "react";
import { namaKampus, type Jalur } from "../engine";
import type { Sesi } from "../game/sesi";
import { bulat, NAMA_JALUR } from "../lib/teks";
import { Istilah, Kembali } from "../components/ui";

type Peluang = "Aman" | "Bersaing" | "Berisiko";
const WARNA: Record<Peluang, string> = {
  Aman: "bg-tosca",
  Bersaing: "bg-kuning",
  Berisiko: "bg-koral",
};

function DaftarJalur({
  sesi,
  jalur,
  pilihan,
  setPilihan,
  hari,
}: {
  sesi: Sesi;
  jalur: Jalur;
  pilihan: string[];
  setPilihan: (x: string[]) => void;
  hari: number;
}) {
  const info = useMemo(() => sesi.infoPilih(jalur), [sesi, jalur]);
  const minat = sesi.pemain.minat;
  const [cari, setCari] = useState("");
  const cariTertunda = useDeferredValue(cari);
  const [semuaRumpun, setSemuaRumpun] = useState(false);
  const [batas, setBatas] = useState(40);
  const [urutan, setUrutan] = useState<"rekomendasi" | "ketat" | "aman">(
    "rekomendasi",
  );

  const peta = useMemo(() => sesi.pratinjau(jalur, hari), [sesi, jalur, hari]);
  const petaKemarin = useMemo(
    () => (hari > 1 ? sesi.pratinjau(jalur, hari - 1) : null),
    [sesi, jalur, hari],
  );
  const semuaBaris = useMemo(() => {
    return info.prodi
      .filter((p) => info.kursi(p.id) > 0)
      .filter(
        (p) =>
          semuaRumpun ||
          (minat === "seni"
            ? p.butuhPortofolio
            : p.rumpun === minat && !p.butuhPortofolio),
      )
      .map((p) => {
        const k = sesi.kat.kampusById.get(p.kampusId)!;
        // peluang dari peta persaingan angkatan ini (pendaftar sebenarnya), bukan angkatan lalu
        const skor = info.skor(p.id);
        const batasKini = sesi.batasSementara(jalur, p.id, hari);
        const batasKemarin =
          hari > 1 ? sesi.batasSementara(jalur, p.id, hari - 1) : batasKini;
        const ada = Number.isFinite(batasKini) && batasKini > 0;
        const margin = ada ? skor / batasKini - 1 : 1;
        const peluang: Peluang =
          margin >= 0.03 ? "Aman" : margin >= -0.01 ? "Bersaing" : "Berisiko";
        const pt = peta.get(p.id);
        const ptKemarin = petaKemarin?.get(p.id);
        return {
          tren:
            Number.isFinite(batasKini) && Number.isFinite(batasKemarin)
              ? batasKini - batasKemarin
              : 0,
          peminatBaru:
            (pt?.peminat ?? 0) -
            (ptKemarin?.peminat ?? (hari > 1 ? 0 : (pt?.peminat ?? 0))),
          id: p.id,
          kampus: namaKampus(k.nama),
          prodi: p.nama,
          kursi: info.kursi(p.id),
          peminatKini: pt?.peminat ?? 0,
          batasKini: ada ? batasKini : null,
          batas: info.perkiraanBatasPersentil(p.id),
          peluang,
          margin,
          bayar: info.mampuBayar(p.id),
          skor,
        };
      });
  }, [info, sesi, jalur, peta, petaKemarin, hari, minat, semuaRumpun]);

  const baris = useMemo(() => {
    const q = cariTertunda.trim().toLowerCase();
    return semuaBaris
      .filter(
        (r) => !q || `${r.kampus} ${r.prodi}`.toLowerCase().includes(q),
      )
      .sort((a, b) => {
        if (urutan === "ketat") return b.batas - a.batas;
        if (urutan === "aman") return b.margin - a.margin;
        // rekomendasi: yang bersaing dulu, lalu aman, lalu berisiko; di dalamnya paling ketat dulu
        const rank: Record<Peluang, number> = {
          Bersaing: 0,
          Aman: 1,
          Berisiko: 2,
        };
        return rank[a.peluang] - rank[b.peluang] || b.batas - a.batas;
      });
  }, [semuaBaris, cariTertunda, urutan]);

  const toggle = (id: string) => {
    if (pilihan.includes(id)) setPilihan(pilihan.filter((x) => x !== id));
    else if (pilihan.length < info.maks) setPilihan([...pilihan, id]);
  };
  const geser = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= pilihan.length) return;
    const x = [...pilihan];
    [x[i], x[j]] = [x[j], x[i]];
    setPilihan(x);
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="kartu p-4" aria-labelledby={`pilihan-${jalur}`}>
        <h2
          id={`pilihan-${jalur}`}
          className="font-display text-lg font-extrabold"
        >
          Pilihan {NAMA_JALUR[jalur]} ({pilihan.length}/{info.maks})
        </h2>
        <p className="text-sm text-redup">
          Urutan = prioritas. Pilihan pertama paling diutamakan.
        </p>
        {pilihan.length === 0 ? (
          <p className="mt-3 rounded-xl bg-abu p-3 text-sm font-bold">
            Belum ada pilihan. Ketuk prodi di daftar bawah.
          </p>
        ) : (
          <ol className="mt-3 flex flex-col gap-2">
            {pilihan.map((id, i) => {
              const n = sesi.namaProdi(id);
              return (
                <li
                  key={id}
                  className="flex items-center gap-2 rounded-xl border-2 border-navy bg-kuning-muda p-2"
                >
                  <span className="w-6 text-center font-display text-lg font-extrabold">
                    {i + 1}
                  </span>
                  <span className="flex-1 text-sm font-bold">
                    {namaKampus(n.kampus)}
                    <span className="block font-semibold text-redup">
                      {n.prodi}
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label="Naikkan prioritas"
                    className="tombol-sekunder min-h-10 px-2.5"
                    onClick={() => geser(i, -1)}
                    disabled={i === 0}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label="Turunkan prioritas"
                    className="tombol-sekunder min-h-10 px-2.5"
                    onClick={() => geser(i, 1)}
                    disabled={i === pilihan.length - 1}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    aria-label="Hapus pilihan"
                    className="tombol-sekunder min-h-10 px-2.5"
                    onClick={() => toggle(id)}
                  >
                    ✕
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="kartu p-4" aria-label="Daftar prodi">
        <label htmlFor={`cari-${jalur}`} className="font-bold">
          Cari kampus atau prodi
        </label>
        <input
          id={`cari-${jalur}`}
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="mis. Informatika, UGM"
          className="mt-1 min-h-12 w-full rounded-2xl border-[3px] border-navy bg-abu px-4 font-semibold"
        />
        <label className="mt-3 flex items-center gap-2 text-sm font-bold">
          <input
            type="checkbox"
            checked={semuaRumpun}
            onChange={(e) => setSemuaRumpun(e.target.checked)}
            className="size-5 accent-navy"
          />
          Tampilkan semua rumpun (lintas minat)
        </label>
        <div
          className="mt-3 grid grid-cols-3 gap-2"
          role="group"
          aria-label="Urutkan daftar"
        >
          {(
            [
              ["rekomendasi", "Rekomendasi"],
              ["ketat", "Paling ketat"],
              ["aman", "Paling aman"],
            ] as const
          ).map(([v, l]) => (
            <button
              key={v}
              type="button"
              aria-pressed={urutan === v}
              onClick={() => setUrutan(v)}
              className={`min-h-11 rounded-xl border-2 border-navy text-sm font-bold ${urutan === v ? "bg-navy text-kuning" : "bg-white"}`}
            >
              {l}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-redup">
          Peluang dihitung dari skormu dibanding{" "}
          <Istilah kata="Batas sementara">batas sementara</Istilah> pendaftar
          yang sudah masuk sampai hari ke-{hari}.{" "}
          {hari < 5
            ? "Masih ada pendaftar yang belum masuk, jadi batas biasanya naik menjelang hari terakhir."
            : "Semua pendaftar sudah masuk; batas akhir bisa sedikit bergeser karena saling menggeser."}{" "}
          Aman = skormu di atas batas sementara lebih dari 3%.
        </p>
        <ul className="mt-3 flex flex-col gap-2">
          {baris.slice(0, batas).map((r) => {
            const dipilih = pilihan.includes(r.id);
            const nonaktif =
              !r.bayar || (!dipilih && pilihan.length >= info.maks);
            return (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => toggle(r.id)}
                  disabled={nonaktif && !dipilih}
                  aria-pressed={dipilih}
                  className={`w-full rounded-2xl border-[3px] border-navy p-3 text-left ${dipilih ? "bg-kuning" : "bg-white"} disabled:opacity-50`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span>
                      <span className="block font-bold">{r.kampus}</span>
                      <span className="block text-sm font-semibold text-redup">
                        {r.prodi}
                      </span>
                    </span>
                    <span className={`chip shrink-0 ${WARNA[r.peluang]}`}>
                      {r.peluang}
                    </span>
                  </span>
                  <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-bold text-redup">
                    <span>
                      {Number.isFinite(r.kursi)
                        ? `Kursi ${r.kursi}`
                        : "Kursi tanpa batas"}
                    </span>
                    <span>Peminat saat ini {r.peminatKini}</span>
                    <span>
                      Batas sementara{" "}
                      {r.batasKini !== null ? bulat(r.batasKini) : "belum ada"}
                      {hari > 1 && Math.abs(r.tren) >= 1 && (
                        <span
                          className={r.tren > 0 ? "text-koral" : "text-tosca"}
                        >
                          {" "}
                          {r.tren > 0 ? "▲" : "▼"}
                          {bulat(Math.abs(r.tren))}
                        </span>
                      )}
                    </span>
                    {hari > 1 && r.peminatBaru > 0 && (
                      <span className="text-koral">
                        +{r.peminatBaru} pendaftar baru
                      </span>
                    )}
                    <span className="text-navy">Skor kamu {bulat(r.skor)}</span>
                    {!r.bayar && (
                      <span className="text-koral">Biaya tidak terjangkau</span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {baris.length > batas && (
          <button
            type="button"
            className="tombol-sekunder mt-3 w-full"
            onClick={() => setBatas(batas + 40)}
          >
            Tampilkan lebih banyak ({baris.length - batas} lagi)
          </button>
        )}
        {baris.length === 0 && (
          <p className="mt-3 text-sm font-bold">Tidak ada prodi yang cocok.</p>
        )}
      </section>
    </div>
  );
}

export function PilihProdi({
  sesi,
  onKirim,
  onBatal,
}: {
  sesi: Sesi;
  onKirim: () => void;
  onBatal: () => void;
}) {
  const jalurList = sesi.butuhPilihan();
  const [tab, setTab] = useState(0);
  const [pilihan, setPilihan] = useState<Record<string, string[]>>({});
  const [hari, setHari] = useState(1);
  const jalur = jalurList[tab];
  const keterangan: Record<string, string> = {
    SNBP: "Seleksi berdasarkan rapor semester 5, nilai TKA, dan poin prestasi. Lulus SNBP berarti tidak bisa ikut jalur lain.",
    SNBT: "Seleksi berdasarkan skor UTBK berbobot. Pemain berskor lebih tinggi bisa menggeser posisimu.",
    Mandiri:
      "Kursi PTN yang tersisa. Butuh biaya lebih besar, jadi hanya prodi yang terjangkau yang bisa dipilih.",
    PTS: "Dibuka bersamaan dengan Mandiri. Jika lolos Mandiri, kursi PTS-mu otomatis dilepas.",
  };
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-32 pt-5">
      <header className="flex items-center justify-between">
        <Kembali onClick={onBatal} label="Kembali" />
        <span className="chip bg-white">Minggu {sesi.minggu}</span>
      </header>
      <h1 className="font-display text-3xl font-extrabold leading-tight">
        Pendaftaran {jalurList.map((j) => NAMA_JALUR[j]).join(" & ")}
      </h1>
      {jalurList.length > 1 && (
        <div className="grid grid-cols-2 gap-2" role="tablist">
          {jalurList.map((j, i) => (
            <button
              key={j}
              type="button"
              role="tab"
              aria-selected={tab === i}
              onClick={() => setTab(i)}
              className={`min-h-12 rounded-2xl border-[3px] border-navy font-bold ${tab === i ? "bg-navy text-kuning" : "bg-white"}`}
            >
              {NAMA_JALUR[j]} ({pilihan[j]?.length ?? 0})
            </button>
          ))}
        </div>
      )}
      <p className="rounded-2xl bg-white/70 p-3 text-sm font-semibold">
        {keterangan[jalur]}
      </p>
      <section className="kartu p-4" aria-labelledby="judul-hari">
        <div className="flex items-center justify-between gap-2">
          <h2 id="judul-hari" className="font-display text-lg font-extrabold">
            Masa pendaftaran · hari {hari}/5
          </h2>
          <span className="chip bg-abu">
            {hari === 5 ? "Hari terakhir" : `${5 - hari} hari lagi`}
          </span>
        </div>
        <div
          className="mt-2 grid grid-cols-5 gap-1.5"
          role="group"
          aria-label="Pilih hari pendaftaran"
        >
          {[1, 2, 3, 4, 5].map((h) => (
            <button
              key={h}
              type="button"
              aria-pressed={hari === h}
              onClick={() => setHari(h)}
              className={`min-h-10 rounded-xl border-2 border-navy text-sm font-extrabold ${hari === h ? "bg-navy text-kuning" : h < hari ? "bg-abu" : "bg-white"}`}
            >
              H{h}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs font-semibold text-redup">
          Pendaftar lain masuk bertahap. Pantau pergerakan batas sementara (▲
          naik, ▼ turun) sebelum mengirim pilihanmu. Kamu boleh mengirim di hari
          mana pun.
        </p>
      </section>
      <DaftarJalur
        key={jalur}
        sesi={sesi}
        jalur={jalur}
        hari={hari}
        pilihan={pilihan[jalur] ?? []}
        setPilihan={(x) => setPilihan({ ...pilihan, [jalur]: x })}
      />
      <div className="fixed inset-x-0 bottom-0 z-30 border-t-[3px] border-navy bg-kuning/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto max-w-md">
          <button
            type="button"
            className="tombol w-full"
            onClick={() => {
              for (const j of jalurList) sesi.setPilihan(j, pilihan[j] ?? []);
              onKirim();
            }}
          >
            {jalurList.every((j) => !pilihan[j]?.length)
              ? "Lewati jalur ini"
              : sesi.harian.selesaiMinggu
                ? "Kirim pendaftaran & tutup minggu"
                : "Kirim pendaftaran"}
          </button>
        </div>
      </div>
    </main>
  );
}
