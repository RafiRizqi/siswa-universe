import type { JenisPT, Kampus, Kategori, Prodi, Rumpun } from "../types";

// Katalog kampus (data). Tier adalah data internal, tidak ditampilkan ke pemain.
const PTN: Record<Exclude<Kategori, "SV">, string[]> = {
  1: ["UI", "UGM", "ITB"],
  2: ["UNAIR", "IPB", "ITS", "UNPAD", "UNDIP", "UB"],
  3: [
    "UNS",
    "UNHAS",
    "USU",
    "UNAND",
    "UPI",
    "UNY",
    "UM",
    "UNESA",
    "UNJ",
    "UNSRI",
    "UNILA",
    "UDAYANA",
  ],
  4: [
    "UNRAM",
    "UNTAN",
    "UNMUL",
    "UNRI",
    "UNJA",
    "UNM",
    "UNP",
    "UNIMA",
    "UNG",
    "UNIMED",
    "UNNES",
    "UNSOED",
    "UPN Veteran Jakarta",
    "UPN Veteran Yogyakarta",
    "UPN Veteran Jawa Timur",
  ],
  5: ["ITERA"],
  6: ["PTN Regional"],
};

const PTS: Record<Exclude<Kategori, "SV">, string[]> = {
  1: ["BINUS"],
  2: ["Telkom University", "UPH", "Atma Jaya"],
  3: ["Trisakti", "UNTAR", "UII", "UMY", "UMM", "UNPAR"],
  4: [
    "Gunadarma",
    "Mercu Buana",
    "Esa Unggul",
    "Pancasila",
    "Bakrie",
    "UMN",
    "UAD",
    "Sanata Dharma",
    "Petra",
    "UBAYA",
  ],
  5: [
    "UNPAM",
    "Budi Luhur",
    "UNINDRA",
    "UNAS",
    "UNISBA",
    "UMJ",
    "UHAMKA",
    "UNIKOM",
    "Widyatama",
  ],
  6: ["PTS Regional"],
};

const SENI = ["ISI Yogyakarta", "ISI Surakarta", "ISI Denpasar"];
const VOKASI = ["PNJ", "POLBAN", "POLINEMA", "PENS", "POLINES"];

// 8 rumpun prodi standar MVP. popularitas = bobot ketertarikan pemain.
export const PRODI_UMUM: {
  kode: string;
  nama: string;
  rumpun: Rumpun;
  popularitas: number;
}[] = [
  { kode: "KED", nama: "Kedokteran", rumpun: "saintek", popularitas: 3.0 },
  {
    kode: "TI",
    nama: "Teknik Informatika",
    rumpun: "saintek",
    popularitas: 2.6,
  },
  { kode: "SIP", nama: "Teknik Sipil", rumpun: "saintek", popularitas: 1.0 },
  { kode: "BIO", nama: "Biologi", rumpun: "saintek", popularitas: 0.7 },
  { kode: "HUK", nama: "Hukum", rumpun: "soshum", popularitas: 1.8 },
  { kode: "MAN", nama: "Manajemen", rumpun: "soshum", popularitas: 2.0 },
  { kode: "PSI", nama: "Psikologi", rumpun: "soshum", popularitas: 2.0 },
  { kode: "AKT", nama: "Akuntansi", rumpun: "soshum", popularitas: 1.3 },
];
const PRODI_SENI = [
  {
    kode: "DKV",
    nama: "Desain Komunikasi Visual",
    rumpun: "seni" as Rumpun,
    popularitas: 1.5,
  },
  {
    kode: "MUS",
    nama: "Seni Musik",
    rumpun: "seni" as Rumpun,
    popularitas: 0.8,
  },
];
const PRODI_VOKASI = [
  {
    kode: "D4TI",
    nama: "D4 Teknik Informatika",
    rumpun: "saintek" as Rumpun,
    popularitas: 1.2,
  },
  {
    kode: "D4AK",
    nama: "D4 Akuntansi",
    rumpun: "soshum" as Rumpun,
    popularitas: 0.8,
  },
];

export interface Katalog {
  kampus: Kampus[];
  prodi: Prodi[];
  kampusById: Map<string, Kampus>;
  prodiById: Map<string, Prodi>;
  popularitas: Map<string, number>;
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function buatKatalog(): Katalog {
  const kampus: Kampus[] = [];
  const prodi: Prodi[] = [];
  const popularitas = new Map<string, number>();
  const tambah = (
    nama: string,
    jenis: JenisPT,
    kategori: Kategori,
    daftar: typeof PRODI_UMUM,
  ) => {
    const k: Kampus = { id: slug(`${jenis}-${nama}`), nama, jenis, kategori };
    kampus.push(k);
    for (const p of daftar) {
      const id = `${k.id}:${p.kode}`;
      prodi.push({
        id,
        kampusId: k.id,
        nama: p.nama,
        rumpun: p.rumpun,
        butuhPortofolio: p.rumpun === "seni",
      });
      popularitas.set(id, p.popularitas);
    }
  };
  for (const t of [1, 2, 3, 4, 5, 6] as const) {
    for (const n of PTN[t]) tambah(n, "PTN", t, PRODI_UMUM);
    for (const n of PTS[t]) tambah(n, "PTS", t, PRODI_UMUM);
  }
  for (const n of SENI) tambah(n, "PTN", "SV", PRODI_SENI);
  for (const n of VOKASI) tambah(n, "PTN", "SV", PRODI_VOKASI);
  return {
    kampus,
    prodi,
    kampusById: new Map(kampus.map((k) => [k.id, k])),
    prodiById: new Map(prodi.map((p) => [p.id, p])),
    popularitas,
  };
}

export function namaKampus(nama: string): string {
  const lengkap: Record<string, string> = {
    UI: "Universitas Indonesia",
    UGM: "Universitas Gadjah Mada",
    ITB: "Institut Teknologi Bandung",
    UNAIR: "Universitas Airlangga",
    IPB: "IPB University",
    ITS: "Institut Teknologi Sepuluh Nopember",
    UNPAD: "Universitas Padjadjaran",
    UNDIP: "Universitas Diponegoro",
    UB: "Universitas Brawijaya",
    BINUS: "BINUS University",
  };
  return lengkap[nama] ?? nama;
}
