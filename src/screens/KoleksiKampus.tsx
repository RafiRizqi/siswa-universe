import { useDeferredValue, useMemo, useState } from "react";
import { PetaNusantara } from "../components/PetaNusantara";
import { Kembali } from "../components/ui";
import {
  namaKampus,
  type JenisPT,
  type Kampus,
  type Katalog,
  type Kategori,
} from "../engine";
import { Ikon } from "../components/Ikon";
import { kosmetikById } from "../game/meta";
import {
  klaimMilestone,
  statusMilestone,
  statusProdi,
  type Profil,
  type StatusProdi,
} from "../game/profil";
import { bunyi } from "../lib/suara";
import { bulat } from "../lib/teks";

const URUTAN_KATEGORI: Kategori[] = [1, 2, 3, 4, 5, "SV", 6];
const NAMA_KATEGORI: Record<string, string> = {
  "1": "Tier 1 · Top",
  "2": "Tier 2",
  "3": "Tier 3",
  "4": "Tier 4",
  "5": "Tier 5",
  SV: "Seni & Vokasi",
  "6": "Tier 6 · Regional",
};
// warna lencana monogram per tier (bukan logo resmi kampus)
const WARNA_KATEGORI: Record<string, string> = {
  "1": "bg-navy text-kuning",
  "2": "bg-ungu text-white",
  "3": "bg-koral text-navy",
  "4": "bg-tosca text-navy",
  "5": "bg-kuning text-navy",
  SV: "bg-ungu-muda text-navy",
  "6": "bg-biru-muda text-navy",
};

const INFO_STATUS: Record<
  StatusProdi,
  { label: string; kelas: string; titik: string }
> = {
  almamater: {
    label: "Almamater",
    kelas: "bg-tosca text-navy",
    titik: "bg-tosca border-navy",
  },
  lolos: {
    label: "Lolos",
    kelas: "bg-tosca-muda text-navy",
    titik: "bg-tosca-muda border-navy",
  },
  gagal: {
    label: "Belum tembus",
    kelas: "bg-koral-muda text-navy",
    titik: "bg-koral-muda border-koral",
  },
  belum: {
    label: "Belum dicoba",
    kelas: "bg-abu text-redup",
    titik: "bg-white border-redup/40",
  },
};

type Saring = "semua" | "tembus" | "gagal" | "belum";
const tembus = (s: StatusProdi) => s === "almamater" || s === "lolos";

function monogram(k: Kampus) {
  const n = k.nama.replace(
    /^(Universitas|Institut|Politeknik|Sekolah Tinggi)\s+/i,
    "",
  );
  if (/^[A-Z]{2,6}$/.test(k.nama)) return k.nama.slice(0, 4);
  const kata = n.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w));
  return (
    kata.length > 1
      ? kata
          .slice(0, 3)
          .map((w) => w[0])
          .join("")
      : n.slice(0, 3)
  ).toUpperCase();
}

function Bar({ nilai, total }: { nilai: number; total: number }) {
  return (
    <span
      className="block h-2.5 overflow-hidden rounded-full border-2 border-navy bg-white"
      role="img"
      aria-label={`${nilai} dari ${total}`}
    >
      <span
        className="block h-full bg-tosca"
        style={{ width: `${total ? (nilai / total) * 100 : 0}%` }}
      />
    </span>
  );
}

