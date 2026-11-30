// Dampak perlengkapan: bandingkan bot tanpa item, set Langka, dan set Legendaris maksimal.
import {
  Angkatan,
  bonusItem,
  bonusLencanaKampus,
  bonusLencanaProdi,
  buatAgenBot,
  buatKatalog,
  DEFAULT_CONFIG,
  gabungBonus,
  Rng,
  type Agen,
  type Bonus,
  type Item,
  type StatAngkatan,
  type TierAlat,
} from "../src/engine/index";
const kat = buatKatalog();
const item = (
  slot: Item["slot"],
  tier: TierAlat,
  subtes?: Item["subtes"],
): Item => ({ uid: "", slot, tier, nama: "", subtes, didapat: "" });
const set = (tier: TierAlat, almamater: boolean): Bonus =>
  gabungBonus([
    bonusItem(item("buku", tier, "PK")),
    bonusItem(item("pena", tier)),
    bonusItem(item("pensil", tier)),
    bonusItem(item("penghapus", tier)),
    ...(almamater
      ? [bonusLencanaKampus(kat, "ptn-ui"), bonusLencanaProdi(kat, "ptn-ui:TI")]
      : []),
  ]);
const grup = {
  tanpa: undefined as Bonus | undefined,
  langka: set(3, false),
  legendaris: set(5, true),
};
const tot: Record<string, { n: number; ptn: number; top: number }> = {};
for (const seed of [1, 2, 3, 4]) {
  let lalu: StatAngkatan | undefined;
  for (let a = 0; a < 2; a++) {
    const rng = new Rng(seed * 77 + a);
    const agen: Agen[] = [];
    for (let i = 0; i < 1000; i++) {
      const g = i % 10 < 6 ? "tanpa" : i % 10 < 8 ? "langka" : "legendaris";
      const ag = buatAgenBot(kat, DEFAULT_CONFIG, rng, i, grup[g]);
      ag.label = { ...ag.label, gear: g };
      agen.push(ag);
    }
    const ang = new Angkatan(kat, DEFAULT_CONFIG, agen, lalu);
    ang.jalankanSampaiSelesai();
    lalu = ang.statistik();
    if (a === 1)
      for (const ag of ang.agen) {
        const g = ag.label!.gear;
        const x = (tot[g] ??= { n: 0, ptn: 0, top: 0 });
        x.n++;
        const h = ag.akhir;
        if (h?.diterima && h.prodiId) {
          const k = kat.kampusById.get(kat.prodiById.get(h.prodiId)!.kampusId)!;
          if (k.jenis === "PTN") {
            x.ptn++;
            if (k.kategori === 1 || k.kategori === 2) x.top++;
          }
        }
      }
  }
}
console.log(
  "Bonus set Legendaris + almamater UI:",
  JSON.stringify(grup.legendaris),
);
console.table(
  Object.entries(tot).map(([g, x]) => ({
    perlengkapan: g,
    n: x.n,
    "Tembus PTN": ((x.ptn / x.n) * 100).toFixed(1) + "%",
    "PTN Tier 1-2": ((x.top / x.n) * 100).toFixed(1) + "%",
  })),
);
