import { useRef, useState } from "react";
import { Ikon } from "../components/Ikon";
import { Karakter } from "../components/Karakter";
import { SEMUA_ENDING, TANTANGAN } from "../engine";
import { GELAR } from "../game/meta";
import {
  ACHIEVEMENT,
  PENGATURAN_AWAL,
  type Pengaturan as Setelan,
  type Profil,
} from "../game/profil";
import { Kepala, useDialogA11y } from "../components/ui";
import { ringkasTes } from "../game/tesMain";

const NAMA_ENDING: Record<string, string> = {
  puncakBersama: "Sahabat Sampai Puncak",
  rivalKawan: "Rival Jadi Kawan",
  muridKebanggaan: "Murid Kebanggaan",
  anakKebanggaan: "Kebanggaan Keluarga",
  sendiriPuncak: "Sendiri di Puncak",
  jalanLain: "Jalan Lain Menuju Mimpi",
  babakBaru: "Babak Baru",
  tidakSendirian: "Tidak Sendirian",
  rencanaB: "Tahun Depan Masih Ada",
};

export function Konfirmasi({
  judul,
  teks,
  ya,
  onYa,
  onBatal,
}: {
  judul: string;
  teks: string;
  ya: string;
  onYa: () => void;
  onBatal: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogA11y(ref, onBatal);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/55 px-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="judul-konfirmasi"
      onClick={(e) => e.target === e.currentTarget && onBatal()}
    >
      <div className="kartu anim-pop w-full max-w-sm p-5">
        <h2
          id="judul-konfirmasi"
          className="font-display text-2xl font-extrabold"
        >
          {judul}
        </h2>
        <p className="mt-2 text-sm font-semibold text-redup">{teks}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" className="tombol-sekunder" onClick={onBatal}>
            Batal
          </button>
          <button
            type="button"
            className="tombol px-3 text-base"
            onClick={onYa}
          >
            {ya}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AchievementLayar({
  profil,
  onKembali,
}: {
  profil: Profil;
  onKembali: () => void;
}) {
  const terbuka = Object.keys(profil.achievement).length;
  const [tab, setTab] = useState<"ach" | "ending" | "gelar" | "tantangan">(
    "ach",
  );
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-24 pt-5">
      <Kepala
        judul="Pencapaian"
        onKembali={onKembali}
        kanan={
          <span className="chip bg-white">
            {terbuka}/{ACHIEVEMENT.length}
          </span>
        }
      />
      <div className="grid grid-cols-4 gap-1.5" role="tablist">
        {(
          [
            ["ach", "Achievement"],
            [
              "ending",
              `Ending ${Object.keys(profil.ending).length}/${SEMUA_ENDING.length}`,
            ],
            [
              "gelar",
              `Gelar ${Object.keys(profil.gelar).length}/${GELAR.length}`,
            ],
            [
              "tantangan",
              `Tantangan ${Object.keys(profil.tantangan).length}/${Object.keys(TANTANGAN).length}`,
            ],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={tab === v}
            onClick={() => setTab(v)}
            className={`min-h-12 rounded-xl border-2 border-navy px-1 text-xs font-bold leading-tight ${tab === v ? "bg-navy text-kuning" : "bg-white"}`}
          >
            {l}
          </button>
        ))}
      </div>
      {tab === "ach" && (
        <>
          <p className="text-sm font-semibold">
            Setiap achievement baru memberi 1 tiket gacha. Yang bertanda ???
            adalah achievement rahasia.
          </p>
          <ul className="flex flex-col gap-2">
            {ACHIEVEMENT.map((a) => {
              const tgl = profil.achievement[a.id];
              const sembunyi = a.rahasia && !tgl;
              return (
                <li
                  key={a.id}
                  className={`flex items-center gap-3 rounded-2xl border-[3px] border-navy p-3 ${tgl ? "bg-white shadow-[4px_4px_0_var(--color-navy)]" : "bg-white/50"}`}
                >
                  <span
                    className={`grid size-12 shrink-0 place-items-center rounded-xl border-2 border-navy ${tgl ? (a.rahasia ? "bg-ungu text-white" : "bg-kuning") : "bg-abu"}`}
                  >
                    {sembunyi ? (
                      <span className="font-display text-xl font-extrabold">
                        ?
                      </span>
                    ) : (
                      <Ikon nama={tgl ? "piala" : "kunci"} />
                    )}
                  </span>
                  <span className="flex-1">
                    <span className="block font-bold">
                      {sembunyi ? "???" : a.nama}
                    </span>
                    <span className="block text-sm text-redup">
                      {sembunyi
                        ? "Achievement rahasia. Temukan sendiri caranya."
                        : a.ket}
                    </span>
                  </span>
                  {tgl && (
                    <span className="text-xs font-bold text-redup">
                      {new Date(tgl).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {tab === "ending" && (
        <ul className="flex flex-col gap-2">
          {SEMUA_ENDING.map((id) => (
            <li
              key={id}
              className={`rounded-2xl border-[3px] border-navy p-3 ${profil.ending[id] ? "bg-ungu text-white" : "bg-white/50"}`}
            >
              <span className="block font-display text-lg font-extrabold">
                {profil.ending[id] ? NAMA_ENDING[id] : "???"}
              </span>
              <span
                className={`text-sm ${profil.ending[id] ? "text-white/85" : "text-redup"}`}
              >
                {profil.ending[id]
                  ? `Dibuka ${new Date(profil.ending[id]).toLocaleDateString("id-ID")}`
                  : "Ending ini ditentukan hasil seleksi dan hubunganmu dengan tokoh."}
              </span>
            </li>
          ))}
        </ul>
      )}
      {tab === "gelar" && (
        <ul className="grid grid-cols-1 gap-2">
          {GELAR.map((g) => (
            <li
              key={g.id}
              className={`rounded-2xl border-[3px] border-navy p-3 ${profil.gelar[g.id] ? "bg-white" : "bg-white/50"}`}
            >
              <span className="block font-bold">
                {profil.gelar[g.id] ? `★ ${g.nama}` : `☆ ${g.nama}`}
              </span>
              <span className="text-sm text-redup">{g.ket}</span>
            </li>
          ))}
        </ul>
      )}
      {tab === "tantangan" && (
        <ul className="flex flex-col gap-2">
          {Object.values(TANTANGAN).map((t) => (
            <li
              key={t.id}
              className={`rounded-2xl border-[3px] border-navy p-3 ${profil.tantangan[t.id] ? "bg-tosca-muda" : "bg-white"}`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-bold">{t.nama}</span>
                <span className="chip shrink-0 bg-white text-xs">
                  {profil.tantangan[t.id] ? "Selesai" : "Belum"}
                </span>
              </span>
              <span className="block text-sm text-redup">{t.ket}</span>
              <span className="block text-sm font-bold">
                Target: {t.target}
              </span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function Pilihan<T extends string>({
  label,
  ket,
  nilai,
  opsi,
  onUbah,
}: {
  label: string;
  ket?: string;
  nilai: T;
  opsi: [T, string][];
  onUbah: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="font-bold">{label}</legend>
      {ket && <p className="text-sm text-redup">{ket}</p>}
      <div
        className="mt-2 grid gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${opsi.length}, minmax(0, 1fr))`,
        }}
      >
        {opsi.map(([v, l]) => (
          <button
            key={v}
            type="button"
            aria-pressed={nilai === v}
            onClick={() => onUbah(v)}
            className={`min-h-11 rounded-xl border-2 border-navy px-1 text-sm font-bold ${nilai === v ? "bg-navy text-kuning" : "bg-white"}`}
          >
            {l}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Saklar({
  id,
  label,
  ket,
  nilai,
  onUbah,
}: {
  id: string;
  label: string;
  ket: string;
  nilai: boolean;
  onUbah: (v: boolean) => void;
}) {
  return (
    <label htmlFor={id} className="flex items-center justify-between gap-3">
      <span>
        <span className="block font-bold">{label}</span>
        <span className="block text-sm text-redup">{ket}</span>
      </span>
      <input
        id={id}
        type="checkbox"
        checked={nilai}
        onChange={(e) => onUbah(e.target.checked)}
        className="size-6 shrink-0 accent-navy"
      />
    </label>
  );
}

export function Pengaturan({
  profil,
  setProfil,
  onHapus,
  onKembali,
}: {
  profil: Profil;
  setProfil: (p: Profil) => void;
  onHapus: () => void;
  onKembali: () => void;
}) {
  const st = { ...PENGATURAN_AWAL, ...profil.pengaturan };
  const ubah = (x: Partial<Setelan>) =>
    setProfil({ ...profil, pengaturan: { ...st, ...x } });
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-24 pt-5">
      <Kepala judul="Pengaturan" onKembali={onKembali} />
      <section
        className="kartu flex flex-col gap-4 p-4"
        aria-label="Tampilan & suara"
      >
        <Saklar
          id="set-animasi"
          label="Animasi"
          ket="Matikan jika perangkat terasa lambat atau kamu ingin tampilan diam."
          nilai={st.animasi}
          onUbah={(v) => ubah({ animasi: v })}
        />
        <Saklar
          id="set-suara"
          label="Efek suara"
          ket="Bunyi pendek saat kombo, target tercapai, pingsan, tryout, dan pengumuman."
          nilai={st.suara}
          onUbah={(v) => ubah({ suara: v })}
        />
        <Saklar
          id="set-getar"
          label="Getar"
          ket="HP bergetar singkat saat kombo, target tercapai, dan pingsan (jika perangkat mendukung)."
          nilai={st.getar}
          onUbah={(v) => ubah({ getar: v })}
        />
      </section>
      <section
        className="kartu flex flex-col gap-4 p-4"
        aria-label="Aksesibilitas"
      >
        <h2 className="font-display text-lg font-extrabold">Aksesibilitas</h2>
        <Pilihan
          label="Ukuran teks"
          nilai={st.ukuranTeks}
          opsi={[
            ["normal", "Normal"],
            ["besar", "Besar"],
            ["sangatBesar", "Sangat besar"],
          ]}
          onUbah={(v) => ubah({ ukuranTeks: v })}
        />
        <Pilihan
          label="Kecepatan teks cerita"
          ket="Teks dialog muncul huruf demi huruf. Ketuk teks untuk menampilkan semuanya."
          nilai={st.kecepatanTeks}
          opsi={[
            ["instan", "Instan"],
            ["cepat", "Cepat"],
            ["normal", "Normal"],
            ["lambat", "Lambat"],
          ]}
          onUbah={(v) => ubah({ kecepatanTeks: v })}
        />
        <Saklar
          id="set-kontras"
          label="Kontras tinggi"
          ket="Teks redup dibuat lebih gelap dan garis lebih tegas."
          nilai={st.kontras}
          onUbah={(v) => ubah({ kontras: v })}
        />
        <Saklar
          id="set-satutangan"
          label="Mode satu tangan"
          ket="Tombol kembali pindah ke pojok kiri bawah agar mudah dijangkau jempol."
          nilai={st.satuTangan}
          onUbah={(v) => ubah({ satuTangan: v })}
        />
        <button
          type="button"
          className="tombol-sekunder"
          onClick={() => setProfil({ ...profil, tutorialSelesai: false })}
          disabled={!profil.tutorialSelesai}
        >
          {profil.tutorialSelesai
            ? "Tampilkan tutorial lagi di run berikutnya"
            : "Tutorial akan tampil di run berikutnya"}
        </button>
      </section>
      <CatatanTes profil={profil} setProfil={setProfil} />
      <section className="kartu flex flex-col gap-3 p-4">
        <h2 className="font-display text-lg font-extrabold">Data permainan</h2>
        <p className="text-sm text-redup">
          Progres, perlengkapan, dan achievement tersimpan di perangkat ini
          saja. Menghapus data browser juga akan menghapusnya.
        </p>
        <button
          type="button"
          className="tombol-sekunder border-koral text-koral"
          onClick={onHapus}
        >
          Hapus semua data
        </button>
      </section>
    </main>
  );
}

function CatatanTes({
  profil,
  setProfil,
}: {
  profil: Profil;
  setProfil: (p: Profil) => void;
}) {
  const r = ringkasTes(profil.tesMain);
  const [salin, setSalin] = useState("");
  const terbanyak = [...r.minggu].sort((a, b) => b.detik - a.detik).slice(0, 3);
  return (
    <section
      className="kartu flex flex-col gap-3 p-4"
      aria-label="Catatan tes main"
    >
      <h2 className="font-display text-lg font-extrabold">Catatan tes main</h2>
      <p className="text-sm text-redup">
        Dicatat otomatis di perangkat ini saja: lama bermain, kecepatan per
        giliran, dan di minggu mana pemain berhenti. Jeda di atas 90 detik tidak
        dihitung.
      </p>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        {(
          [
            ["Waktu bermain", `${r.menit} menit`],
            ["Aksi dimainkan", `${r.giliran}`],
            [
              "Rata-rata per aksi",
              `${r.detikPerGiliran.toLocaleString("id-ID")} detik`,
            ],
            [
              "Minggu terjauh",
              r.mingguTerjauh ? `minggu ${r.mingguTerjauh}` : "-",
            ],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="rounded-xl bg-abu px-3 py-2">
            <dt className="text-xs font-bold text-redup">{k}</dt>
            <dd className="font-extrabold">{v}</dd>
          </div>
        ))}
      </dl>
      {terbanyak.length > 0 && (
        <p className="text-sm font-semibold">
          Minggu terlama:{" "}
          {terbanyak
            .map((x) => `minggu ${x.minggu} (${Math.round(x.detik / 60)} mnt)`)
            .join(", ")}
        </p>
      )}
      {r.berhenti.length > 0 && (
        <p className="text-sm font-semibold">
          Berhenti di:{" "}
          {r.berhenti
            .slice(-5)
            .map(
              (b) =>
                `minggu ${b.minggu}${b.mode === "sebulan" ? " (sebulan)" : ""}`,
            )
            .join(", ")}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="tombol-sekunder text-sm"
          disabled={!r.giliran}
          onClick={async () => {
            const teks = JSON.stringify(
              { ...r, perangkat: navigator.userAgent },
              null,
              1,
            );
            try {
              await navigator.clipboard.writeText(teks);
              setSalin("Tersalin. Tempel di chat untuk dikirim.");
            } catch {
              setSalin("Tidak bisa menyalin otomatis di perangkat ini.");
            }
          }}
        >
          Salin data
        </button>
        <button
          type="button"
          className="tombol-sekunder text-sm"
          disabled={!r.giliran && !r.berhenti.length}
          onClick={() => setProfil({ ...profil, tesMain: undefined })}
        >
          Hapus catatan
        </button>
      </div>
      {salin && (
        <p className="text-xs font-bold text-redup" role="status">
          {salin}
        </p>
      )}
    </section>
  );
}

export function Kredit({ onKembali }: { onKembali: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-10 pt-5">
      <Kepala judul="Kredit" onKembali={onKembali} />
      <section className="kartu flex flex-col gap-4 p-5">
        <div>
          <p className="text-xs font-extrabold tracking-wider text-redup">
            KONSEP, DESAIN & PENGEMBANGAN
          </p>
          <p className="font-display text-xl font-extrabold">
            Muhammad Rafi Rizqi
          </p>
        </div>
        <div>
          <p className="text-xs font-extrabold tracking-wider text-redup">
            TERINSPIRASI DARI
          </p>
          <p className="font-bold">Korean Student Simulator oleh Basakansoft</p>
          <p className="text-sm text-redup">
            Siswa Verse memakai mekanik serupa dengan cerita, aset, dan sistem
            seleksi Indonesia yang orisinal.
          </p>
        </div>
        <div>
          <p className="text-xs font-extrabold tracking-wider text-redup">
            HURUF
          </p>
          <p className="font-bold">Bricolage Grotesque & Plus Jakarta Sans</p>
          <p className="text-sm text-redup">
            SIL Open Font License, via Google Fonts.
          </p>
        </div>
        <div>
          <p className="text-xs font-extrabold tracking-wider text-redup">
            CATATAN
          </p>
          <p className="text-sm">
            Aturan seleksi mengacu pada SNPMB 2026 dan disederhanakan untuk
            permainan. Game ini tidak berafiliasi dengan SNPMB maupun kampus
            mana pun.
          </p>
        </div>
      </section>
    </main>
  );
}

export function Keluar({
  adaSimpanan,
  onKembali,
}: {
  adaSimpanan: boolean;
  onKembali: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-4 text-center">
      <div className="anim-bob">
        <Karakter pose="biasa" className="h-44 w-36" />
      </div>
      <h1 className="font-display text-4xl font-extrabold">Sampai jumpa!</h1>
      <p className="max-w-xs font-semibold text-redup">
        {adaSimpanan
          ? "Progresmu sudah tersimpan. Pilih Lanjutkan di beranda saat kembali."
          : "Perlengkapan dan achievement-mu sudah tersimpan."}{" "}
        Kamu sudah boleh menutup halaman ini.
      </p>
      <button type="button" className="tombol" onClick={onKembali}>
        Kembali ke beranda
      </button>
    </main>
  );
}

export function RekorLayar({
  profil,
  onKembali,
}: {
  profil: Profil;
  onKembali: () => void;
}) {
  const runs = profil.rekor.runs;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-24 pt-5">
      <Kepala judul="Rekor & riwayat" onKembali={onKembali} />
      <section className="kartu grid grid-cols-3 gap-2 p-4 text-center">
        <div className="rounded-xl bg-abu p-2">
          <p className="text-xs font-bold text-redup">UTBK terbaik</p>
          <p className="font-display text-xl font-extrabold">
            {profil.rekor.utbkTerbaik
              ? profil.rekor.utbkTerbaik.toLocaleString("id-ID")
              : "—"}
          </p>
        </div>
        <div className="rounded-xl bg-abu p-2">
          <p className="text-xs font-bold text-redup">Run selesai</p>
          <p className="font-display text-xl font-extrabold">
            {profil.statistik.selesai}
          </p>
        </div>
        <div className="rounded-xl bg-abu p-2">
          <p className="text-xs font-bold text-redup">Kampus ditembus</p>
          <p className="font-display text-xl font-extrabold">
            {new Set(profil.riwayat.map((r) => r.kampusId)).size}
          </p>
        </div>
      </section>
      <p className="text-sm font-semibold text-redup">
        Peringkat antarpemain (global) akan tersedia di mode online. Untuk
        sekarang, bagikan kode tantangan agar temanmu memainkan angkatan yang
        sama persis.
      </p>
      {runs.length === 0 ? (
        <p className="kartu p-4 font-bold">Belum ada run yang selesai.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {runs.map((r, i) => (
            <li key={i} className="kartu p-3">
              <p className="flex items-center justify-between gap-2 text-xs font-bold text-redup">
                <span>
                  {new Date(r.tanggal).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
                <span className="font-mono">{r.kode}</span>
              </p>
              <p className="font-bold">{r.nama}</p>
              <p className="text-sm font-semibold">{r.hasil}</p>
              <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
                {r.gelar && (
                  <span className="chip bg-ungu px-2 py-0.5 text-xs text-white">
                    ★ {r.gelar}
                  </span>
                )}
                {r.ending && (
                  <span className="chip bg-abu px-2 py-0.5 text-xs">
                    {r.ending}
                  </span>
                )}
                {r.utbk && (
                  <span className="chip bg-white px-2 py-0.5 text-xs">
                    UTBK {r.utbk.toLocaleString("id-ID")}
                  </span>
                )}
                {r.tantangan && (
                  <span className="chip bg-kuning-muda px-2 py-0.5 text-xs">
                    {r.tantangan}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
