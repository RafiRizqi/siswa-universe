// Kartu rapor 9:16 (1080×1920) digambar di canvas untuk diunduh atau dibagikan.
import qrcode from "qrcode-generator";
import { namaKampus, type Hasil } from "../engine";
import type { Sesi } from "../game/sesi";
import { tautanTantangan } from "../game/simpanan";

export { tautanTantangan };

// Matriks modul QR (true = hitam).
export function matriksQR(teks: string): boolean[][] {
  const q = qrcode(0, "M");
  q.addData(teks);
  q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => q.isDark(r, c)),
  );
}

function bungkus(
  ctx: CanvasRenderingContext2D,
  teks: string,
  x: number,
  y: number,
  maks: number,
  tinggiBaris: number,
): number {
  const kata = teks.split(" ");
  let baris = "";
  for (const k of kata) {
    const coba = baris ? `${baris} ${k}` : k;
    if (ctx.measureText(coba).width > maks && baris) {
      ctx.fillText(baris, x, y);
      y += tinggiBaris;
      baris = k;
    } else baris = coba;
  }
  if (baris) ctx.fillText(baris, x, y);
  return y + tinggiBaris;
}

function kotak(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  isi: string,
  garis = "#13183A",
  tebal = 8,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = isi;
  ctx.fill();
  ctx.lineWidth = tebal;
  ctx.strokeStyle = garis;
  ctx.stroke();
}

