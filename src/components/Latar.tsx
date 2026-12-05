// Latar dinding untuk tempat di dalam ruangan: dinding berjendela (langit tetap terlihat lewat jendela),
// jam dinding yang menunjukkan jam giliran, dan perabot khas tiap tempat.
// Tempat luar ruangan tidak memakai latar ini (langit penuh).
import { useId } from "react";
import type { FaseId, TempatId } from "../engine";

// Jam yang ditunjukkan jam dinding untuk tiap giliran (0..7), giliran 8 = hari selesai.
const JAM: [number, number][] = [
  [7, 0],
  [8, 30],
  [10, 0],
  [11, 30],
  [14, 30],
  [16, 30],
  [19, 30],
  [21, 0],
  [22, 0],
];

interface Gaya {
  dinding: string;
  lis?: string; // warna lis bawah dinding
  jendela: [number, number, number, number][]; // x, y, lebar, tinggi
}

const DALAM: Partial<Record<TempatId, Gaya>> = {
  kelas: { dinding: "#F4E7C8", lis: "#D9C49A", jendela: [[256, 50, 72, 60]] },
  lab: { dinding: "#E3EEF7", lis: "#B9CEE0", jendela: [[256, 50, 72, 60]] },
  perpus: { dinding: "#EAD9BF", lis: "#C9AE86", jendela: [] },
  rumah: { dinding: "#F7E1D0", lis: "#E2BFA3", jendela: [[30, 42, 96, 70]] },
  kantin: { dinding: "#FFF1D6", lis: "#F2C98B", jendela: [[254, 50, 76, 52]] },
  bimbel: { dinding: "#EEE8FA", lis: "#CFC3EE", jendela: [[258, 50, 70, 60]] },
  kafe: { dinding: "#B8735A", lis: "#8E5340", jendela: [[24, 42, 84, 66]] },
  bk: { dinding: "#E4EAFF", lis: "#C2CCF2", jendela: [[256, 50, 72, 60]] },
  kerja: { dinding: "#DADBE4", lis: "#B7B9C9", jendela: [[256, 50, 72, 60]] },
  tokoBuku: { dinding: "#F1E2C8", lis: "#D6BD94", jendela: [] },
  klinik: { dinding: "#E9F7F3", lis: "#9ED8C8", jendela: [[256, 50, 72, 60]] },
  lokasiUtbk: {
    dinding: "#ECEEF5",
    lis: "#C7CBDA",
    jendela: [[256, 50, 72, 60]],
  },
};

// Tempat yang perabotnya sudah digambar di latar, jadi emoji properti tidak perlu ditampilkan lagi.
export const LATAR_LENGKAP = new Set<TempatId>([
  "kelas",
  "perpus",
  "tokoBuku",
  "lab",
  "bimbel",
]);

export function punyaLatar(t: TempatId) {
  return t in DALAM;
}

const NAVY = "#13183A";

function Jam({ x, y, giliran }: { x: number; y: number; giliran: number }) {
  const [h, m] = JAM[Math.max(0, Math.min(8, giliran))];
  const sudutJam = ((h % 12) + m / 60) * 30;
  const sudutMenit = m * 6;
  const ujung = (sudut: number, r: number) => {
    const rad = ((sudut - 90) * Math.PI) / 180;
    return [x + r * Math.cos(rad), y + r * Math.sin(rad)];
  };
  const [jx, jy] = ujung(sudutJam, 6.5);
  const [mx, my] = ujung(sudutMenit, 9.5);
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={13}
        fill="#fff"
        stroke={NAVY}
        strokeWidth={2.5}
      />
      {[0, 90, 180, 270].map((s) => {
        const [a, b] = ujung(s, 10.5);
        return <circle key={s} cx={a} cy={b} r={0.9} fill={NAVY} />;
      })}
      <line
        x1={x}
        y1={y}
        x2={jx}
        y2={jy}
        stroke={NAVY}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <line
        x1={x}
        y1={y}
        x2={mx}
        y2={my}
        stroke="#FF6B57"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <circle cx={x} cy={y} r={1.6} fill={NAVY} />
    </g>
  );
}

