import { hitungAngkatanLalu } from "./angkatanLalu";
import type { TantanganId } from "../engine/simulasi/modifier";

interface PesanMasuk {
  id: number;
  seed: number;
  tantangan?: TantanganId;
}

self.onmessage = (e: MessageEvent<PesanMasuk>) => {
  const { id, seed, tantangan } = e.data;
  try {
    const hasil = hitungAngkatanLalu(seed, tantangan);
    self.postMessage({ id, hasil });
  } catch (err) {
    self.postMessage({ id, error: err instanceof Error ? err.message : String(err) });
  }
};