export async function buatKartuPng(
  sesi: Sesi,
  hasil: Hasil,
  opsi: { gelar?: string; bingkai?: string[] },
): Promise<Blob | null> {
  const W = 1080;
  const H = 1920;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const lolos = hasil.diterima;
  const navy = "#13183A";
  const font = (
    b: number,
    s: number,
    f = "'Bricolage Grotesque', system-ui, sans-serif",
  ) => `${b} ${s}px ${f}`;
  try {
    await document.fonts?.ready;
  } catch {
    /* font cadangan */
  }

  // latar + bingkai kosmetik
  ctx.fillStyle = lolos ? "#FFD43B" : "#2B2A6B";
  ctx.fillRect(0, 0, W, H);
  if (opsi.bingkai?.length) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    opsi.bingkai.forEach((w, i) =>
      g.addColorStop(i / Math.max(1, opsi.bingkai!.length - 1), w),
    );
    ctx.lineWidth = 36;
    ctx.strokeStyle = g;
    ctx.strokeRect(18, 18, W - 36, H - 36);
  }

  // header
  kotak(ctx, 70, 80, 420, 96, 48, lolos ? navy : "#FFD43B", navy, 6);
  ctx.fillStyle = lolos ? "#FFD43B" : navy;
  ctx.font = font(800, 46);
  ctx.textBaseline = "middle";
  ctx.fillText("SISWA VERSE", 108, 130);
  ctx.textAlign = "right";
  ctx.fillStyle = lolos ? navy : "#FFFFFF";
  ctx.font = font(700, 34, "'Plus Jakarta Sans', system-ui, sans-serif");
  ctx.fillText(
    `Angkatan #${sesi.nomorAngkatan} · ${hasil.jalur}`,
    W - 70,
    130,
    460,
  );
  ctx.textAlign = "left";

  // stempel
  ctx.save();
  ctx.translate(W / 2, 330);
  ctx.rotate(-0.08);
  kotak(ctx, -400, -110, 800, 220, 40, "#FFFFFF", navy, 12);
  ctx.fillStyle = lolos ? "#FF6B57" : "#2EC4B6";
  ctx.font = font(800, 150);
  ctx.textAlign = "center";
  ctx.fillText(lolos ? "DITERIMA!" : "BELUM", 6, 6);
  ctx.fillStyle = navy;
  ctx.fillText(lolos ? "DITERIMA!" : "BELUM", 0, 0);
  ctx.restore();
  ctx.textAlign = "left";

  // kartu isi
  kotak(ctx, 70, 500, W - 140, 980, 56, "#FFFFFF", navy, 10);
  ctx.fillStyle = navy;
  ctx.font = font(800, 40, "'Plus Jakarta Sans', system-ui, sans-serif");
  ctx.fillText(
    `${lolos ? "SELAMAT" : "SEMANGAT"}, ${sesi.pemain.nama.toUpperCase()}!`,
    120,
    580,
  );
  ctx.font = font(700, 32, "ui-monospace, monospace");
  ctx.fillStyle = "#4B5275";
  ctx.fillText(`ID ${sesi.pemain.id}`, 120, 635);

  const pid = hasil.prodiId ?? hasil.pilihanTerdekat;
  let y = 740;
  if (pid) {
    const n = sesi.namaProdi(pid);
    ctx.fillStyle = navy;
    ctx.font = font(800, lolos ? 88 : 60);
    ctx.textBaseline = "alphabetic";
    y = bungkus(
      ctx,
      lolos ? namaKampus(n.kampus) : `Paling dekat: ${namaKampus(n.kampus)}`,
      120,
      y,
      W - 240,
      lolos ? 96 : 70,
    );
    ctx.font = font(700, 44, "'Plus Jakarta Sans', system-ui, sans-serif");
    ctx.fillStyle = "#4B5275";
    ctx.fillText(n.prodi, 120, y);
    y += 70;
  }
  if (opsi.gelar) {
    const teksGelar = `★ ${opsi.gelar}`;
    ctx.font = font(800, 38);
    const lebar = Math.min(
      W - 240,
      Math.ceil(ctx.measureText(teksGelar).width) + 56,
    );
    kotak(ctx, 120, y, lebar, 76, 38, "#6A3FC9", navy, 6);
    ctx.fillStyle = "#FFFFFF";
    ctx.textBaseline = "middle";
    ctx.fillText(teksGelar, 146, y + 40, lebar - 52);
    ctx.textBaseline = "alphabetic";
    y += 110;
  }

  // dua kotak angka
  const kiri = lolos
    ? {
        t: "Orang yang diterima",
        v: `ke-${hasil.urutanDiterima}`,
        s: `dari ${hasil.kursi} kursi`,
        w: "#2EC4B6",
      }
    : {
        t: "Peringkat pendaftar",
        v: `#${hasil.peringkatPendaftar ?? "-"}`,
        s: `dari ${hasil.jumlahPeminat ?? "-"} peminat`,
        w: "#2EC4B6",
      };
  const kanan = lolos
    ? {
        t: "Peringkat pendaftar",
        v: `#${hasil.peringkatPendaftar}`,
        s: `dari ${hasil.jumlahPeminat} peminat`,
        w: "#FF6B57",
      }
    : {
        t: "Kurang dari batas",
        v: `${Math.max(1, Math.round(-(hasil.selisih ?? 0)))}`,
        s: "poin lagi",
        w: "#FFD43B",
      };
  for (const [i, b] of [kiri, kanan].entries()) {
    const x = 120 + i * 430;
    kotak(ctx, x, y, 400, 260, 32, b.w, navy, 8);
    ctx.fillStyle = navy;
    ctx.font = font(700, 30, "'Plus Jakarta Sans', system-ui, sans-serif");
    ctx.fillText(b.t, x + 30, y + 60);
    ctx.font = font(800, 104);
    ctx.fillText(b.v, x + 30, y + 170);
    ctx.font = font(700, 32, "'Plus Jakarta Sans', system-ui, sans-serif");
    ctx.fillText(b.s, x + 30, y + 225);
  }
  ctx.font = font(700, 34, "'Plus Jakarta Sans', system-ui, sans-serif");
  ctx.fillStyle = "#4B5275";
  ctx.fillText(
    `Skor ${Math.round(hasil.skor).toLocaleString("id-ID")}${hasil.nilaiBatas !== undefined && Number.isFinite(hasil.nilaiBatas) ? ` · batas ${Math.round(hasil.nilaiBatas).toLocaleString("id-ID")}` : ""}`,
    120,
    Math.min(1440, y + 330),
  );

  // QR + ajakan
  const kode = sesi.kode;
  kotak(ctx, 70, 1540, W - 140, 300, 48, lolos ? navy : "#FFD43B", navy, 8);
  const m = matriksQR(tautanTantangan(kode));
  const sel = Math.floor(220 / (m.length + 4));
  const qx = 110;
  const qy = 1580;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(qx, qy, sel * (m.length + 4), sel * (m.length + 4));
  ctx.fillStyle = navy;
  m.forEach((baris, r) =>
    baris.forEach(
      (hitam, k) =>
        hitam && ctx.fillRect(qx + (k + 2) * sel, qy + (r + 2) * sel, sel, sel),
    ),
  );
  ctx.fillStyle = lolos ? "#FFD43B" : navy;
  ctx.font = font(800, 54);
  ctx.fillText(
    lolos ? "Bisa ngalahin skorku?" : "Kamu bisa lebih baik?",
    370,
    1650,
    W - 140 - 330,
  );
  ctx.fillStyle = lolos ? "#FFFFFF" : navy;
  ctx.font = font(700, 32, "'Plus Jakarta Sans', system-ui, sans-serif");
  ctx.fillText("Pindai QR atau pakai kode:", 370, 1720, W - 140 - 330);
  ctx.font = font(800, 44, "ui-monospace, monospace");
  ctx.fillText(kode, 370, 1785, W - 140 - 330);

  return await new Promise((res) => c.toBlob((b) => res(b), "image/png"));
}

type PenyimpanArtifact = {
  save: (r: { filename: string; data: Blob }) => Promise<{ status: string }>;
};
type ClaudeHost = { use: (n: string) => Promise<PenyimpanArtifact | null> };

// Bagikan lewat share sheet bila didukung; kalau tidak, unduh file.
// Di dalam viewer artifact claude.ai, unduhan wajib lewat kapabilitas `downloads`.
export async function bagikanAtauUnduh(
  blob: Blob,
  nama: string,
): Promise<"bagikan" | "unduh" | "batal"> {
  const host = (window as unknown as { claude?: ClaudeHost }).claude;
  if (host?.use) {
    const dl = await host.use("downloads").catch(() => null);
    if (dl) {
      try {
        await dl.save({ filename: nama, data: blob });
        return "unduh";
      } catch {
        return "batal";
      }
    }
  }
  const file = new File([blob], nama, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "Rapor Siswa Verse" });
      return "bagikan";
    } catch {
      /* dibatalkan: lanjut unduh */
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "unduh";
}