function Rak({
  x,
  y,
  w,
  h,
  seed,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  seed: number;
}) {
  const warna = [
    "#FF6B57",
    "#2EC4B6",
    "#6A3FC9",
    "#FFD43B",
    "#3D7BE8",
    "#E8A33D",
  ];
  const tingkat = 3;
  const tinggiT = h / tingkat;
  const buku: React.ReactNode[] = [];
  for (let t = 0; t < tingkat; t++) {
    let bx = x + 4;
    let i = 0;
    while (bx < x + w - 8) {
      const lebar = 5 + ((seed + t * 7 + i * 3) % 4);
      const tinggi = tinggiT - 6 - ((seed + i + t) % 3) * 2;
      buku.push(
        <rect
          key={`${t}-${i}`}
          x={bx}
          y={y + (t + 1) * tinggiT - 2 - tinggi}
          width={lebar}
          height={tinggi}
          fill={warna[(seed + i * 5 + t) % warna.length]}
          stroke={NAVY}
          strokeWidth={1}
        />,
      );
      bx += lebar + 1;
      i++;
    }
  }
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill="#A9744F"
        stroke={NAVY}
        strokeWidth={2.5}
        rx={2}
      />
      {buku}
      {[1, 2].map((t) => (
        <rect
          key={t}
          x={x}
          y={y + t * tinggiT - 2}
          width={w}
          height={3}
          fill="#7E5236"
        />
      ))}
    </g>
  );
}

function Papan({
  x,
  y,
  w,
  h,
  warna,
  bingkai,
  baris,
  warnaTeks,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  warna: string;
  bingkai: string;
  baris: string[];
  warnaTeks: string;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={3}
        fill={warna}
        stroke={bingkai}
        strokeWidth={5}
      />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={3}
        fill="none"
        stroke={NAVY}
        strokeWidth={1.5}
      />
      {baris.map((t, i) => (
        <text
          key={i}
          x={x + 10}
          y={y + 19 + i * 16}
          fill={warnaTeks}
          fontFamily="var(--font-display)"
          fontWeight={i === 0 ? 800 : 600}
          fontSize={Math.min(i === 0 ? 13 : 11, (w - 18) / (t.length * 0.6))}
        >
          {t}
        </text>
      ))}
    </g>
  );
}

// Kamar yang ikut berkembang: jejak perjalanan setahun terlihat di dinding & rak.
export interface IsiKamar {
  buku: number; // 0..3, makin tinggi kemampuan makin banyak buku
  piala: boolean; // prestasi olimpiade/lomba
  sertifikat: boolean; // menang lomba esai / prestasi tinggi
  fotoNadia: boolean; // sahabat dekat
  catatan?: string; // tulisan di sticky note
}

function Kamar({ kamar }: { kamar?: IsiKamar }) {
  const k = kamar ?? {
    buku: 0,
    piala: false,
    sertifikat: false,
    fotoNadia: false,
  };
  const jumlahBuku = [2, 5, 8, 11][Math.max(0, Math.min(3, k.buku))];
  const warna = [
    "#FF6B57",
    "#2EC4B6",
    "#6A3FC9",
    "#FFD43B",
    "#3D7BE8",
    "#E8A33D",
  ];
  return (
    <g>
      {/* foto keluarga / bersama Nadia */}
      <rect
        x={262}
        y={44}
        width={54}
        height={42}
        fill="#FFF"
        stroke={NAVY}
        strokeWidth={2.5}
      />
      <rect x={268} y={50} width={42} height={30} fill="#BFE6FF" />
      {k.fotoNadia ? (
        <>
          <circle
            cx={281}
            cy={66}
            r={7}
            fill="#F5C9A0"
            stroke={NAVY}
            strokeWidth={1.5}
          />
          <path d="M273 64 Q281 54 289 64" fill="#3B2418" />
          <circle
            cx={297}
            cy={66}
            r={7}
            fill="#F5C9A0"
            stroke={NAVY}
            strokeWidth={1.5}
          />
          <path d="M290 66 Q290 54 297 56 Q305 56 304 70" fill="#3B2418" />
          <path d="M289 76 l2 -2 l2 2 l-2 3 z" fill="#FF6B57" />
        </>
      ) : (
        <>
          <circle cx={282} cy={64} r={6} fill="#FFD43B" />
          <circle cx={296} cy={66} r={6} fill="#FF6B57" />
        </>
      )}
      {/* sertifikat lomba */}
      {k.sertifikat && (
        <g>
          <rect
            x={322}
            y={46}
            width={26}
            height={34}
            fill="#FFF8E1"
            stroke={NAVY}
            strokeWidth={2}
          />
          <path
            d="M327 54 H343 M327 60 H343 M327 66 H338"
            stroke="#8E5340"
            strokeWidth={1.5}
          />
          <circle
            cx={340}
            cy={73}
            r={4}
            fill="#FF6B57"
            stroke={NAVY}
            strokeWidth={1}
          />
        </g>
      )}
      {/* rak buku: makin penuh seiring kemampuanmu */}
      <rect
        x={258}
        y={112}
        width={92}
        height={5}
        fill="#8E5340"
        stroke={NAVY}
        strokeWidth={1.5}
      />
      {Array.from({ length: jumlahBuku }, (_, i) => (
        <rect
          key={i}
          x={262 + i * 7}
          y={112 - (16 + (i % 3) * 3)}
          width={6}
          height={16 + (i % 3) * 3}
          fill={warna[i % warna.length]}
          stroke={NAVY}
          strokeWidth={1}
        />
      ))}
      {k.piala && (
        <g transform="translate(336 90)">
          <path
            d="M0 0 H14 V6 Q14 14 7 15 Q0 14 0 6 Z"
            fill="#FFD43B"
            stroke={NAVY}
            strokeWidth={1.5}
          />
          <rect
            x={4}
            y={15}
            width={6}
            height={4}
            fill="#E8A33D"
            stroke={NAVY}
            strokeWidth={1}
          />
          <rect
            x={1}
            y={19}
            width={12}
            height={3}
            fill="#8E5340"
            stroke={NAVY}
            strokeWidth={1}
          />
        </g>
      )}
      {/* sticky note target */}
      {k.catatan && (
        <g transform="rotate(-6 150 56)">
          <rect
            x={134}
            y={40}
            width={34}
            height={28}
            fill="#FFE68A"
            stroke={NAVY}
            strokeWidth={1.5}
          />
          <text
            x={151}
            y={52}
            textAnchor="middle"
            fontSize={7}
            fontWeight={800}
            fill={NAVY}
          >
            TARGET
          </text>
          <text
            x={151}
            y={62}
            textAnchor="middle"
            fontSize={Math.min(8, 30 / Math.max(1, k.catatan.length * 0.55))}
            fontWeight={800}
            fill="#C2410C"
          >
            {k.catatan}
          </text>
        </g>
      )}
    </g>
  );
}

