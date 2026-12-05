import { NAMA_SLOT, SLOT_ALAT } from "../engine/data/perlengkapan";
import { Ikon, WARNA_TIER } from "../components/Ikon";
import { Karakter } from "../components/Karakter";
import { kosmetikById } from "../game/meta";
import { ACHIEVEMENT, prodiDitembus, type Profil } from "../game/profil";
import { mingguDariSimpanan } from "../game/simpanan";
import { ALBUM } from "../game/album";

function Ubin({
  ikon,
  label,
  angka,
  sub,
  onClick,
}: {
  ikon: Parameters<typeof Ikon>[0]["nama"];
  label: string;
  angka: string;
  sub: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-start gap-0.5 rounded-2xl border-[3px] border-navy bg-white p-2.5 text-left shadow-[3px_3px_0_var(--color-navy)] transition active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_var(--color-navy)]"
    >
      <span className="flex items-center gap-1 text-xs font-extrabold">
        <Ikon nama={ikon} className="size-4 shrink-0" /> {label}
      </span>
      <span className="font-display text-2xl font-extrabold leading-none tabular-nums">
        {angka}
      </span>
      <span className="text-[11px] font-semibold leading-tight text-redup">
        {sub}
      </span>
    </button>
  );
}

export function Beranda({
  profil,
  onMulai,
  onLanjut,
  onProfil,
  onAchievement,
  onKoleksi,
  onRekor,
  jumlahProdi,
  onPengaturan,
  onKredit,
  onKeluar,
  onKelas,
  onAlbum,
}: {
  profil: Profil;
  onMulai: () => void;
  onLanjut: (slot: number) => void;
  onRekor: () => void;
  onProfil: () => void;
  onAchievement: () => void;
  onKoleksi: () => void;
  jumlahProdi: number;
  onPengaturan: () => void;
  onKredit: () => void;
  onKeluar: () => void;
  onKelas: () => void;
  onAlbum: () => void;
}) {
  const jumlahAch = Object.keys(profil.achievement).length;
  const adaSimpanan = profil.slot.some(Boolean);
  const latar = profil.pakai.latar
    ? kosmetikById.get(profil.pakai.latar)?.warna
    : undefined;
  const seragam = profil.pakai.seragam
    ? kosmetikById.get(profil.pakai.seragam)?.warna
    : undefined;
  const ditembus = prodiDitembus(profil).size;

  return (
    <div
      className="min-h-dvh"
      style={
        latar
          ? { background: `linear-gradient(170deg, ${latar.join(", ")})` }
          : undefined
      }
    >
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-4 pb-10 pt-6">
        <header className="flex items-center justify-between">
          <span className="chip bg-white">Angkatan #12</span>
          <span className="chip bg-white">
            <Ikon nama="tiket" className="mr-1 size-4" /> {profil.tiket} tiket
          </span>
        </header>

        <section className="flex flex-col items-center gap-2 text-center">
          <div className="anim-bob">
            <Karakter
              pose="senang"
              seragam={seragam}
              aksesori={profil.pakai.aksesori}
              className="h-44 w-36"
            />
          </div>
          <h1
            className="font-display text-5xl font-extrabold leading-none tracking-tight"
            style={{ textShadow: "4px 4px 0 #FF6B57" }}
          >
            SISWA VERSE
          </h1>
          <p className="max-w-xs text-sm font-semibold text-redup">
            Satu tahun kelas 12. Ratusan pesaing. Satu kursi impian.
          </p>
        </section>

        {profil.inventaris.length === 0 && !profil.lencana.kampus ? (
          <button
            type="button"
            onClick={onProfil}
            className="kartu flex items-center gap-3 px-4 py-3 text-left"
          >
            <Ikon nama="tas" className="size-6 shrink-0" />
            <span className="flex-1">
              <span className="block font-display font-extrabold">
                Profil & Perlengkapan
              </span>
              <span className="block text-sm font-semibold text-redup">
                {profil.tiket > 0
                  ? `Masih kosong. Pakai ${profil.tiket} tiketmu di gacha untuk dapat perlengkapan.`
                  : "Masih kosong. Selesaikan satu run untuk dapat tiket gacha."}
              </span>
            </span>
            <span className="text-sm font-bold underline">Atur</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onProfil}
            className="kartu flex flex-col gap-3 p-4 text-left"
          >
            <span className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-display text-lg font-extrabold">
                <Ikon nama="tas" /> Profil & Perlengkapan
              </span>
              <span className="text-sm font-bold underline">Atur</span>
            </span>
            <span className="grid grid-cols-4 gap-2">
              {SLOT_ALAT.map((s) => {
                const it = profil.inventaris.find(
                  (i) => i.uid === profil.terpasang[s],
                );
                return (
                  <span
                    key={s}
                    className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-navy ${it ? WARNA_TIER[it.tier] : "border-dashed bg-white"}`}
                  >
                    <Ikon nama={s} className="size-6" />
                    <span className="text-[11px] font-bold">
                      {it ? `T${it.tier}` : NAMA_SLOT[s]}
                    </span>
                  </span>
                );
              })}
            </span>
            <span className="flex items-center gap-2 text-sm font-semibold text-redup">
              <Ikon nama="toga" className="size-5" />
              {profil.lencana.kampus || profil.lencana.prodi
                ? "Lencana almamater terpasang"
                : profil.riwayat.length
                  ? "Pasang lencana almamater dari kampus yang pernah kamu tembus"
                  : "Lolos kampus untuk membuka lencana almamater"}
            </span>
          </button>
        )}

        <nav className="flex flex-col gap-3" aria-label="Menu utama">
          {adaSimpanan &&
            profil.slot.map((sv, i) =>
              sv ? (
                <button
                  key={i}
                  type="button"
                  onClick={() => onLanjut(i)}
                  className="tombol w-full justify-between text-left"
                >
                  <span className="flex items-center gap-2">
                    <Ikon nama="lanjut" className="size-5" />
                    <span className="flex flex-col leading-tight">
                      <span>Lanjutkan {sv.opsi.nama.split(" ")[0]}</span>
                      <span className="text-xs font-bold opacity-75">
                        {sv.opsi.mode === "sebulan" ? "D-30" : "Satu tahun"}
                        {sv.opsi.gapYear ? ", gap year" : ""}
                        {sv.opsi.tantangan ? ", tantangan" : ""}, minggu{" "}
                        {mingguDariSimpanan(sv)}
                      </span>
                    </span>
                  </span>
                  <span className="text-xs font-bold opacity-75">
                    slot {i + 1}
                  </span>
                </button>
              ) : null,
            )}
          <button
            type="button"
            onClick={onMulai}
            className={adaSimpanan ? "tombol-sekunder w-full" : "tombol w-full"}
          >
            <Ikon nama="main" className="size-5" />{" "}
            {adaSimpanan ? "Mulai cerita baru" : "Mulai"}
          </button>

          <div className="mt-1 grid grid-cols-2 gap-2">
            <Ubin
              ikon="toga"
              label="Koleksi"
              angka={`${ditembus}`}
              sub={`dari ${jumlahProdi} prodi`}
              onClick={onKoleksi}
            />
            <Ubin
              ikon="piala"
              label="Pencapaian"
              angka={`${jumlahAch}`}
              sub={`dari ${ACHIEVEMENT.length}`}
              onClick={onAchievement}
            />
            <Ubin
              ikon="foto"
              label="Album SMA"
              angka={`${Object.keys(profil.album ?? {}).length}`}
              sub={`dari ${ALBUM.length} foto kenangan`}
              onClick={onAlbum}
            />
            <Ubin
              ikon="info"
              label="Rekor"
              angka={
                profil.rekor.utbkTerbaik
                  ? profil.rekor.utbkTerbaik.toLocaleString("id-ID")
                  : "–"
              }
              sub={
                profil.rekor.utbkTerbaik
                  ? `UTBK terbaik, ${profil.rekor.runs.length} run`
                  : "belum ada run"
              }
              onClick={onRekor}
            />
          </div>
        </nav>

        <footer className="mt-auto flex flex-wrap justify-center gap-x-5 gap-y-2 pt-2 text-sm font-bold">
          {(
            [
              ["Mode Kelas (guru)", onKelas],
              ["Pengaturan", onPengaturan],
              ["Kredit", onKredit],
              ["Keluar", onKeluar],
            ] as const
          ).map(([l, f]) => (
            <button
              key={l}
              type="button"
              className="underline-offset-4 hover:underline"
              onClick={f}
            >
              {l}
            </button>
          ))}
        </footer>
      </main>
    </div>
  );
}
