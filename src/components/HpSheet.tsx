import { useRef, useState } from "react";
import {
  chatMinggu,
  keluargaMinggu,
  ketEfekBalas,
  notifMinggu,
  opsiBalas,
  type Grup,
} from "../game/chat";
import type { Sesi } from "../game/sesi";
import { labelBulan } from "../lib/teks";
import { useDialogA11y } from "./ui";

// Ponsel in-game: grup chat kelas (mundur 4 minggu) dan notifikasi sekolah.
export function HpSheet({
  sesi,
  onTutup,
  onBalas,
  onGagal,
}: {
  sesi: Sesi;
  onTutup: () => void;
  onBalas: (efek: string) => void;
  onGagal: (pesan: string) => void;
}) {
  const [tab, setTab] = useState<"chat" | "keluarga" | "notif">("chat");
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y(dialogRef, onTutup);
  const sekarang = Math.max(1, sesi.minggu - 1);
  const minggu = Array.from(
    { length: Math.min(4, sekarang) },
    (_, i) => sekarang - i,
  ).reverse();
  const notif = Array.from(
    { length: sekarang },
    (_, i) => sekarang - i,
  ).flatMap((w) => notifMinggu(sesi, w).map((n) => ({ ...n, w })));
  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-[44] flex items-end justify-center bg-navy/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-hp"
      onClick={(e) => e.target === e.currentTarget && onTutup()}
    >
      <div className="anim-naik flex h-[88dvh] w-full max-w-md flex-col rounded-t-[2.5rem] border-[3px] border-b-0 border-navy bg-navy p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div
          className="mx-auto mb-2 h-1.5 w-20 rounded-full bg-white/30"
          aria-hidden
        />
        <div className="flex flex-1 flex-col overflow-hidden rounded-[1.75rem] bg-[#ECE5DD]">
          <div className="flex items-center justify-between bg-[#075E54] px-4 py-3 text-white">
            <div>
              <h2 id="judul-hp" className="font-bold">
                {tab === "chat"
                  ? "XII Pejuang PTN 🔥"
                  : tab === "keluarga"
                    ? "Keluarga Bahagia 🏠"
                    : "Notifikasi"}
              </h2>
              <p className="text-xs opacity-80">
                {tab === "chat"
                  ? `${sesi.angkatan.agen.length} anggota`
                  : tab === "keluarga"
                    ? "Ibu, Ayah, Om & Tante"
                    : "Sekolah & SNPMB"}
              </p>
            </div>
            <button
              type="button"
              onClick={onTutup}
              className="rounded-full border-2 border-white px-3 py-1 text-sm font-bold"
            >
              Tutup
            </button>
          </div>
          <div
            className="grid grid-cols-3 bg-[#075E54] text-sm font-bold text-white"
            role="tablist"
          >
            {(["chat", "keluarga", "notif"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`py-2 ${tab === t ? "border-b-4 border-white" : "opacity-70"}`}
              >
                {t === "chat"
                  ? "Grup kelas"
                  : t === "keluarga"
                    ? "Keluarga"
                    : `Notif${notif.length ? ` (${notif.length})` : ""}`}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {tab !== "notif" ? (
              minggu.map((w) => {
                const daftar =
                  tab === "chat"
                    ? chatMinggu(sesi, w)
                    : keluargaMinggu(sesi, w);
                if (!daftar.length) return null;
                return (
                  <div key={w} className="mb-3">
                    <p className="mx-auto mb-2 w-fit rounded-lg bg-white/80 px-2 py-0.5 text-[11px] font-bold text-redup">
                      Minggu {w} · {labelBulan(w)}
                    </p>
                    <ul className="flex flex-col gap-1.5">
                      {daftar.map((m, i) => (
                        <li
                          key={i}
                          className={`max-w-[85%] rounded-xl px-3 py-1.5 text-sm shadow-sm ${m.saya ? "self-end rounded-tr-sm bg-[#DCF8C6]" : "rounded-tl-sm bg-white"}`}
                        >
                          {!m.saya && (
                            <span
                              className="block text-xs font-extrabold"
                              style={{ color: m.warna }}
                            >
                              {m.dari}
                            </span>
                          )}
                          {m.teks}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })
            ) : notif.length ? (
              <ul className="flex flex-col gap-2">
                {notif.map((n, i) => (
                  <li
                    key={i}
                    className="rounded-2xl bg-white p-3 text-sm shadow-sm"
                  >
                    <span className="flex justify-between text-xs font-extrabold text-redup">
                      <span>{n.judul}</span>
                      <span>Minggu {n.w}</span>
                    </span>
                    <span className="mt-0.5 block font-semibold">{n.teks}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-8 text-center text-sm font-bold text-redup">
                Belum ada notifikasi.
              </p>
            )}
          </div>
          {tab !== "notif" && (
            <BalasGrup
              sesi={sesi}
              g={tab === "chat" ? "kelas" : "keluarga"}
              onBalas={onBalas}
              onGagal={onGagal}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// Balasan cepat: sekali per grup per minggu, efeknya kecil dan ditunjukkan sebelum dipilih.
function BalasGrup({
  sesi,
  g,
  onBalas,
  onGagal,
}: {
  sesi: Sesi;
  g: Grup;
  onBalas: (efek: string) => void;
  onGagal: (pesan: string) => void;
}) {
  const w = sesi.mingguBalas;
  if (!sesi.bisaBalas(g))
    return (
      <p className="border-t border-black/10 bg-[#F0F0F0] px-3 py-2.5 text-center text-xs font-bold text-redup">
        {sesi.selesai
          ? "Grup ini sudah sepi."
          : "Kamu sudah membalas minggu ini. Obrolan baru muncul minggu depan."}
      </p>
    );
  const opsi = opsiBalas(sesi, g, w);
  return (
    <div className="border-t border-black/10 bg-[#F0F0F0] p-2">
      <p className="px-1 pb-1.5 text-[11px] font-extrabold text-redup">
        Balas {g === "kelas" ? "grup kelas" : "keluarga"} (sekali seminggu)
      </p>
      <div className="flex flex-col gap-1.5">
        {opsi.map((o, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              try {
                sesi.balas(g, w, i);
                onBalas(ketEfekBalas(o.efek));
              } catch (e) {
                onGagal(e instanceof Error ? e.message : "Gagal membalas");
              }
            }}
            className="flex items-center justify-between gap-2 rounded-2xl bg-white px-3 py-2 text-left text-sm font-semibold shadow-sm active:bg-[#DCF8C6]"
          >
            <span>{o.teks}</span>
            <span className="shrink-0 text-[10px] font-extrabold text-tosca-tua">
              {ketEfekBalas(o.efek)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
