import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { buatKatalog } from "./engine/data/catalog";
import { deskripsiBonus } from "./engine/data/perlengkapan";
import type { Aksi, Hasil } from "./engine/types";
import { Beranda } from "./screens/Beranda";
import { Karakter } from "./components/Karakter";
import { hitungGelar, kosmetikById } from "./game/meta";
import {
  bonusProfil,
  flushSimpanProfil,
  hapusSemua,
  jadwalkanSimpanProfil,
  muatProfil,
  PENGATURAN_AWAL,
  selesaikanRun,
  simpanProfil,
  terapkanAchievementProfil,
  type HadiahRun,
  type Profil,
} from "./game/profil";
import type { LaporanMinggu, OpsiKarakter, Sesi } from "./game/sesi";
import { mingguDariSimpanan, VERSI_SIMPANAN } from "./game/simpanan";
import { bunyi, setGetar, setSuara } from "./lib/suara";
import { catatAksi, catatBerhenti } from "./game/tesMain";
import { labelBulan } from "./lib/teks";
import { TIPS } from "./lib/tips";
import {
  AngkaMelayang,
  PengaturanCtx,
  TransisiMinggu,
  useDialogA11y,
  type Delta,
} from "./components/ui";

const AdeganLayar = lazy(() =>
  import("./screens/AdeganLayar").then((m) => ({ default: m.AdeganLayar })),
);
const Akhir = lazy(() =>
  import("./screens/Akhir").then((m) => ({ default: m.Akhir })),
);
const Gacha = lazy(() =>
  import("./screens/Gacha").then((m) => ({ default: m.Gacha })),
);
const HariHLayar = lazy(() =>
  import("./screens/HariHLayar").then((m) => ({ default: m.HariHLayar })),
);
const HpSheet = lazy(() =>
  import("./components/HpSheet").then((m) => ({ default: m.HpSheet })),
);
const KoleksiKampus = lazy(() =>
  import("./screens/KoleksiKampus").then((m) => ({ default: m.KoleksiKampus })),
);
const LaporanSheet = lazy(() =>
  import("./components/LaporanSheet").then((m) => ({ default: m.LaporanSheet })),
);
const MainLayar = lazy(() =>
  import("./screens/MainLayar").then((m) => ({ default: m.MainLayar })),
);
const ModeKelas = lazy(() =>
  import("./screens/ModeKelas").then((m) => ({ default: m.ModeKelas })),
);
const AlbumLayar = lazy(() =>
  import("./screens/AlbumLayar").then((m) => ({ default: m.AlbumLayar })),
);
const AchievementLayar = lazy(() =>
  import("./screens/Menu").then((m) => ({ default: m.AchievementLayar })),
);
const Keluar = lazy(() =>
  import("./screens/Menu").then((m) => ({ default: m.Keluar })),
);
const Konfirmasi = lazy(() =>
  import("./screens/Menu").then((m) => ({ default: m.Konfirmasi })),
);
const Kredit = lazy(() =>
  import("./screens/Menu").then((m) => ({ default: m.Kredit })),
);
const Pengaturan = lazy(() =>
  import("./screens/Menu").then((m) => ({ default: m.Pengaturan })),
);
const RekorLayar = lazy(() =>
  import("./screens/Menu").then((m) => ({ default: m.RekorLayar })),
);
const MulaiLayar = lazy(() =>
  import("./screens/MulaiLayar").then((m) => ({ default: m.MulaiLayar })),
);
const PilihProdi = lazy(() =>
  import("./screens/PilihProdi").then((m) => ({ default: m.PilihProdi })),
);
const ProfilLayar = lazy(() =>
  import("./screens/ProfilLayar").then((m) => ({ default: m.ProfilLayar })),
);
const QuizLayar = lazy(() =>
  import("./screens/QuizLayar").then((m) => ({ default: m.QuizLayar })),
);
const Rapor = lazy(() =>
  import("./screens/Rapor").then((m) => ({ default: m.Rapor })),
);
const StatistikLayar = lazy(() =>
  import("./screens/StatistikLayar").then((m) => ({ default: m.StatistikLayar })),
);

