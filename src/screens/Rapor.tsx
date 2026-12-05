import { useEffect, useMemo, useState } from "react";
import { namaKampus, SUBTES, type Hasil } from "../engine";
import { Karakter } from "../components/Karakter";
import type { Sesi } from "../game/sesi";
import { tautanTantangan } from "../game/simpanan";
import { bunyi } from "../lib/suara";
import { bulat, NAMA_JALUR } from "../lib/teks";
import { Konfeti, usePengaturan } from "../components/ui";

function QR({ teks, ukuran = 80 }: { teks: string; ukuran?: number }) {
  const [m, setM] = useState<boolean[][] | null>(null);
  useEffect(() => {
    let aktif = true;
    import("../lib/kartuPng")
      .then(({ matriksQR }) => {
        if (aktif) setM(matriksQR(teks));
      })
      .catch(() => {});
    return () => {
      aktif = false;
    };
  }, [teks]);
  const n = (m?.length ?? 21) + 4;
  const d = useMemo(() => {
    if (!m) return "";
    const bagian: string[] = [];
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m[r].length; c++) {
        if (m[r][c]) bagian.push(`M${c + 2},${r + 2}h1v1h-1z`);
      }
    }
    return bagian.join("");
  }, [m]);
  return (
    <svg
      viewBox={`0 0 ${n} ${n}`}
      width={ukuran}
      height={ukuran}
      className="shrink-0 rounded-lg border-[3px] border-navy bg-white"
      role="img"
      aria-label="Kode QR tantangan angkatan"
      shapeRendering="crispEdges"
    >
      <rect width={n} height={n} fill="#fff" />
      {d && <path d={d} fill="#13183A" />}
    </svg>
  );
}