export function KoleksiKampus({
  profil,
  kat,
  onKembali,
  setProfil,
}: {
  profil: Profil;
  kat: Katalog;
  onKembali: () => void;
  setProfil: (p: Profil) => void;
}) {
  const milestone = useMemo(() => statusMilestone(profil, kat), [profil, kat]);
  // buka di jenis kampus tempat kelulusan terakhir
  const [jenis, setJenis] = useState<JenisPT>(
    () =>
      kat.kampusById.get(
        profil.riwayat[profil.riwayat.length - 1]?.kampusId ?? "",
      )?.jenis ?? "PTN",
  );
  const [saring, setSaring] = useState<Saring>("semua");
  const [cari, setCari] = useState("");
  const cariTertunda = useDeferredValue(cari);
  const [buka, setBuka] = useState<string | null>(null);

  // status setiap prodi dihitung sekali
  const status = useMemo(
    () => new Map(kat.prodi.map((p) => [p.id, statusProdi(profil, p.id)])),
    [kat, profil],
  );
  const prodiKampus = useMemo(() => {
    const m = new Map<string, typeof kat.prodi>();
    for (const p of kat.prodi)
      m.set(p.kampusId, [...(m.get(p.kampusId) ?? []), p]);
    return m;
  }, [kat]);

  const { rPTN, rPTS } = useMemo(() => {
    const ringkas = (j: JenisPT) => {
      const ks = kat.kampus.filter((k) => k.jenis === j);
      const ps = ks.flatMap((k) => prodiKampus.get(k.id) ?? []);
      return {
        kampus: ks.length,
        kampusTembus: ks.filter((k) =>
          (prodiKampus.get(k.id) ?? []).some((p) => tembus(status.get(p.id)!)),
        ).length,
        prodi: ps.length,
        prodiTembus: ps.filter((p) => tembus(status.get(p.id)!)).length,
        dicoba: ps.filter((p) => status.get(p.id) !== "belum").length,
      };
    };
    return { rPTN: ringkas("PTN"), rPTS: ringkas("PTS") };
  }, [kat, prodiKampus, status]);
  const r = jenis === "PTN" ? rPTN : rPTS;

  const grup = useMemo(() => {
    const q = cariTertunda.trim().toLowerCase();
    return URUTAN_KATEGORI.map((kategori) => {
      const semuaKampus = kat.kampus.filter(
        (k) => k.jenis === jenis && k.kategori === kategori,
      );
      const kampus = semuaKampus
        .map((k) => {
          const semuaProdi = prodiKampus.get(k.id) ?? [];
          const cocokNama = `${k.nama} ${namaKampus(k.nama)}`
            .toLowerCase()
            .includes(q);
          const prodi = semuaProdi.filter((p) => {
            const s = status.get(p.id)!;
            const lolosSaring =
              saring === "semua" ||
              (saring === "tembus" ? tembus(s) : s === saring);
            return (
              lolosSaring &&
              (!q || cocokNama || p.nama.toLowerCase().includes(q))
            );
          });
          return {
            k,
            semuaProdi,
            prodi,
            jumlahTembus: semuaProdi.filter((p) => tembus(status.get(p.id)!))
              .length,
          };
        })
        .filter((x) => x.prodi.length > 0);
      const prodiTier = semuaKampus.flatMap((k) => prodiKampus.get(k.id) ?? []);
      return {
        kategori,
        kampus,
        total: prodiTier.length,
        tembus: prodiTier.filter((p) => tembus(status.get(p.id)!)).length,
      };
    }).filter((g) => g.kampus.length > 0);
  }, [kat, jenis, saring, cariTertunda, status, prodiKampus]);

  const adaHasil = grup.length > 0;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-10 pt-5">
      <header className="flex items-center justify-between">
        <Kembali onClick={onKembali} label="Beranda" />
        <span className="chip bg-white">
          <Ikon nama="toga" className="mr-1 size-4" />{" "}
          {rPTN.prodiTembus + rPTS.prodiTembus} prodi ditembus
        </span>
      </header>
      <div>
        <h1 className="font-display text-3xl font-extrabold leading-tight">
          Koleksi Kampus
        </h1>
        <p className="text-sm font-semibold text-redup">
          Semua kampus dan prodi yang bisa kamu rebut. Tembus seleksi untuk
          mengisi koleksimu.
        </p>
      </div>

      <PetaNusantara
        kampus={kat.kampus}
        status={(k) => {
          const ps = prodiKampus.get(k.id) ?? [];
          if (ps.some((p) => tembus(status.get(p.id)!))) return "tembus";
          return ps.some((p) => status.get(p.id) !== "belum")
            ? "dicoba"
            : "belum";
        }}
      />

      <section className="kartu p-4" aria-labelledby="judul-milestone">
        <h2
          id="judul-milestone"
          className="font-display text-lg font-extrabold"
        >
          Milestone koleksi
        </h2>
        <ul className="mt-2 flex flex-col gap-1.5">
          {milestone.map((m) => (
            <li
              key={m.id}
              className={`flex items-center gap-2 rounded-xl border-2 border-navy px-3 py-2 text-sm ${m.diklaim ? "bg-abu" : m.tercapai ? "bg-kuning-muda" : "bg-white"}`}
            >
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{m.nama}</span>
                <span className="block text-xs font-semibold text-redup">
                  {m.ket} Hadiah: {m.tiket} tiket
                  {m.kosmetik ? ` + ${kosmetikById.get(m.kosmetik)?.nama}` : ""}
                </span>
              </span>
              {m.diklaim ? (
                <span className="text-xs font-extrabold">Diklaim ✓</span>
              ) : (
                <button
                  type="button"
                  className="tombol min-h-10 shrink-0 px-3 text-sm"
                  disabled={!m.tercapai}
                  onClick={() => {
                    setProfil(klaimMilestone(profil, kat, m.id));
                    bunyi("koin");
                  }}
                >
                  {m.tercapai ? "Klaim" : "Terkunci"}
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div
        className="grid grid-cols-2 gap-2"
        role="tablist"
        aria-label="Jenis kampus"
      >
        {(
          [
            ["PTN", rPTN],
            ["PTS", rPTS],
          ] as const
        ).map(([j, x]) => (
          <button
            key={j}
            type="button"
            role="tab"
            aria-selected={jenis === j}
            onClick={() => {
              setJenis(j);
              setBuka(null);
            }}
            className={`flex min-h-14 flex-col items-center justify-center rounded-2xl border-[3px] border-navy ${jenis === j ? "bg-navy text-kuning" : "bg-white"}`}
          >
            <span className="font-display text-lg font-extrabold leading-none">
              {j}
            </span>
            <span className="text-xs font-bold opacity-80">
              {x.prodiTembus}/{x.prodi} prodi
            </span>
          </button>
        ))}
      </div>

      <section className="kartu p-4" aria-label={`Ringkasan ${jenis}`}>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-tosca-muda p-2">
            <p className="font-display text-2xl font-extrabold">
              {r.kampusTembus}
            </p>
            <p className="text-[11px] font-bold text-redup">
              dari {r.kampus} kampus ditembus
            </p>
          </div>
          <div className="rounded-xl bg-tosca-muda p-2">
            <p className="font-display text-2xl font-extrabold">
              {r.prodiTembus}
            </p>
            <p className="text-[11px] font-bold text-redup">
              dari {r.prodi} prodi ditembus
            </p>
          </div>
          <div className="rounded-xl bg-abu p-2">
            <p className="font-display text-2xl font-extrabold">{r.dicoba}</p>
            <p className="text-[11px] font-bold text-redup">
              prodi pernah didaftar
            </p>
          </div>
        </div>
        <div className="mt-3">
          <Bar nilai={r.prodiTembus} total={r.prodi} />
        </div>
        <ul
          className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-xs font-bold"
          aria-label="Keterangan warna"
        >
          {(Object.keys(INFO_STATUS) as StatusProdi[]).map((s) => (
            <li key={s} className="flex items-center gap-1.5">
              <span
                className={`inline-block size-3 rounded-full border-2 ${INFO_STATUS[s].titik}`}
                aria-hidden
              />{" "}
              {INFO_STATUS[s].label}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3" aria-label="Saring koleksi">
        <label htmlFor="cari-koleksi" className="sr-only">
          Cari kampus atau prodi
        </label>
        <input
          id="cari-koleksi"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari kampus atau prodi…"
          className="min-h-12 w-full rounded-2xl border-[3px] border-navy bg-white px-4 font-semibold"
        />
        <div
          className="grid grid-cols-4 gap-1.5"
          role="group"
          aria-label="Status"
        >
          {(
            [
              ["semua", "Semua"],
              ["tembus", "Ditembus"],
              ["gagal", "Belum tembus"],
              ["belum", "Belum dicoba"],
            ] as const
          ).map(([v, l]) => (
            <button
              key={v}
              type="button"
              aria-pressed={saring === v}
              onClick={() => setSaring(v)}
              className={`min-h-11 rounded-xl border-2 border-navy px-1 text-xs font-bold leading-tight ${saring === v ? "bg-navy text-kuning" : "bg-white"}`}
            >
              {l}
            </button>
          ))}
        </div>
      </section>

      {!adaHasil && (
        <p className="kartu p-4 text-sm font-bold">
          {saring === "tembus" && !cari
            ? `Belum ada prodi ${jenis} yang kamu tembus. Selesaikan satu permainan untuk mulai mengisi koleksi.`
            : "Tidak ada yang cocok dengan pencarianmu."}
        </p>
      )}

      {grup.map((g) => (
        <section
          key={String(g.kategori)}
          aria-labelledby={`tier-${g.kategori}`}
          className="flex flex-col gap-2"
        >
          <div className="flex items-end justify-between gap-2 px-1">
            <h2
              id={`tier-${g.kategori}`}
              className="font-display text-lg font-extrabold"
            >
              {NAMA_KATEGORI[String(g.kategori)]}
            </h2>
            <span className="text-xs font-bold text-redup">
              {g.tembus}/{g.total} prodi
            </span>
          </div>
          <ul className="flex flex-col gap-2">
            {g.kampus.map(({ k, semuaProdi, prodi, jumlahTembus }) => {
              const terbuka = buka === k.id || !!cari.trim();
              const tuntas = jumlahTembus === semuaProdi.length;
              return (
                <li
                  key={k.id}
                  className="rounded-2xl border-[3px] border-navy bg-white"
                >
                  <button
                    type="button"
                    aria-expanded={terbuka}
                    onClick={() => setBuka(buka === k.id ? null : k.id)}
                    className="flex w-full items-center gap-3 p-3 text-left"
                  >
                    <span
                      className={`flex size-12 shrink-0 items-center justify-center rounded-xl border-2 border-navy font-display text-xs font-extrabold tracking-tight ${jumlahTembus ? WARNA_KATEGORI[String(k.kategori)] : "border-dashed bg-abu text-redup"}`}
                      aria-hidden
                    >
                      {monogram(k)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate font-bold">
                          {namaKampus(k.nama)}
                        </span>
                        {tuntas && (
                          <span className="chip shrink-0 bg-kuning px-2 text-[10px]">
                            TUNTAS
                          </span>
                        )}
                      </span>
                      <span
                        className="mt-1 flex flex-wrap gap-1"
                        aria-label={`${jumlahTembus} dari ${semuaProdi.length} prodi ditembus`}
                      >
                        {semuaProdi.map((p) => (
                          <span
                            key={p.id}
                            className={`inline-block size-2.5 rounded-full border-2 ${INFO_STATUS[status.get(p.id)!].titik}`}
                          />
                        ))}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-display text-lg font-extrabold leading-none">
                        {jumlahTembus}/{semuaProdi.length}
                      </span>
                      <span className="text-[11px] font-bold text-redup">
                        {terbuka ? "Tutup ▲" : "Lihat ▼"}
                      </span>
                    </span>
                  </button>
                  {terbuka && (
                    <ul className="flex flex-col gap-1.5 border-t-2 border-navy/15 p-3 pt-2">
                      {prodi.map((p) => {
                        const s = status.get(p.id)!;
                        const j = profil.jejak?.[p.id];
                        const ket =
                          s === "gagal" && j?.selisihTerbaik != null
                            ? `Paling dekat: kurang ${bulat(Math.max(1, -j.selisihTerbaik))} poin · ${j.coba}× daftar`
                            : s === "lolos" || s === "almamater"
                              ? `Lolos ${j?.lolos ?? 1}× dari ${j?.coba ?? 1}× daftar${s === "lolos" ? " · kursi dilepas karena lolos Mandiri" : ""}`
                              : s === "gagal"
                                ? `${j?.coba ?? 1}× daftar`
                                : p.butuhPortofolio
                                  ? "Butuh portofolio"
                                  : p.rumpun === "saintek"
                                    ? "Saintek"
                                    : "Soshum";
                        return (
                          <li
                            key={p.id}
                            className="flex items-center gap-2 rounded-xl bg-abu/60 px-2.5 py-2"
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-bold">
                                {p.nama}
                              </span>
                              <span className="block text-xs font-semibold text-redup">
                                {ket}
                              </span>
                            </span>
                            <span
                              className={`chip shrink-0 border-2 px-2 text-[11px] ${INFO_STATUS[s].kelas}`}
                            >
                              {s === "almamater" && (
                                <Ikon nama="toga" className="mr-1 size-3.5" />
                              )}
                              {INFO_STATUS[s].label}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}