type Layar =
  | "beranda"
  | "koleksi"
  | "buat"
  | "memuat"
  | "main"
  | "pilih"
  | "rapor"
  | "akhir"
  | "profil"
  | "gacha"
  | "achievement"
  | "pengaturan"
  | "kredit"
  | "keluar"
  | "tryout"
  | "hariH"
  | "kelas"
  | "album"
  | "statistik"
  | "rekor";

// Selisih stat penting setelah satu minggu, untuk angka melayang.
function hitungDelta(l: LaporanMinggu): Delta[] {
  const a = l.sebelum;
  const b = l.sesudah;
  const rata = (s: typeof a) =>
    Object.values(s.subtes).reduce((x, y) => x + y, 0) / 7;
  const d: Delta[] = [
    { label: "kemampuan", nilai: rata(b) - rata(a), baik: rata(b) >= rata(a) },
    {
      label: "nilai harian",
      nilai: b.mapel - a.mapel,
      baik: b.mapel >= a.mapel,
    },
    { label: "stres", nilai: b.stres - a.stres, baik: b.stres <= a.stres },
    {
      label: "motivasi",
      nilai: b.motivasi - a.motivasi,
      baik: b.motivasi >= a.motivasi,
    },
  ];
  return d.filter((x) => Math.abs(x.nilai) >= 0.5).slice(0, 4);
}

function kodeDariUrl(): string | undefined {
  try {
    return new URLSearchParams(location.search).get("kode") ?? undefined;
  } catch {
    return undefined;
  }
}
function kelasDariUrl(): string | undefined {
  try {
    return new URLSearchParams(location.search).get("kelas") ?? undefined;
  } catch {
    return undefined;
  }
}