// Detik-detik pengumuman: jam menuju 15.00, antre server, grup kelas heboh, lalu geser untuk membuka.
type Tahap = "jam" | "antre" | "siap";
function Pengumuman({
  jalur,
  nama,
  teman,
  animasi,
  onBuka,
}: {
  jalur: string;
  nama: string;
  teman: string[];
  animasi: boolean;
  onBuka: () => void;
}) {
  const [tahap, setTahap] = useState<Tahap>(animasi ? "jam" : "siap");
  const [detik, setDetik] = useState(57);
  const [antre, setAntre] = useState(12_304);
  const [chat, setChat] = useState(0);
  const [v, setV] = useState(0);
  const pesan = useMemo(
    () => [
      { dari: teman[0] ?? "Raka", teks: "SERVERNYA DOWN?? 😭" },
      { dari: "Nadia", teks: "aku gemeteran, belum berani buka…" },
      { dari: teman[1] ?? "Salsa", teks: "refresh terus jangan ditutup!!" },
      { dari: "Bima", teks: `${nama.split(" ")[0]}, udah buka belum? 👀` },
    ],
    [teman, nama],
  );
  useEffect(() => {
    if (tahap === "jam") {
      if (detik >= 60) {
        const t = setTimeout(() => setTahap("antre"), 500);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => setDetik((d) => d + 1), 750);
      return () => clearTimeout(t);
    }
    if (tahap === "antre") {
      if (antre <= 0) {
        const t = setTimeout(() => setTahap("siap"), 400);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => {
        setAntre((a) => Math.max(0, Math.floor(a * 0.55 - 120)));
        setChat((c) => Math.min(pesan.length, c + 1));
      }, 550);
      return () => clearTimeout(t);
    }
  }, [tahap, detik, antre, pesan.length]);
  useEffect(() => {
    if (v >= 100) {
      bunyi("sobek");
      const t = setTimeout(onBuka, 250);
      return () => clearTimeout(t);
    }
  }, [v, onBuka]);
  const jam = `14:59:${String(Math.min(59, detik)).padStart(2, "0")}`;
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-navy px-6 text-center text-white">
      <p className="text-sm font-extrabold tracking-[0.3em] text-kuning">
        PENGUMUMAN {jalur.toUpperCase()}
      </p>
      {tahap === "jam" && (
        <>
          <p
            className="font-display text-6xl font-extrabold tabular-nums"
            aria-live="polite"
          >
            {detik >= 60 ? "15:00:00" : jam}
          </p>
          <p className="anim-detak text-4xl" aria-hidden>
            ❤️
          </p>
          <p className="max-w-xs text-sm font-semibold text-white/80">
            Hasil diumumkan tepat pukul 15.00. Jantungmu berdegup kencang.
          </p>
        </>
      )}
      {tahap === "antre" && (
        <>
          <p className="font-display text-2xl font-extrabold">
            Memuat halaman pengumuman…
          </p>
          <div className="w-full max-w-xs rounded-2xl border-2 border-white/30 bg-white/10 p-3 text-left">
            <p className="text-xs font-bold text-white/70">Antrean server</p>
            <p className="font-display text-3xl font-extrabold tabular-nums">
              {antre.toLocaleString("id-ID")}
            </p>
            <p className="text-xs font-semibold text-white/70">
              orang di depanmu
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full w-full origin-left rounded-full bg-kuning transition-transform duration-500"
                style={{
                  transform: `scaleX(${Math.max(0, Math.min(1, 1 - antre / 12_304))})`,
                }}
              />
            </div>
          </div>
          <div
            className="flex w-full max-w-xs flex-col gap-1.5 text-left"
            aria-label="Grup kelas"
          >
            <p className="text-[11px] font-extrabold tracking-wider text-white/60">
              💬 GRUP XII · {chat} pesan baru
            </p>
            {pesan.slice(0, chat).map((m, i) => (
              <p
                key={i}
                className="anim-pop w-fit max-w-full rounded-2xl rounded-tl-none bg-white px-3 py-1.5 text-sm font-semibold text-navy"
              >
                <span
                  className={`block text-[11px] font-extrabold ${m.dari === "Nadia" ? "text-tosca-tua" : m.dari === "Bima" ? "text-koral" : "text-ungu"}`}
                >
                  {m.dari}
                </span>
                {m.teks}
              </p>
            ))}
          </div>
        </>
      )}
      {tahap === "siap" && (
        <>
          <h1 className="font-display text-4xl font-extrabold leading-tight">
            Hasil seleksi {nama.split(" ")[0]} sudah keluar.
          </h1>
          <p className="max-w-xs text-sm font-semibold text-white/80">
            Tarik napas. Apa pun hasilnya, perjuanganmu tahun ini nyata.
          </p>
          <div className="w-full max-w-xs">
            <label
              htmlFor="geser-buka"
              className="mb-2 block text-sm font-bold"
            >
              Geser untuk membuka hasil →
            </label>
            <input
              id="geser-buka"
              type="range"
              min={0}
              max={100}
              value={v}
              onChange={(e) => setV(Number(e.target.value))}
              onPointerUp={() => v < 100 && setV(0)}
              onKeyUp={(e) => e.key === "Enter" && setV(100)}
              className="h-14 w-full cursor-grab accent-kuning"
              aria-valuetext={`${v}%`}
            />
            <button
              type="button"
              className="mt-3 text-sm font-bold underline"
              onClick={() => setV(100)}
            >
              Buka langsung
            </button>
          </div>
        </>
      )}
      {tahap !== "siap" && (
        <button
          type="button"
          className="text-sm font-bold text-white/70 underline"
          onClick={() => setTahap("siap")}
        >
          Lewati ke hasil
        </button>
      )}
    </main>
  );
}

