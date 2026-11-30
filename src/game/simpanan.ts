import { DEFAULT_CONFIG } from "../engine/config";

export const VERSI_SIMPANAN = 7;

export function mingguDariSimpanan(sv: {
  log: { t: string }[];
  opsi: { mode?: string };
}): number {
  return (
    sv.log.filter((l) => l.t === "m" || l.t === "w").length +
    1 +
    (sv.opsi.mode === "sebulan" ? DEFAULT_CONFIG.mingguSNBP - 1 : 0)
  );
}

export function tautanTantangan(kode: string): string {
  try {
    return `${location.origin}${location.pathname}?kode=${encodeURIComponent(kode)}`;
  } catch {
    return kode;
  }
}
