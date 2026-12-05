import {
  KONDISI,
  OPSI_BY_ID,
  SUBTES,
  SUBTES_NAMA,
  TEMPAT,
  type Aksi,
} from "../engine";
import type { LaporanMinggu } from "../game/sesi";
import { labelAksi, labelBulan, rupiah } from "../lib/teks";

function Delta({
  label,
  d,
  buruk = false,
}: {
  label: string;
  d: number;
  buruk?: boolean;
}) {
  const r = Math.round(d * 10) / 10;
  if (Math.abs(r) < 0.1) return null;
  const baik = buruk ? r < 0 : r > 0;
  return (
    <li
      className={`flex justify-between rounded-xl px-3 py-2 text-sm font-bold ${baik ? "bg-tosca-muda" : "bg-koral-muda"}`}
    >
      <span>{label}</span>
      <span className="tabular-nums">
        {r > 0 ? "+" : "−"}
        {Math.abs(r).toLocaleString("id-ID")}
      </span>
    </li>
  );
}

const FRASA: Record<Aksi["id"], (a: Aksi) => string> = {
  belajar: (a) =>
    `belajar ${SUBTES_NAMA[a.subtes ?? "PU"].toLowerCase()} sendirian`,
  bimbel: (a) => `ikut kelas bimbel ${a.subtes}`,
  tugas: () => "mengerjakan PR dan tugas sekolah",
  kelompok: (a) => `belajar kelompok ${a.subtes} dengan teman`,
  istirahat: () => "beristirahat",
  hiburan: () => "jalan-jalan melepas penat",
  olahraga: () => "berolahraga sore",
  bantuOrtu: () => "membantu orang tua di rumah",
  kerja: () => "kerja sambilan",
  olimpiade: () => "latihan soal olimpiade",
  berkarya: () => "berlatih berkarya untuk portofolio",
  santai: () => "bersantai sejenak",
};

const frasa = (a: Aksi) => {
  const o = a.opsi ? OPSI_BY_ID.get(a.opsi) : undefined;
  if (!o) return FRASA[a.id](a);
  const label = o.label.charAt(0).toLowerCase() + o.label.slice(1);
  return `${label}${a.subtes && (a.id === "belajar" || a.id === "bimbel" || a.id === "kelompok") ? ` (${a.subtes})` : ""} di ${TEMPAT[o.tempat].nama.toLowerCase()}`;
};

const labelPendek = (a: Aksi) => {
  const o = a.opsi ? OPSI_BY_ID.get(a.opsi) : undefined;
  const dasar = o
    ? o.label.charAt(0).toLowerCase() + o.label.slice(1)
    : FRASA[a.id](a);
  return `${dasar}${a.subtes && (a.id === "belajar" || a.id === "bimbel" || a.id === "kelompok") ? ` ${a.subtes}` : ""}`;
};

function catatanHarian(l: LaporanMinggu): string {
  if (l.teks) return l.teks;
  if (l.paksa === "burnout")
    return "Seminggu ini kepalamu terasa penuh. Kamu hampir tidak bisa membuka buku sama sekali.";
  if (l.paksa === "sakit")
    return "Seminggu ini kamu terbaring di kamar. Ibu bolak-balik membawakan bubur dan obat.";
  if (l.aksi.length === 0) return "Minggu ini berlalu begitu saja.";
  if (l.aksi.length > 3) {
    // sistem harian: rangkum aksi yang paling sering
    const hitung = new Map<string, number>();
    for (const a of l.aksi)
      hitung.set(labelPendek(a), (hitung.get(labelPendek(a)) ?? 0) + 1);
    const top = [...hitung.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3);
    const daftar = top.map(([k, n]) => `${k} (${n}×)`);
    const kalimat =
      daftar.length > 1
        ? `${daftar.slice(0, -1).join(", ")}, dan ${daftar[daftar.length - 1]}`
        : daftar[0];
    return `${l.aksi.length} giliran minggu ini. Yang paling sering: ${kalimat}.`;
  }
  const [a, b, c] = l.aksi;
  if (a.opsi || b.opsi || c.opsi)
    return `Pertama kamu ${frasa(a)}. Lalu kamu ${frasa(b)}. Terakhir kamu ${frasa(c)}.`;
  return `Sepulang sekolah kamu ${FRASA[a.id](a)}. Malamnya kamu ${FRASA[b.id](b)}. Akhir pekan kamu ${FRASA[c.id](c)}.`;
}