function SlotDialog({
  slot,
  onPilih,
  onBatal,
}: {
  slot: Profil["slot"];
  onPilih: (i: number) => void;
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
      aria-labelledby="judul-slot"
      onClick={(e) => e.target === e.currentTarget && onBatal()}
    >
      <div className="kartu anim-pop w-full max-w-sm p-5">
        <h2
          id="judul-slot"
          className="font-display text-2xl font-extrabold"
        >
          Kedua slot terisi
        </h2>
        <p className="mt-2 text-sm font-semibold text-redup">
          Pilih slot yang akan ditimpa run baru.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          {slot.map((sv, i) => (
            <button
              key={i}
              type="button"
              className="tombol-sekunder justify-start text-left"
              onClick={() => onPilih(i)}
            >
              Slot {i + 1}: {sv?.opsi.nama} · minggu{" "}
              {sv ? mingguDariSimpanan(sv) : 0}
            </button>
          ))}
          <button
            type="button"
            className="tombol-sekunder"
            onClick={onBatal}
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}

function LayarTunggu({
  gaya,
  memuatTeks,
  tips,
}: {
  gaya: { seragam?: string[]; aksesori?: string };
  memuatTeks: string;
  tips: number;
}) {
  return (
    <main
      className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center"
      aria-live="polite"
    >
      <div className="anim-bob">
        <Karakter
          pose="biasa"
          seragam={gaya.seragam}
          aksesori={gaya.aksesori}
          className="h-48 w-40"
        />
      </div>
      <p className="font-display text-2xl font-extrabold">
        Menyiapkan angkatan...
      </p>
      <p className="text-sm font-semibold text-redup">{memuatTeks}</p>
      <div className="kartu mt-2 max-w-sm p-4 text-left">
        <p className="text-xs font-extrabold tracking-wider text-koral">
          TIPS UTBK
        </p>
        <p className="mt-1 text-sm font-semibold">
          {TIPS[tips % TIPS.length]}
        </p>
      </div>
    </main>
  );
}

export default function App() {
  const kat = useMemo(() => buatKatalog(), []);
  const sesiRef = useRef<Sesi | null>(null);
  const [profil, setProfilState] = useState<Profil>(() => muatProfil());
  const profilRef = useRef(profil);
  useEffect(() => {
    profilRef.current = profil;
  });

  const [layar, setLayar] = useState<Layar>(() =>
    kodeDariUrl() || kelasDariUrl() ? "buat" : "beranda",
  );
  const [kembaliKe, setKembaliKe] = useState<Layar>("beranda");
  const [versi, setVersi] = useState(0);
  const segarkan = () => setVersi((v) => v + 1);
  const [laporan, setLaporan] = useState<LaporanMinggu | null>(null);
  const [rapor, setRapor] = useState<{
    hasil: Hasil;
    pengumuman: boolean;
  } | null>(null);
  const [hadiah, setHadiah] = useState<HadiahRun | null>(null);
  const [konfirmasi, setKonfirmasi] = useState<null | "hapus" | "slot">(null);
  const [opsiTertunda, setOpsiTertunda] = useState<{
    o: OpsiKarakter;
    seed: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [memuatTeks, setMemuatTeks] = useState("");
  const [tips, setTips] = useState(0);
  const [slotAktif, setSlotAktif] = useState(0);
  const [transisi, setTransisi] = useState<number | null>(null);
  const [delta, setDelta] = useState<Delta[] | null>(null);
  const [hpBuka, setHpBuka] = useState(false);
  const [dibacaSampai, setDibacaSampai] = useState(0);
  // penutupan minggu UTBK yang menunggu pemain menyelesaikan Hari H
  const tutupTertunda = useRef<((s: Sesi) => LaporanMinggu) | null>(null);
  const reqRunRef = useRef(0);
  const helperRunRef = useRef<{
    chatMinggu: (s: Sesi, w: number) => unknown[];
    keluargaMinggu: (s: Sesi, w: number) => unknown[];
    semuaAdeganId: string[];
  } | null>(null);

  const sesi = sesiRef.current;
  const st = useMemo(
    () => ({ ...PENGATURAN_AWAL, ...profil.pengaturan }),
    [profil.pengaturan],
  );

  const setProfil = useCallback(
    (p: Profil, opsi?: { cekAch?: boolean; segera?: boolean }) => {
      const cekAch = opsi?.cekAch ?? true;
      const segera = opsi?.segera ?? true;
      const hasil = cekAch ? terapkanAchievementProfil(p) : { profil: p, baru: [] };
      if (hasil.baru.length)
        setToast(`Achievement baru! +${hasil.baru.length} tiket`);
      setProfilState(hasil.profil);
      if (segera) simpanProfil(hasil.profil);
      else jadwalkanSimpanProfil(hasil.profil);
    },
    [setToast, setProfilState],
  );

  // pengaturan tampilan global
  useEffect(() => {
    const h = document.documentElement;
    h.classList.toggle("tanpa-animasi", !st.animasi);
    h.classList.toggle("teks-besar", st.ukuranTeks === "besar");
    h.classList.toggle("teks-sangat-besar", st.ukuranTeks === "sangatBesar");
    h.classList.toggle("kontras", st.kontras);
    setSuara(st.suara);
    setGetar(st.getar);
  }, [st.animasi, st.ukuranTeks, st.kontras, st.suara, st.getar]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (layar !== "memuat") return;
    const t = setInterval(() => setTips((x) => x + 1), 3500);
    return () => clearInterval(t);
  }, [layar]);

  const ke = (l: Layar) => {
    setLayar(l);
    window.scrollTo(0, 0);
  };

  const gaya = useMemo(
    () => ({
      seragam: profil.pakai.seragam
        ? kosmetikById.get(profil.pakai.seragam)?.warna
        : undefined,
      aksesori: profil.pakai.aksesori,
    }),
    [profil.pakai.seragam, profil.pakai.aksesori],
  );
  const bingkai = useMemo(
    () =>
      profil.pakai.bingkai
        ? kosmetikById.get(profil.pakai.bingkai)?.warna
        : undefined,
    [profil.pakai.bingkai],
  );

  // simpan progres run berjalan ke slot aktif (di-debounce saat giliran)
  const simpanRun = (
    s: Sesi,
    p: Profil = profil,
    slot = slotAktif,
    segera = false,
  ) => {
    if (s.selesai) return;
    const baru = [...p.slot];
    baru[slot] = s.simpanan();
    setProfil({ ...p, slot: baru }, { cekAch: false, segera });
  };

  const muatHelperRun = async () => {
    if (helperRunRef.current) return;
    const [chatMod, ceritaMod] = await Promise.all([
      import("./game/chat"),
      import("./engine/data/cerita"),
    ]);
    helperRunRef.current = {
      chatMinggu: chatMod.chatMinggu,
      keluargaMinggu: chatMod.keluargaMinggu,
      semuaAdeganId: ceritaMod.SEMUA_ADEGAN_ID,
    };
  };

  const mulaiRun = async (o: OpsiKarakter, seed: number, slot: number) => {
    const req = ++reqRunRef.current;
    setMemuatTeks(
      o.gapYear
        ? "Menyiapkan tahun kedua: angkatan baru, pesaing baru."
        : "Mensimulasikan 400 siswa angkatan lalu untuk data nilai batas.",
    );
    setTips(Math.floor(Math.random() * TIPS.length));
    ke("memuat");
    try {
      const [{ Sesi: SesiKelas }] = await Promise.all([
        import("./game/sesi"),
        muatHelperRun(),
      ]);
      const pSekarang = profilRef.current;
      const s = await SesiKelas.buatAsync(o, seed, bonusProfil(pSekarang, kat));
      if (req !== reqRunRef.current) return;
      sesiRef.current = s;
      setSlotAktif(slot);
      setLaporan(null);
      setHadiah(null);
      setDibacaSampai(s.mingguMulai - 1);
      const baru = [...pSekarang.slot];
      baru[slot] = s.simpanan();
      setProfil(
        {
          ...pSekarang,
          slot: baru,
          statistik: {
            ...pSekarang.statistik,
            main: pSekarang.statistik.main + 1,
          },
          bekalGapYear: o.gapYear ? undefined : pSekarang.bekalGapYear,
        },
        { cekAch: false, segera: true },
      );
      try {
        if (
          location.search.includes("kode=") ||
          location.search.includes("kelas=")
        )
          history.replaceState(null, "", location.pathname);
      } catch {
        /* abaikan */
      }
      ke("main");
    } catch {
      if (req !== reqRunRef.current) return;
      setToast("Gagal menyiapkan permainan.");
      ke("beranda");
    }
  };

  // pilih slot untuk run baru: slot kosong pertama, atau tanya jika keduanya terisi
  const mintaMulai = (o: OpsiKarakter, seed: number) => {
    const kosong = profil.slot.findIndex((x) => !x);
    if (kosong >= 0) void mulaiRun(o, seed, kosong);
    else {
      setOpsiTertunda({ o, seed });
      setKonfirmasi("slot");
    }
  };

  const lanjutkan = async (slot: number) => {
    const sv = profil.slot[slot];
    if (!sv) return;
    if (sv.versi !== VERSI_SIMPANAN) {
      const baru = [...profil.slot];
      baru[slot] = null;
      setProfil({ ...profil, slot: baru }, { cekAch: false, segera: true });
      setToast(
        "Simpanan dari versi lama tidak cocok dengan aturan baru, jadi dihapus.",
      );
      return;
    }
    const req = ++reqRunRef.current;
    setMemuatTeks("Memulihkan permainanmu minggu demi minggu.");
    setTips(Math.floor(Math.random() * TIPS.length));
    ke("memuat");
    try {
      const [{ Sesi: SesiKelas }] = await Promise.all([
        import("./game/sesi"),
        muatHelperRun(),
      ]);
      const s = await SesiKelas.pulihkanAsync(sv);
      if (req !== reqRunRef.current) return;
      sesiRef.current = s;
      setSlotAktif(slot);
      setDibacaSampai(s.minggu - 1);
      if (s.selesai) {
        keAkhir(s);
        return;
      }
      setHadiah(null);
      if (s.eventTertunda || s.tryoutTertunda) {
        const stt = {
          ...s.pemain.stats,
          subtes: { ...s.pemain.stats.subtes },
        };
        setLaporan({
          minggu: s.minggu - 1,
          sebelum: stt,
          sesudah: stt,
          aksi: [],
          rencana: [],
          paksa: null,
          burnoutBaru: false,
          event: s.eventTertunda,
          log: [],
          ujian: [],
          hasilBaru: [],
          kondisi: "normal",
          kondisiBerikut: s.pemain.kondisi,
          sinergi: [],
        });
      } else setLaporan(null);
      ke(s.tryoutTertunda ? "tryout" : "main");
    } catch {
      if (req !== reqRunRef.current) return;
      const pSekarang = profilRef.current;
      const baru = [...pSekarang.slot];
      baru[slot] = null;
      setProfil({ ...pSekarang, slot: baru }, { cekAch: false, segera: true });
      setToast("Simpanan tidak bisa dipulihkan dan sudah dihapus.");
      ke("beranda");
    }
  };

  // Menutup satu minggu: lewat sistem harian (akhiriMinggu) atau sekaligus (wajib istirahat / lewati).
  const tutupMinggu = (jalankan: (s: Sesi) => LaporanMinggu) => {
    // jangan jalankan minggu baru selama laporan/transisi minggu sebelumnya masih tampil
    if (
      !sesi ||
      laporan ||
      transisi !== null ||
      sesi.eventTertunda ||
      sesi.tryoutTertunda
    )
      return;
    if (sesi.butuhHariH) {
      tutupTertunda.current = jalankan;
      ke("hariH");
      return;
    }
    const w = sesi.minggu;
    let lap: LaporanMinggu;
    try {
      lap = jalankan(sesi);
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Minggu belum bisa ditutup");
      ke("main");
      return;
    }
    setLaporan(lap);
    simpanRun(sesi, profil, slotAktif, true);
    bunyi("sobek");
    if (st.animasi && !sesi.tryoutTertunda) setTransisi(w);
    ke(sesi.tryoutTertunda ? "tryout" : "main");
    segarkan();
  };

  const jalani = (r: Aksi[]) => tutupMinggu((s) => s.jalani(r));
  // Setelah UTBK: minggu-minggu tenang dilompati sampai ada peristiwa, pendaftaran, atau pengumuman.
  const lanjutTunggu = () =>
    tutupMinggu((s) => {
      const tenang: Aksi[] = [
        { id: "istirahat" },
        { id: "bantuOrtu" },
        { id: "santai" },
      ];
      let gabung: LaporanMinggu | null = null;
      let n = 0;
      for (let i = 0; i < 12 && !s.selesai && s.masaTunggu; i++) {
        if (s.butuhPilihan().length && !s.sudahDaftar()) break;
        const lap = s.jalani(tenang);
        n++;
        gabung = gabung
          ? {
              ...lap,
              sebelum: gabung.sebelum,
              log: [...gabung.log, ...lap.log],
              ujian: [...gabung.ujian, ...lap.ujian],
              hasilBaru: [...gabung.hasilBaru, ...lap.hasilBaru],
            }
          : lap;
        if (lap.event || lap.hasilBaru.length || s.tryoutTertunda || lap.momen)
          break;
      }
      if (!gabung) throw new Error("Isi pendaftaran dulu");
      return {
        ...gabung,
        teks:
          n > 1
            ? `${n} minggu berlalu dengan tenang di rumah sambil menunggu pengumuman.`
            : "Seminggu berlalu dengan tenang di rumah sambil menunggu pengumuman.",
      };
    });
  const akhiriMinggu = () => tutupMinggu((s) => s.akhiriMinggu());

  const keAkhir = (s: Sesi | null = sesi) => {
    if (!s) return;
    flushSimpanProfil();
    const r = selesaikanRun(profilRef.current, s);
    if (r.hadiah) setHadiah(r.hadiah);
    setProfil(r.profil, { cekAch: true, segera: true });
    ke("akhir");
  };

  const tutupLaporan = () => {
    if (!sesi || !laporan) return;
    const baru = laporan.hasilBaru;
    setDelta(hitungDelta(laporan));
    setLaporan(null);
    if (baru.length) {
      setRapor({
        hasil: baru.find((h) => h.diterima) ?? baru[baru.length - 1],
        pengumuman: true,
      });
      ke("rapor");
    } else if (sesi.selesai) keAkhir(sesi);
  };

  const kembaliBeranda = () => {
    if (sesi && !sesi.selesai)
      simpanRun(
        sesi,
        {
          ...profil,
          tesMain: catatBerhenti(
            profil.tesMain,
            sesi.minggu,
            sesi.mode,
            Date.now(),
          ),
        },
        slotAktif,
        true,
      );
    else flushSimpanProfil();
    ke("beranda");
  };

  const jawabCerita = (i: number) => {
    if (!sesi || !laporan) return;
    const ev = laporan.event;
    sesi.jawabEvent(i);
    setLaporan({
      ...laporan,
      event: undefined,
      sesudah: {
        ...sesi.pemain.stats,
        subtes: { ...sesi.pemain.stats.subtes },
      },
      log: [...sesi.pemain.log],
    });
    let p = profil;
    const semuaId = helperRunRef.current?.semuaAdeganId;
    if (ev?.adegan && !profil.adeganDibaca.includes(ev.id))
      p = {
        ...profil,
        adeganDibaca: [...profil.adeganDibaca, ev.id].filter(
          (id) => !semuaId || semuaId.includes(id),
        ),
      };
    simpanRun(sesi, p, slotAktif, true);
    segarkan();
  };

  const selesaiTransisi = useCallback(() => setTransisi(null), []);
  const selesaiDelta = useCallback(() => setDelta(null), []);

  const mingguSesi = sesi?.minggu ?? 0;
  const belumDibaca = useMemo(() => {
    const h = helperRunRef.current;
    if (!sesi || !h) return 0;
    return Array.from(
      { length: Math.max(0, mingguSesi - 1 - dibacaSampai) },
      (_, i) => dibacaSampai + 1 + i,
    ).reduce(
      (a, w) =>
        a + h.chatMinggu(sesi, w).length + h.keluargaMinggu(sesi, w).length,
      0,
    );
  }, [sesi, mingguSesi, dibacaSampai, versi]);

  let isi: React.ReactNode;
  if (layar === "beranda")
    isi = (
      <Beranda
        profil={profil}
        onMulai={() => ke("buat")}
        onLanjut={lanjutkan}
        onProfil={() => ke("profil")}
        onAchievement={() => ke("achievement")}
        onKoleksi={() => ke("koleksi")}
        onRekor={() => ke("rekor")}
        jumlahProdi={kat.prodi.length}
        onPengaturan={() => ke("pengaturan")}
        onKredit={() => ke("kredit")}
        onKeluar={() => ke("keluar")}
        onKelas={() => ke("kelas")}
        onAlbum={() => ke("album")}
      />
    );
  else if (layar === "buat")
    isi = (
      <MulaiLayar
        onMulai={mintaMulai}
        onKembali={() => ke("beranda")}
        bonus={deskripsiBonus(bonusProfil(profil, kat))}
        kodeAwal={kodeDariUrl()}
        kelasAwal={kelasDariUrl()}
        tantanganSelesai={profil.tantangan}
        gaya={gaya}
      />
    );
  else if (layar === "profil")
    isi = (
      <ProfilLayar
        profil={profil}
        kat={kat}
        setProfil={setProfil}
        onKembali={() => ke("beranda")}
        onGacha={() => {
          setKembaliKe("profil");
          ke("gacha");
        }}
      />
    );
  else if (layar === "gacha")
    isi = (
      <Gacha
        profil={profil}
        setProfil={setProfil}
        onKembali={() => ke(kembaliKe)}
      />
    );
  else if (layar === "koleksi")
    isi = (
      <KoleksiKampus
        profil={profil}
        kat={kat}
        setProfil={setProfil}
        onKembali={() => ke("beranda")}
      />
    );
  else if (layar === "achievement")
    isi = <AchievementLayar profil={profil} onKembali={() => ke("beranda")} />;
  else if (layar === "rekor")
    isi = <RekorLayar profil={profil} onKembali={() => ke("beranda")} />;
  else if (layar === "pengaturan")
    isi = (
      <Pengaturan
        profil={profil}
        setProfil={setProfil}
        onHapus={() => setKonfirmasi("hapus")}
        onKembali={() => ke("beranda")}
      />
    );
  else if (layar === "kredit") isi = <Kredit onKembali={() => ke("beranda")} />;
  else if (layar === "kelas")
    isi = <ModeKelas onKembali={() => ke("beranda")} />;
  else if (layar === "album")
    isi = (
      <AlbumLayar
        album={profil.album ?? {}}
        gaya={gaya}
        onKembali={() => ke("beranda")}
      />
    );
  else if (layar === "keluar")
    isi = (
      <Keluar
        adaSimpanan={profil.slot.some(Boolean)}
        onKembali={() => ke("beranda")}
      />
    );
  else if (layar === "memuat" || !sesi)
    isi = <LayarTunggu gaya={gaya} memuatTeks={memuatTeks} tips={tips} />;
  else if (layar === "statistik")
    isi = <StatistikLayar sesi={sesi} onKembali={() => ke("main")} />;
  else if (layar === "rapor" && rapor)
    isi = (
      <Rapor
        key={`${rapor.hasil.jalur}-${rapor.pengumuman}`}
        sesi={sesi}
        hasil={rapor.hasil}
        pengumuman={rapor.pengumuman}
        bingkai={bingkai}
        gelar={
          rapor.hasil.diterima && sesi.selesai
            ? hitungGelar(sesi)[0]?.nama
            : undefined
        }
        onToast={setToast}
        labelLanjut={
          sesi.selesai
            ? hadiah
              ? "Kembali ke akhir cerita"
              : "Lihat akhir cerita"
            : "Lanjut berjuang"
        }
        onLanjut={() =>
          sesi.selesai ? (hadiah ? ke("akhir") : keAkhir(sesi)) : ke("main")
        }
      />
    );
  else if (layar === "akhir")
    isi = (
      <Akhir
        sesi={sesi}
        hadiah={hadiah}
        tiket={profil.tiket}
        gaya={gaya}
        bisaGapYear={!!profil.bekalGapYear && !sesi.opsi.gapYear}
        onLihatRapor={() => {
          if (sesi.manusia.akhir)
            setRapor({ hasil: sesi.manusia.akhir, pengumuman: false });
          ke("rapor");
        }}
        onGacha={() => {
          setKembaliKe("akhir");
          ke("gacha");
        }}
        onUlang={() => ke("buat")}
        onBeranda={() => ke("beranda")}
        onGapYear={() => {
          const g = profil.bekalGapYear;
          if (!g) return;
          mintaMulai(
            {
              ...g.opsi,
              gapYear: g.bekal,
              kelas: undefined,
              kapsul: undefined,
            },
            Math.floor(Math.random() * 2_000_000_000),
          );
        }}
      />
    );
  else if (layar === "tryout" && sesi.tryoutTertunda)
    isi = (
      <QuizLayar
        no={sesi.tryoutTertunda.no}
        soal={sesi.tryoutTertunda.soal}
        onSelesai={(j) => {
          const no = sesi.tryoutTertunda?.no ?? 0;
          const benar = sesi.jawabTryout(j);
          if (laporan)
            setLaporan({
              ...laporan,
              sesudah: {
                ...sesi.pemain.stats,
                subtes: { ...sesi.pemain.stats.subtes },
              },
              ujian: [
                ...laporan.ujian,
                {
                  jenis: "Tryout Akbar",
                  teks: `Tryout Akbar #${no}: ${benar} dari 5 soal benar. Kenaikan stat dari tryout sudah masuk ke catatan di bawah.`,
                },
              ],
            });
          simpanRun(sesi, profil, slotAktif, true);
          ke("main");
          segarkan();
        }}
      />
    );
  else if (layar === "hariH" && sesi.butuhHariH)
    isi = (
      <HariHLayar
        soal={sesi.soalHariH()}
        nama={sesi.pemain.nama}
        onSelesai={(j) => {
          try {
            sesi.jawabHariH(j);
          } catch (e) {
            setToast(e instanceof Error ? e.message : "Hari H gagal disimpan");
            ke("main");
            return;
          }
          simpanRun(sesi, profil, slotAktif, true);
          const lanjut =
            tutupTertunda.current ?? ((s: Sesi) => s.akhiriMinggu());
          tutupTertunda.current = null;
          ke("main");
          tutupMinggu(lanjut);
        }}
      />
    );
  else if (layar === "pilih")
    isi = (
      <PilihProdi
        sesi={sesi}
        onBatal={() => ke("main")}
        onKirim={() =>
          sesi.masaTunggu && !sesi.mingguPaksa
            ? lanjutTunggu()
            : sesi.harian.selesaiMinggu && !sesi.mingguPaksa
              ? akhiriMinggu()
              : ke("main")
        }
      />
    );
  else
    isi = (
      <>
        <MainLayar
          key={sesi.seed}
          sesi={sesi}
          onUbah={() => {
            simpanRun(sesi, {
              ...profil,
              tesMain: catatAksi(profil.tesMain, sesi.minggu, Date.now(), true),
            });
            segarkan();
          }}
          onLanjutTunggu={lanjutTunggu}
          onAkhiriMinggu={akhiriMinggu}
          onJalani={jalani}
          onToast={setToast}
          onDaftar={() => ke("pilih")}
          onMenu={kembaliBeranda}
          onHp={() => {
            setHpBuka(true);
            setDibacaSampai(sesi.minggu - 1);
            bunyi("notif");
          }}
          onStatistik={() => ke("statistik")}
          belumDibaca={belumDibaca}
          gaya={gaya}
          tutorial={!profil.tutorialSelesai}
          adaLapisan={!!laporan || transisi !== null || hpBuka}
          onTutorialSelesai={() =>
            setProfil({ ...profil, tutorialSelesai: true })
          }
        />
        {transisi !== null && (
          <TransisiMinggu
            dari={transisi}
            bulan={labelBulan(transisi)}
            onSelesai={selesaiTransisi}
          />
        )}
        {transisi === null && laporan?.event?.adegan && (
          <AdeganLayar
            key={laporan.event.id}
            adegan={laporan.event.adegan}
            pemain={sesi.pemain}
            sudahDibaca={profil.adeganDibaca.includes(laporan.event.id)}
            onPilih={jawabCerita}
          />
        )}
        {transisi === null && laporan && !laporan.event?.adegan && (
          <LaporanSheet
            laporan={laporan}
            onTutup={tutupLaporan}
            onJawab={jawabCerita}
          />
        )}
        {delta && !laporan && (
          <AngkaMelayang delta={delta} onSelesai={selesaiDelta} />
        )}
        {hpBuka && (
          <HpSheet
            sesi={sesi}
            onTutup={() => setHpBuka(false)}
            onBalas={(ket) => {
              simpanRun(sesi, profil, slotAktif, true);
              setToast(ket ? `Terkirim · ${ket}` : "Terkirim");
              bunyi("notif");
              segarkan();
            }}
            onGagal={setToast}
          />
        )}
      </>
    );

  return (
    <PengaturanCtx.Provider value={st}>
      <Suspense
        fallback={
          <main
            className="mx-auto flex min-h-dvh max-w-md items-center justify-center px-4 text-center"
            aria-busy="true"
          >
            <p className="font-display text-lg font-extrabold text-navy">
              Memuat…
            </p>
          </main>
        }
      >
        {isi}
        {konfirmasi === "slot" && opsiTertunda && (
          <SlotDialog
            slot={profil.slot}
            onPilih={(i) => {
              setKonfirmasi(null);
              void mulaiRun(opsiTertunda.o, opsiTertunda.seed, i);
              setOpsiTertunda(null);
            }}
            onBatal={() => setKonfirmasi(null)}
          />
        )}
        {konfirmasi === "hapus" && (
          <Konfirmasi
            judul="Hapus semua data?"
            teks="Perlengkapan, kosmetik, tiket, lencana, achievement, dan kedua slot simpanan akan hilang dari perangkat ini."
            ya="Hapus"
            onBatal={() => setKonfirmasi(null)}
            onYa={() => {
              setKonfirmasi(null);
              sesiRef.current = null;
              setProfilState(hapusSemua());
              setToast("Semua data sudah dihapus.");
              ke("beranda");
            }}
          />
        )}
      </Suspense>
      {toast && (
        <div
          role="status"
          className="anim-pop fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-[60] mx-auto w-fit max-w-[90vw] rounded-full border-[3px] border-navy bg-white px-4 py-2 text-sm font-extrabold shadow-[4px_4px_0_var(--color-navy)]"
        >
          {toast}
        </div>
      )}
    </PengaturanCtx.Provider>
  );
}