function Perabot({
  tempat,
  tulisan,
  kamar,
}: {
  tempat: TempatId;
  tulisan: string;
  kamar?: IsiKamar;
}) {
  switch (tempat) {
    case "kelas":
      return (
        <Papan
          x={18}
          y={44}
          w={142}
          h={72}
          warna="#2F5D46"
          bingkai="#B98A57"
          warnaTeks="#F4F1E4"
          baris={[
            tulisan || "Selamat pagi!",
            "Bab 3 · latihan",
            "PR hal. 47 no. 1–5",
          ]}
        />
      );
    case "lab":
      return (
        <Papan
          x={18}
          y={44}
          w={142}
          h={72}
          warna="#FFFFFF"
          bingkai="#C9D2DE"
          warnaTeks="#3D7BE8"
          baris={[tulisan || "Lab komputer", "Simulasi CBT", "Login: NISN"]}
        />
      );
    case "bimbel":
      return (
        <Papan
          x={18}
          y={44}
          w={150}
          h={72}
          warna="#FFFFFF"
          bingkai="#C9C1E6"
          warnaTeks="#6A3FC9"
          baris={["Target PTN 2027", "Pembahasan PK", "x² − 5x + 6 = 0"]}
        />
      );
    case "kantin":
      return (
        <Papan
          x={18}
          y={44}
          w={124}
          h={68}
          warna="#13183A"
          bingkai="#E8A33D"
          warnaTeks="#FFF3C4"
          baris={["MENU", "Mie ayam 10rb", "Es teh 4rb"]}
        />
      );
    case "kafe":
      return (
        <Papan
          x={250}
          y={44}
          w={96}
          h={64}
          warna="#2B2B2B"
          bingkai="#5A3A2C"
          warnaTeks="#FFF3C4"
          baris={["Kopi", "Susu 18rb", "Teh 12rb"]}
        />
      );
    case "perpus":
    case "tokoBuku":
      return (
        <>
          <Rak x={14} y={40} w={110} h={106} seed={3} />
          <Rak x={252} y={40} w={94} h={106} seed={8} />
        </>
      );
    case "kerja":
      return (
        <g>
          <rect
            x={16}
            y={40}
            width={100}
            height={100}
            fill="#C9C9D6"
            stroke={NAVY}
            strokeWidth={2.5}
          />
          {[0, 1].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}${c}`}
                x={22 + c * 31}
                y={48 + r * 46}
                width={27}
                height={38}
                fill={["#E8C79A", "#D9B07A", "#F0D6A8"][(r + c) % 3]}
                stroke={NAVY}
                strokeWidth={1.5}
              />
            )),
          )}
        </g>
      );
    case "bk":
      return (
        <g>
          <rect
            x={20}
            y={44}
            width={120}
            height={76}
            rx={3}
            fill="#C99A6B"
            stroke={NAVY}
            strokeWidth={2.5}
          />
          {[
            [28, 52, "#FFFFFF"],
            [72, 56, "#FFF3C4"],
            [34, 86, "#DDF2EE"],
            [86, 84, "#FFFFFF"],
          ].map(([x, y, f], i) => (
            <g key={i}>
              <rect
                x={x as number}
                y={y as number}
                width={38}
                height={28}
                fill={f as string}
                stroke={NAVY}
                strokeWidth={1.2}
              />
              <circle
                cx={(x as number) + 19}
                cy={(y as number) + 2}
                r={2}
                fill="#FF6B57"
              />
            </g>
          ))}
        </g>
      );
    case "rumah":
      return <Kamar kamar={kamar} />;
    case "klinik":
      return (
        <g>
          <rect
            x={40}
            y={40}
            width={50}
            height={50}
            rx={6}
            fill="#FFFFFF"
            stroke={NAVY}
            strokeWidth={2.5}
          />
          <rect x={60} y={48} width={10} height={34} fill="#2EC4B6" />
          <rect x={48} y={60} width={34} height={10} fill="#2EC4B6" />
        </g>
      );
    case "lokasiUtbk":
      return (
        <g>
          <rect x={18} y={46} width={150} height={30} rx={4} fill="#13183A" />
          <text
            x={93}
            y={66}
            textAnchor="middle"
            fill="#FFD43B"
            fontFamily="var(--font-display)"
            fontWeight={800}
            fontSize={13}
          >
            UTBK-SNBT
          </text>
        </g>
      );
    default:
      return null;
  }
}

export function Latar({
  tempat,
  fase,
  giliran,
  judul,
  kamar,
}: {
  tempat: TempatId;
  fase: FaseId;
  giliran: number;
  judul: string;
  kamar?: IsiKamar;
}) {
  const idKlip = "klip" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const g = DALAM[tempat];
  if (!g) return null;
  const lubang = g.jendela
    .map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}Z`)
    .join(" ");
  const tulisan = judul.includes("·")
    ? judul.split("·").slice(1).join("·").trim()
    : "";
  const malam = fase === "malam";
  return (
    <svg
      className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100%-3.5rem)] w-full"
      viewBox="0 0 360 168"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden
    >
      {/* dinding dengan lubang jendela: langit & matahari/bulan tetap terlihat */}
      <path
        d={`M-200 -100H560V168H-200Z ${lubang}`}
        fill={g.dinding}
        fillRule="evenodd"
      />
      <clipPath id={idKlip}>
        <path d={`M-200 -100H560V168H-200Z ${lubang}`} clipRule="evenodd" />
      </clipPath>
      {tempat === "kafe" && (
        <g clipPath={`url(#${idKlip})`}>
          {Array.from({ length: 9 }, (_, r) => (
            <line
              key={r}
              x1={-200}
              x2={560}
              y1={r * 18 + 6}
              y2={r * 18 + 6}
              stroke="#8E5340"
              strokeWidth={1.5}
              opacity={0.55}
            />
          ))}
        </g>
      )}
      {tempat === "kantin" &&
        Array.from({ length: 16 }, (_, c) => (
          <line
            key={c}
            x1={c * 24}
            x2={c * 24}
            y1={120}
            y2={168}
            stroke="#F2C98B"
            strokeWidth={1.5}
          />
        ))}
      {g.lis && <rect x={-200} y={156} width={760} height={12} fill={g.lis} />}
      {/* bingkai jendela */}
      {g.jendela.map(([x, y, w, h], i) => (
        <g key={i}>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={6}
          />
          <rect
            x={x - 3}
            y={y - 3}
            width={w + 6}
            height={h + 6}
            fill="none"
            stroke={NAVY}
            strokeWidth={2}
          />
          <line
            x1={x + w / 2}
            x2={x + w / 2}
            y1={y}
            y2={y + h}
            stroke="#FFFFFF"
            strokeWidth={4}
          />
          <line
            x1={x}
            x2={x + w}
            y1={y + h / 2}
            y2={y + h / 2}
            stroke="#FFFFFF"
            strokeWidth={4}
          />
          {tempat === "rumah" && (
            <>
              <path
                d={`M${x - 6} ${y - 6}h${w * 0.32}q-6 ${h * 0.6} 4 ${h + 10}h-${w * 0.32 - 2}Z`}
                fill="#FF6B57"
                stroke={NAVY}
                strokeWidth={1.5}
              />
              <path
                d={`M${x + w + 6} ${y - 6}h-${w * 0.32}q6 ${h * 0.6} -4 ${h + 10}h${w * 0.32 - 2}Z`}
                fill="#FF6B57"
                stroke={NAVY}
                strokeWidth={1.5}
              />
            </>
          )}
        </g>
      ))}
      <Perabot tempat={tempat} tulisan={tulisan} kamar={kamar} />
      <Jam x={234} y={60} giliran={giliran} />
      {/* malam: ruangan diterangi lampu, sedikit lebih redup */}
      {malam && (
        <path
          d={`M-200 -100H560V168H-200Z ${lubang}`}
          fill="#1B2150"
          opacity={0.28}
          fillRule="evenodd"
        />
      )}
    </svg>
  );
}