export function LaporanSheet({
  laporan,
  onJawab,
  onTutup,
}: {
  laporan: LaporanMinggu;
  onJawab: (idx: number) => void;
  onTutup: () => void;
}) {
  const { sebelum: a, sesudah: b, keuangan: k } = laporan;
  const ev = laporan.event && !laporan.event.adegan ? laporan.event : undefined;
  const berubah =
    !laporan.paksa &&
    laporan.aksi.length <= 3 &&
    laporan.aksi.some((x, i) => x.id !== laporan.rencana[i]?.id);
  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-navy/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-laporan"
    >
      <div className="anim-naik max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-[3px] border-b-0 border-navy bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <p className="text-sm font-bold text-redup">
          Minggu {laporan.minggu} · {labelBulan(laporan.minggu)}
        </p>
        <h2 id="judul-laporan" className="font-display text-2xl font-extrabold">
          Catatan minggu ini
        </h2>
        <p className="mt-2 rounded-2xl bg-kuning-muda p-3 text-[15px] font-semibold leading-snug">
          {catatanHarian(laporan)}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {laporan.kondisi !== "normal" && (
            <span className="chip bg-abu">
              Kondisi: {KONDISI[laporan.kondisi].nama}
            </span>
          )}
          {laporan.momen && (
            <span className="chip bg-koral-muda">📅 {laporan.momen.nama}</span>
          )}
          {laporan.sinergi.map((sn) => (
            <span key={sn} className="chip bg-tosca">
              ✦ {sn}
            </span>
          ))}
        </div>
        {berubah && (
          <p className="mt-2 rounded-2xl bg-koral-muda p-3 text-sm font-bold">
            Rencana berubah:{" "}
            {laporan.rencana.map((x) => labelAksi(x.id)).join(" · ")} →{" "}
            {laporan.aksi.map((x) => labelAksi(x.id)).join(" · ")}
          </p>
        )}

        {laporan.ujian.map((u) => (
          <div key={u.jenis + u.teks} className="kartu mt-4 bg-kuning p-4">
            <p className="text-xs font-extrabold tracking-wider">
              {u.jenis.toUpperCase()}
            </p>
            <p className="mt-1 font-bold">{u.teks}</p>
          </div>
        ))}

        <ul className="mt-4 grid grid-cols-2 gap-2">
          {SUBTES.map((s) => (
            <Delta key={s} label={s} d={b.subtes[s] - a.subtes[s]} />
          ))}
          <Delta label="Nilai harian" d={b.mapel - a.mapel} />
          <Delta label="Prestasi" d={b.prestasi - a.prestasi} />
          <Delta label="Portofolio" d={b.portofolio - a.portofolio} />
          <Delta label="Stres" d={b.stres - a.stres} buruk />
          <Delta label="Kesehatan" d={b.kesehatan - a.kesehatan} />
          <Delta label="Motivasi" d={b.motivasi - a.motivasi} />
          <Delta label="Rel. keluarga" d={b.relKeluarga - a.relKeluarga} />
          <Delta label="Rel. teman" d={b.relTeman - a.relTeman} />
        </ul>

        {k && (
          <section
            className="mt-4 rounded-2xl border-[3px] border-navy p-3"
            aria-label="Keuangan minggu ini"
          >
            <p className="text-sm font-extrabold">Keuangan minggu ini</p>
            <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm">
              <dt className="text-redup">Saldo awal</dt>
              <dd className="text-right font-bold tabular-nums">
                {rupiah(k.awal)}
              </dd>
              {k.biayaAksi > 0 && (
                <>
                  <dt className="text-redup">
                    Ongkos, bimbel, jajan & belanja
                  </dt>
                  <dd className="text-right font-bold tabular-nums text-koral">
                    −{rupiah(k.biayaAksi)}
                  </dd>
                </>
              )}
              {k.hasilKerja > 0 && (
                <>
                  <dt className="text-redup">Upah kerja sambilan</dt>
                  <dd className="text-right font-bold tabular-nums">
                    +{rupiah(k.hasilKerja)}
                  </dd>
                </>
              )}
              <dt className="text-redup">Uang jajan</dt>
              <dd className="text-right font-bold tabular-nums">
                +{rupiah(k.uangJajan)}
              </dd>
              <dt className="text-redup">Makan, transport, pulsa</dt>
              <dd className="text-right font-bold tabular-nums text-koral">
                −{rupiah(k.rutin - k.kurang)}
              </dd>
              <dt className="border-t-2 border-abu pt-1 font-bold">
                Saldo sekarang
              </dt>
              <dd className="border-t-2 border-abu pt-1 text-right font-extrabold tabular-nums">
                {rupiah(b.uang)}
              </dd>
            </dl>
            {k.kurang > 0 && (
              <p className="mt-2 text-sm font-bold text-koral">
                Kurang {rupiah(k.kurang)} untuk kebutuhan rutin.
              </p>
            )}
          </section>
        )}

        {laporan.log.length > 0 && (
          <ul className="mt-4 flex flex-col gap-1 text-sm">
            {laporan.log.map((l, i) => (
              <li key={i} className="font-bold">
                • {l}
              </li>
            ))}
          </ul>
        )}

        {ev ? (
          ev.media === "hp" ? (
            // notifikasi ponsel
            <div className="anim-pop mt-5 rounded-[2rem] border-[3px] border-navy bg-navy p-3 text-white shadow-[5px_5px_0_var(--color-koral)]">
              <div
                className="mx-auto mb-2 h-1.5 w-16 rounded-full bg-white/30"
                aria-hidden
              />
              <div className="rounded-2xl bg-white p-3 text-navy">
                <p className="flex items-center justify-between text-xs font-extrabold tracking-wider text-redup">
                  <span>📱 NOTIFIKASI</span>
                  <span>baru saja</span>
                </p>
                <h3 className="mt-1 font-display text-lg font-extrabold">
                  {ev.judul}
                </h3>
                <p className="mt-1 text-sm font-semibold">{ev.teks}</p>
              </div>
              <div className="mt-3 flex flex-col gap-2">
                {ev.opsi.map((o, i) => (
                  <button
                    key={i}
                    type="button"
                    className="rounded-2xl border-[3px] border-white bg-white/10 px-4 py-2.5 text-left font-bold"
                    onClick={() => onJawab(i)}
                  >
                    {o.label}
                    {o.risiko && (
                      <span className="block text-xs font-semibold text-kuning-muda">
                        ⚠ {o.risiko}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="kartu mt-5 bg-abu p-4">
              <p className="text-xs font-extrabold tracking-wider text-koral">
                PERISTIWA
              </p>
              <h3 className="font-display text-xl font-extrabold">
                {ev.judul}
              </h3>
              <p className="mt-1 text-sm">{ev.teks}</p>
              <div className="mt-3 flex flex-col gap-2">
                {ev.opsi.map((o, i) => (
                  <button
                    key={i}
                    type="button"
                    className="tombol-sekunder flex-col items-start justify-start py-2 text-left"
                    onClick={() => onJawab(i)}
                  >
                    {o.label}
                    {o.risiko && (
                      <span className="block text-xs font-semibold text-redup">
                        ⚠ {o.risiko}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )
        ) : (
          <>
            {laporan.kondisiBerikut && (
              <p className="mt-4 rounded-2xl bg-abu p-3 text-sm font-semibold">
                Kondisi minggu depan:{" "}
                <span className="font-extrabold">
                  {KONDISI[laporan.kondisiBerikut].nama}
                </span>
                . {KONDISI[laporan.kondisiBerikut].ket}
              </p>
            )}
            <button
              type="button"
              className="tombol mt-5 w-full"
              onClick={onTutup}
            >
              {laporan.hasilBaru.length ? "Lihat pengumuman" : "Lanjut"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