export function Rapor({
  sesi,
  hasil,
  onLanjut,
  labelLanjut,
  pengumuman = false,
  bingkai,
  gelar,
  onToast,
}: {
  sesi: Sesi;
  hasil: Hasil;
  onLanjut: () => void;
  labelLanjut: string;
  pengumuman?: boolean;
  bingkai?: string[];
  gelar?: string;
  onToast?: (t: string) => void;
}) {
  const pengaturan = usePengaturan();
  const [buka, setBuka] = useState(!pengumuman);
  const [membuat, setMembuat] = useState(false);
  const p = sesi.pemain;
  const lolos = hasil.diterima;
  const kat = hasil.prodiId
    ? sesi.kat.kampusById.get(sesi.kat.prodiById.get(hasil.prodiId)!.kampusId)
    : undefined;
  const konfeti = !lolos
    ? 0
    : kat?.jenis === "PTN"
      ? (({ 1: 140, 2: 100, 3: 70 } as Record<string, number>)[
          String(kat.kategori)
        ] ?? 45)
      : 35;
  const warnaKonfeti =
    kat?.jenis === "PTN" && kat.kategori === 1
      ? ["#FFD43B", "#E8B931", "#FFFFFF", "#FF6B57"]
      : undefined;
  useEffect(() => {
    if (buka && pengumuman) bunyi(lolos ? "meriah" : "gagal");
  }, [buka, pengumuman, lolos]);
  if (!buka)
    return (
      <Pengumuman
        jalur={NAMA_JALUR[hasil.jalur]}
        nama={p.nama}
        teman={sesi.angkatan.agen
          .slice(1, 3)
          .map((a) => a.pemain.nama.split(" ")[0])}
        animasi={pengaturan.animasi}
        onBuka={() => setBuka(true)}
      />
    );
  // hasil teman asli di jalur yang sama
  const kabarTeman = sesi.temanAsli.flatMap((a) => {
    const h = a.hasil.find((x) => x.jalur === hasil.jalur);
    if (!h) return [];
    const nm = h.diterima && h.prodiId ? sesi.namaProdi(h.prodiId) : null;
    return [
      {
        nama: a.pemain.nama,
        lolos: h.diterima,
        teks: nm ? `${namaKampus(nm.kampus)} · ${nm.prodi}` : "belum lolos",
      },
    ];
  });
  const pid = hasil.prodiId ?? hasil.pilihanTerdekat;
  const n = pid ? sesi.namaProdi(pid) : null;
  const batas = hasil.nilaiBatas;
  const adaBatas = batas !== undefined && Number.isFinite(batas);
  const selisih = adaBatas ? hasil.skor - batas! : 0;
  // posisi pada bar skor
  const lo = adaBatas ? Math.min(hasil.skor, batas!) * 0.92 : 0;
  const hi = adaBatas ? Math.max(hasil.skor, batas!) * 1.04 : 1;
  const pos = (v: number) =>
    `${Math.max(4, Math.min(96, ((v - lo) / Math.max(1e-9, hi - lo)) * 100))}%`;
  const bg = lolos ? "bg-kuning" : "bg-indigo text-white";

  const gayaBingkai = bingkai?.length
    ? {
        borderImage: `linear-gradient(135deg, ${bingkai.length > 1 ? bingkai.join(", ") : `${bingkai[0]}, ${bingkai[0]}`}) 1`,
        borderWidth: 8,
        borderStyle: "solid",
      }
    : undefined;

  return (
    <main className={`min-h-dvh ${bg}`}>
      {konfeti > 0 && pengumuman && (
        <Konfeti jumlah={konfeti} warna={warnaKonfeti} />
      )}
      <div className="mx-auto flex max-w-md flex-col gap-4 px-4 pb-10 pt-6">
        <header className="flex items-center justify-between gap-2">
          <span
            className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 font-display font-extrabold tracking-widest ${lolos ? "bg-navy text-kuning" : "bg-kuning text-navy"}`}
          >
            SISWA VERSE
          </span>
          <span
            className={`chip min-w-0 truncate text-xs ${lolos ? "bg-white" : "border-white"}`}
          >
            Angkatan #{sesi.nomorAngkatan} · {NAMA_JALUR[hasil.jalur]}
          </span>
        </header>

        <section className="relative h-56">
          <div className="anim-bob absolute bottom-0 left-0">
            <Karakter
              pose={lolos ? "senang" : "semangat"}
              className="h-52 w-44"
              label={
                lolos
                  ? "Karakter melompat gembira"
                  : "Karakter mengepalkan tangan, siap berjuang lagi"
              }
            />
          </div>
          <div
            className="anim-stamp absolute right-0 top-4 rounded-3xl border-[5px] border-navy bg-white px-4 py-2 text-navy shadow-[6px_6px_0_var(--color-navy)]"
            style={{ transform: "rotate(-6deg)" }}
          >
            <p
              className="font-display text-4xl font-extrabold leading-[0.95] tracking-tight"
              style={{
                textShadow: `3px 3px 0 ${lolos ? "#FF6B57" : "#2EC4B6"}`,
              }}
            >
              {lolos ? (
                "DITERIMA!"
              ) : (
                <>
                  BELUM
                  <br />
                  DITERIMA
                </>
              )}
            </p>
          </div>
        </section>

        <section
          className="kartu anim-pop flex flex-col gap-4 p-5 text-navy"
          style={{ animationDelay: "0.5s", ...gayaBingkai }}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-extrabold">
              {lolos ? "SELAMAT" : "SEMANGAT"}, {p.nama.toUpperCase()}!
            </p>
            <span className="shrink-0 whitespace-nowrap rounded-lg bg-abu px-2 py-1 font-mono text-xs font-bold">
              ID {p.id}
            </span>
          </div>
          {n ? (
            lolos ? (
              <div>
                <p className="font-display text-3xl font-extrabold leading-tight">
                  {namaKampus(n.kampus)}
                </p>
                <p className="font-semibold text-redup">{n.prodi}</p>
                {gelar && (
                  <p className="mt-2 mr-2 inline-flex rounded-full border-2 border-navy bg-ungu px-3 py-1 text-sm font-extrabold text-white">
                    ★ {gelar}
                  </p>
                )}
                {hasil.pilihanKe && hasil.rincian && (
                  <p className="mt-2 inline-flex rounded-full border-2 border-navy bg-tosca-muda px-3 py-1 text-sm font-extrabold">
                    Diterima di pilihan ke-{hasil.pilihanKe} dari{" "}
                    {hasil.rincian.length}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-koral bg-koral-muda p-3">
                <p className="text-sm font-extrabold">
                  Tidak lolos di semua pilihan {NAMA_JALUR[hasil.jalur]}.
                </p>
                <p className="mt-1 text-sm font-semibold">
                  Paling dekat: {namaKampus(n.kampus)} · {n.prodi}
                </p>
              </div>
            )
          ) : (
            <p className="font-bold">
              Tidak ada pilihan yang memenuhi syarat di jalur ini.
            </p>
          )}

          {n && (
            <div className="grid grid-cols-2 gap-3">
              {lolos ? (
                <>
                  <div className="rounded-2xl border-[3px] border-navy bg-tosca p-3">
                    <p className="text-xs font-bold">Orang yang diterima</p>
                    <p className="font-display text-5xl font-extrabold leading-none">
                      ke-{hasil.urutanDiterima}
                    </p>
                    <p className="text-sm font-bold">
                      dari {hasil.kursi} kursi
                    </p>
                  </div>
                  <div className="rounded-2xl border-[3px] border-navy bg-koral p-3">
                    <p className="text-xs font-bold">Peringkat pendaftar</p>
                    <p className="font-display text-5xl font-extrabold leading-none">
                      #{hasil.peringkatPendaftar}
                    </p>
                    <p className="text-sm font-bold">
                      dari {hasil.jumlahPeminat} peminat
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl border-[3px] border-navy bg-tosca p-3">
                    <p className="text-xs font-bold">Peringkat pendaftar</p>
                    <p className="font-display text-5xl font-extrabold leading-none">
                      #{hasil.peringkatPendaftar}
                    </p>
                    <p className="text-sm font-bold">
                      dari {hasil.jumlahPeminat} · {hasil.kursi} kursi
                    </p>
                  </div>
                  <div className="rounded-2xl border-[3px] border-navy bg-kuning p-3">
                    <p className="text-xs font-bold">
                      {adaBatas && -selisih <= batas! * 0.05
                        ? "Tinggal sedikit lagi"
                        : "Selisih ke nilai batas"}
                    </p>
                    <p className="font-display text-5xl font-extrabold leading-none">
                      {adaBatas ? bulat(Math.max(1, -selisih)) : "—"}
                    </p>
                    <p className="text-sm font-bold">poin lagi untuk lolos</p>
                  </div>
                </>
              )}
            </div>
          )}

          {hasil.rincian && hasil.rincian.length > 0 && (
            <div>
              <p className="text-xs font-extrabold tracking-wider text-redup">
                STATUS SETIAP PILIHAN
              </p>
              <ol className="mt-1 flex flex-col gap-1.5">
                {hasil.rincian.map((r, i) => {
                  const nm = sesi.namaProdi(r.prodiId);
                  const batasOk = Number.isFinite(r.nilaiBatas);
                  // pilihan setelah pilihan yang lolos tidak lagi diproses (sudah diterima di prioritas lebih tinggi)
                  const dilewati = !!hasil.pilihanKe && i + 1 > hasil.pilihanKe;
                  return (
                    <li
                      key={r.prodiId}
                      className={`flex items-center gap-2 rounded-xl border-2 border-navy px-3 py-2 text-sm ${r.lolos ? "bg-tosca-muda" : dilewati ? "bg-abu" : "bg-white"}`}
                    >
                      <span className="w-5 font-display font-extrabold">
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">
                          {namaKampus(nm.kampus)}
                        </span>
                        <span className="block truncate text-xs font-semibold text-redup">
                          {nm.prodi}
                        </span>
                        <span className="block text-xs font-bold">
                          Batas{" "}
                          {batasOk && r.nilaiBatas > 0
                            ? bulat(r.nilaiBatas)
                            : "tanpa batas minimum"}{" "}
                          · skormu {bulat(r.skor)}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-extrabold">
                        {r.lolos
                          ? "LOLOS"
                          : dilewati
                            ? "Tidak diproses"
                            : "Tidak lolos"}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {n && adaBatas && (
            <div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-redup">
                  Skor kamu{" "}
                  <span className="font-display text-2xl font-extrabold text-navy">
                    {bulat(hasil.skor)}
                  </span>
                </p>
                <span
                  className={`chip ${selisih >= 0 ? "bg-tosca-muda" : "bg-koral-muda"}`}
                >
                  {selisih >= 0 ? "+" : "−"}
                  {bulat(Math.abs(selisih))} dari batas
                </span>
              </div>
              <div
                className="relative mt-2 h-16"
                aria-label={`Skor ${bulat(hasil.skor)}, nilai batas ${bulat(batas!)}`}
                role="img"
              >
                <span
                  className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-xs font-bold text-redup"
                  style={{ left: pos(batas!) }}
                >
                  Batas {bulat(batas!)}
                </span>
                <div className="absolute inset-x-0 top-6 h-4 overflow-hidden rounded-full border-[3px] border-navy bg-abu">
                  <div
                    className={`anim-grow h-full ${lolos ? "bg-tosca" : "bg-koral"}`}
                    style={{ width: pos(hasil.skor) }}
                  />
                </div>
                <span
                  className="absolute top-[18px] h-8 w-1 -translate-x-1/2 rounded bg-navy"
                  style={{ left: pos(batas!) }}
                />
                <span
                  className="absolute top-[18px] size-7 -translate-x-1/2 rounded-full border-[3px] border-navy bg-kuning"
                  style={{ left: pos(hasil.skor) }}
                />
                <span
                  className="absolute top-12 -translate-x-1/2 text-xs font-extrabold"
                  style={{ left: pos(hasil.skor) }}
                >
                  Kamu
                </span>
              </div>
            </div>
          )}

          {p.skorUTBK && hasil.jalur !== "SNBP" && (
            <div>
              <p className="flex items-center justify-between text-xs font-extrabold tracking-wider text-redup">
                <span>RINCIAN SKOR UTBK</span>
                {sesi.hasilHariH && !sesi.hasilHariH.serah && (
                  <span className="rounded-full bg-kuning-muda px-2 py-0.5 tracking-normal text-navy">
                    Hari H: {sesi.hasilHariH.benar}/{sesi.hasilHariH.total}{" "}
                    benar
                  </span>
                )}
              </p>
              <div className="mt-1 grid grid-cols-7 gap-1">
                {SUBTES.map((k) => (
                  <div key={k} className="rounded-lg bg-abu py-1.5 text-center">
                    <p className="text-[10px] font-bold text-redup">{k}</p>
                    <p className="text-sm font-extrabold">{p.skorUTBK![k]}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {kabarTeman.length > 0 && (
          <section
            className="kartu p-4 text-navy"
            aria-labelledby="judul-kabar"
          >
            <h2
              id="judul-kabar"
              className="font-display text-lg font-extrabold"
            >
              Kabar teman-temanmu di {NAMA_JALUR[hasil.jalur]}
            </h2>
            <ul className="mt-2 flex flex-col gap-1.5 text-sm">
              {kabarTeman.map((k) => (
                <li
                  key={k.nama}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 font-bold ${k.lolos ? "bg-tosca-muda" : "bg-abu"}`}
                >
                  <span>{k.nama}</span>
                  <span className="min-w-0 truncate text-right text-xs">
                    {k.teks}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {sesi.opsi.kapsul && sesi.selesai && (
          <section
            className="anim-pop rounded-3xl border-[3px] border-navy bg-white p-5 text-navy shadow-[5px_5px_0_var(--color-navy)]"
            style={{ animationDelay: "0.9s" }}
            aria-labelledby="judul-kapsul"
          >
            <p
              id="judul-kapsul"
              className="text-xs font-extrabold tracking-wider text-koral"
            >
              💌 KAPSUL WAKTU · DITULIS DI MINGGU {sesi.mingguMulai}
            </p>
            <blockquote className="mt-2 border-l-4 border-kuning pl-3 font-display text-xl font-extrabold leading-snug">
              “{sesi.opsi.kapsul}”
            </blockquote>
            <p className="mt-3 text-sm font-semibold text-redup">
              {sesi.manusia.akhir?.diterima
                ? "Dirimu yang dulu menulis ini tanpa tahu akhirnya. Hari ini kamu tahu: perjuanganmu sampai."
                : "Belum sesuai yang kamu tulis. Tapi orang yang menulis pesan ini sudah berjuang setahun penuh, dan perjuangannya belum selesai."}
            </p>
          </section>
        )}

        <section
          className={`flex items-center gap-4 rounded-3xl border-[3px] border-navy p-4 ${lolos ? "bg-navy text-white" : "bg-kuning text-navy"}`}
        >
          <QR teks={tautanTantangan(sesi.kode)} />
          <div className="min-w-0">
            <p
              className={`font-display text-2xl font-extrabold leading-tight ${lolos ? "text-kuning" : ""}`}
            >
              {lolos ? "Bisa ngalahin skorku?" : "Kamu bisa lebih baik?"}
            </p>
            <p className="text-sm font-semibold">
              Kode tantangan (angkatan & karakter sama):
            </p>
            <p className="font-mono text-base font-extrabold">{sesi.kode}</p>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            className="tombol-sekunder"
            disabled={membuat}
            onClick={async () => {
              setMembuat(true);
              try {
                const { buatKartuPng, bagikanAtauUnduh } = await import(
                  "../lib/kartuPng"
                );
                const blob = await buatKartuPng(sesi, hasil, {
                  gelar,
                  bingkai,
                });
                if (blob) {
                  const cara = await bagikanAtauUnduh(
                    blob,
                    `rapor-siswa-verse-${p.id}.png`,
                  );
                  onToast?.(
                    cara === "bagikan"
                      ? "Kartu dibagikan!"
                      : cara === "unduh"
                        ? "Kartu rapor disimpan."
                        : "Kartu batal disimpan.",
                  );
                } else onToast?.("Perangkat ini tidak bisa membuat gambar.");
              } finally {
                setMembuat(false);
              }
            }}
          >
            {membuat ? "Membuat…" : "Unduh / bagikan"}
          </button>
          <button
            type="button"
            className="tombol-sekunder"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  `Coba kalahkan hasilku di Siswa Verse! Kode tantangan: ${sesi.kode} ${tautanTantangan(sesi.kode)}`,
                );
                onToast?.("Kode tantangan disalin.");
              } catch {
                onToast?.(`Kode: ${sesi.kode}`);
              }
            }}
          >
            Salin kode
          </button>
        </div>

        <button type="button" className="tombol w-full" onClick={onLanjut}>
          {labelLanjut}
        </button>
      </div>
    </main>
  );
}
