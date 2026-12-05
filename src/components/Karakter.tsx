// Karakter 2D siswa SMA (vektor sederhana, acuan gaya; ganti dengan aset ilustrator saat produksi).
import { useId } from "react";

export type Pose =
  | "biasa"
  | "senang"
  | "semangat"
  | "lelah"
  | "tidur"
  | "makan"
  | "olahraga"
  | "kerja"
  | "baca";

const N = "#13183A";
const KULIT = "#F5C9A0";

function Lengan({
  dari,
  ke,
  warna,
}: {
  dari: [number, number];
  ke: [number, number];
  warna: string;
}) {
  const d = `M${dari[0]} ${dari[1]} L${ke[0]} ${ke[1]}`;
  return (
    <>
      <path
        d={d}
        stroke={N}
        strokeWidth={46}
        fill="none"
        strokeLinecap="round"
      />
      <path
        d={d}
        stroke={warna}
        strokeWidth={32}
        fill="none"
        strokeLinecap="round"
      />
    </>
  );
}

// Aksesori kosmetik di kepala/leher.
function Aksesori({ id }: { id?: string }) {
  switch (id) {
    case "aksKacamata":
      return (
        <g fill="none" stroke={N} strokeWidth="6">
          <circle cx="208" cy="170" r="17" fill="#FFFFFF" fillOpacity="0.35" />
          <circle cx="252" cy="170" r="17" fill="#FFFFFF" fillOpacity="0.35" />
          <path d="M225 170 L235 170" />
        </g>
      );
    case "aksTopi":
      return (
        <g stroke={N} strokeWidth="6">
          <path d="M168 128 Q230 70 292 128 Z" fill="#3D7BE8" />
          <path
            d="M226 124 Q300 116 330 132 Q296 140 236 136 Z"
            fill="#3D7BE8"
          />
        </g>
      );
    case "aksPita":
      return (
        <g stroke={N} strokeWidth="5" fill="#FF6B57">
          <path d="M270 98 L300 82 L298 116 Z" />
          <path d="M270 98 L248 78 L244 112 Z" />
          <circle cx="270" cy="98" r="8" />
        </g>
      );
    case "aksHeadphone":
      return (
        <g stroke={N} strokeWidth="6">
          <path
            d="M162 168 Q162 82 230 82 Q298 82 298 168"
            fill="none"
            strokeWidth="9"
          />
          <rect x="146" y="150" width="26" height="42" rx="10" fill="#6A3FC9" />
          <rect x="288" y="150" width="26" height="42" rx="10" fill="#6A3FC9" />
        </g>
      );
    case "aksSyal":
      return (
        <g stroke={N} strokeWidth="6">
          <path
            d="M180 222 Q230 248 280 222 L282 244 Q230 270 178 244 Z"
            fill="#FF6B57"
          />
          <path d="M252 246 L262 300 L242 302 L238 250 Z" fill="#FF6B57" />
        </g>
      );
    case "aksMahkota":
      return (
        <path
          d="M186 104 L196 66 L214 92 L230 58 L246 92 L264 66 L274 104 Z"
          fill="#FFD43B"
          stroke={N}
          strokeWidth="6"
        />
      );
    case "aksToga":
      return (
        <g stroke={N} strokeWidth="6">
          <path d="M150 104 L230 74 L310 104 L230 134 Z" fill="#13183A" />
          <path
            d="M190 118 L190 136 Q230 150 270 136 L270 118"
            fill="#13183A"
          />
          <path d="M296 108 L300 150" stroke="#FFD43B" strokeWidth="5" />
          <circle cx="300" cy="154" r="7" fill="#FFD43B" />
        </g>
      );
    default:
      return null;
  }
}

export function Karakter({
  pose = "biasa",
  className = "",
  label,
  seragam,
  aksesori,
  wajah,
}: {
  pose?: Pose;
  className?: string;
  label?: string;
  seragam?: string[]; // [warna baju, warna celana]
  aksesori?: string;
  wajah?: { kantung?: boolean; kacamata?: boolean }; // jejak perjalanan: kurang tidur, rajin membaca
}) {
  const baju = seragam?.[0] ?? "#FFFFFF";
  const celana = seragam?.[1] ?? "#6B7A90";
  const tangan: Record<Pose, [[number, number], [number, number]]> = {
    biasa: [
      [138, 350],
      [322, 350],
    ],
    senang: [
      [95, 120],
      [360, 112],
    ],
    semangat: [
      [138, 352],
      [345, 118],
    ],
    lelah: [
      [150, 356],
      [310, 356],
    ],
    tidur: [
      [152, 358],
      [308, 358],
    ],
    makan: [
      [138, 350],
      [282, 238],
    ],
    olahraga: [
      [96, 286],
      [364, 286],
    ],
    kerja: [
      [196, 318],
      [264, 318],
    ],
    baca: [
      [166, 318],
      [294, 318],
    ],
  };
  const [kiri, kanan] = tangan[pose];
  const filterId = useId();
  return (
    <svg
      viewBox="0 0 460 540"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
          <feMorphology
            in="SourceAlpha"
            operator="dilate"
            radius="4"
            result="dilated"
          />
          <feFlood floodColor="#ffffff" result="putih" />
          <feComposite in="putih" in2="dilated" operator="in" result="tepi" />
          <feMerge>
            <feMergeNode in="tepi" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <ellipse cx="230" cy="518" rx="120" ry="14" fill={N} opacity="0.18" />
      <g filter={`url(#${filterId})`}>
      <Lengan dari={[170, 250]} ke={kiri} warna={baju} />
      <Lengan dari={[290, 250]} ke={kanan} warna={baju} />
      <rect
        x="172"
        y="350"
        width="50"
        height="140"
        rx="22"
        fill={celana}
        stroke={N}
        strokeWidth="7"
      />
      <rect
        x="238"
        y="350"
        width="50"
        height="140"
        rx="22"
        fill={celana}
        stroke={N}
        strokeWidth="7"
      />
      <ellipse cx="192" cy="494" rx="38" ry="18" fill={N} />
      <ellipse cx="268" cy="494" rx="38" ry="18" fill={N} />
      <rect
        x="214"
        y="200"
        width="32"
        height="36"
        rx="10"
        fill={KULIT}
        stroke={N}
        strokeWidth="7"
      />
      <rect
        x="155"
        y="225"
        width="150"
        height="160"
        rx="46"
        fill={baju}
        stroke={N}
        strokeWidth="7"
      />
      <path
        d="M205 229 L230 262 L255 229"
        fill="none"
        stroke={N}
        strokeWidth="6"
      />
      <rect
        x="252"
        y="286"
        width="30"
        height="20"
        rx="5"
        fill="#FF6B57"
        stroke={N}
        strokeWidth="4"
      />
      {pose === "senang" && (
        <g transform="rotate(12 365 62)">
          <rect
            x="305"
            y="18"
            width="120"
            height="88"
            rx="12"
            fill="#FFFFFF"
            stroke={N}
            strokeWidth="7"
          />
          <path
            d="M315 30 L365 68 L415 30"
            fill="none"
            stroke={N}
            strokeWidth="5"
          />
          <circle
            cx="365"
            cy="84"
            r="14"
            fill="#FF6B57"
            stroke={N}
            strokeWidth="5"
          />
        </g>
      )}
      {pose === "kerja" && (
        <g stroke={N} strokeWidth="7">
          <rect x="176" y="272" width="108" height="78" rx="8" fill="#D9A066" />
          <path d="M176 296 L284 296" strokeWidth="5" />
          <rect
            x="216"
            y="272"
            width="28"
            height="24"
            fill="#F2D7B6"
            strokeWidth="4"
          />
        </g>
      )}
      {pose === "baca" && (
        <g stroke={N} strokeWidth="6">
          <path
            d="M230 286 Q200 272 168 280 L168 334 Q200 326 230 340 Z"
            fill="#FFFFFF"
          />
          <path
            d="M230 286 Q260 272 292 280 L292 334 Q260 326 230 340 Z"
            fill="#FFFFFF"
          />
          <path
            d="M182 296 L216 302 M182 310 L216 316 M244 302 L278 296 M244 316 L278 310"
            strokeWidth="4"
          />
        </g>
      )}
      {pose === "olahraga" && (
        <circle
          cx="350"
          cy="486"
          r="30"
          fill="#FFFFFF"
          stroke={N}
          strokeWidth="7"
        />
      )}
      {pose === "olahraga" && (
        <path
          d="M330 470 L350 486 L372 474 M338 506 L350 486 L366 506"
          fill="none"
          stroke={N}
          strokeWidth="5"
        />
      )}
      {pose === "semangat" && (
        <g transform="rotate(-10 124 332)">
          <rect
            x="92"
            y="290"
            width="64"
            height="84"
            rx="8"
            fill="#FFD43B"
            stroke={N}
            strokeWidth="7"
          />
          <path d="M106 296 L106 368" stroke={N} strokeWidth="5" fill="none" />
        </g>
      )}
      <circle
        cx={kiri[0]}
        cy={kiri[1]}
        r="22"
        fill={KULIT}
        stroke={N}
        strokeWidth="7"
      />
      <circle
        cx={kanan[0]}
        cy={kanan[1]}
        r={pose === "semangat" ? 24 : 22}
        fill={KULIT}
        stroke={N}
        strokeWidth="7"
      />
      {pose === "makan" && (
        <g stroke={N} strokeWidth="6">
          <path d="M262 234 Q300 290 338 234 Z" fill="#FF6B57" />
          <path
            d="M270 228 Q286 210 300 228 M292 226 Q304 206 318 226"
            fill="none"
            stroke="#FFD43B"
            strokeWidth="6"
          />
          <path d="M318 196 L296 236 M330 200 L306 238" strokeWidth="5" />
        </g>
      )}
      <circle
        cx="230"
        cy="160"
        r="66"
        fill={KULIT}
        stroke={N}
        strokeWidth="7"
      />
      <path
        d="M164 160 C160 100 200 82 232 84 C270 86 300 108 296 160 C285 132 262 122 240 128 C228 118 200 120 188 138 C178 142 170 150 164 160 Z"
        fill="#2A1E17"
        stroke={N}
        strokeWidth="7"
      />
      {pose === "olahraga" && (
        <>
          <path
            d="M165 140 Q230 118 295 140 L293 156 Q230 136 167 156 Z"
            fill="#2EC4B6"
            stroke={N}
            strokeWidth="6"
          />
          <circle cx="208" cy="174" r="7" fill={N} />
          <circle cx="252" cy="174" r="7" fill={N} />
          <path
            d="M212 194 Q230 210 248 194"
            stroke={N}
            strokeWidth="6"
            fill="none"
          />
          <path
            d="M300 128 Q308 144 300 154 Q292 144 300 128 Z"
            fill="#5BC0EB"
            stroke={N}
            strokeWidth="4"
          />
        </>
      )}
      {pose === "tidur" && (
        <>
          <path
            d="M198 172 Q208 180 218 172"
            fill="none"
            stroke={N}
            strokeWidth="6"
          />
          <path
            d="M242 172 Q252 180 262 172"
            fill="none"
            stroke={N}
            strokeWidth="6"
          />
          <ellipse cx="230" cy="198" rx="6" ry="5" fill={N} />
        </>
      )}
      {pose === "makan" && (
        <>
          <path
            d="M198 170 Q208 158 218 170"
            fill="none"
            stroke={N}
            strokeWidth="6"
          />
          <path
            d="M242 170 Q252 158 262 170"
            fill="none"
            stroke={N}
            strokeWidth="6"
          />
          <ellipse cx="230" cy="198" rx="10" ry="9" fill={N} />
        </>
      )}
      {(pose === "kerja" || pose === "baca") && (
        <>
          <path
            d={pose === "baca" ? "M200 176 L216 176" : "M201 170 L215 170"}
            stroke={N}
            strokeWidth="7"
          />
          <path
            d={pose === "baca" ? "M244 176 L260 176" : "M245 170 L259 170"}
            stroke={N}
            strokeWidth="7"
          />
          <path
            d={
              pose === "baca"
                ? "M218 198 L242 198"
                : "M212 194 Q230 204 248 194"
            }
            stroke={N}
            strokeWidth="6"
            fill="none"
          />
        </>
      )}
      {pose === "semangat" && (
        <>
          <path
            d="M165 138 Q230 116 295 138 L293 156 Q230 136 167 156 Z"
            fill="#FF6B57"
            stroke={N}
            strokeWidth="6"
          />
          <path
            d="M168 146 L128 132 L134 160 Z"
            fill="#FF6B57"
            stroke={N}
            strokeWidth="5"
          />
          <path d="M194 156 L220 162" stroke={N} strokeWidth="6" />
          <path d="M266 156 L240 162" stroke={N} strokeWidth="6" />
          <circle cx="208" cy="176" r="7" fill={N} />
          <circle cx="252" cy="176" r="7" fill={N} />
          <path
            d="M214 198 Q230 208 246 198"
            stroke={N}
            strokeWidth="6"
            fill="none"
          />
        </>
      )}
      {pose === "senang" && (
        <>
          <path
            d="M198 170 Q208 158 218 170"
            fill="none"
            stroke={N}
            strokeWidth="6"
          />
          <path
            d="M242 170 Q252 158 262 170"
            fill="none"
            stroke={N}
            strokeWidth="6"
          />
          <path
            d="M210 190 Q230 216 250 190 Z"
            fill={N}
            stroke={N}
            strokeWidth="4"
          />
        </>
      )}
      {pose === "biasa" && (
        <>
          <circle cx="208" cy="170" r="7" fill={N} />
          <circle cx="252" cy="170" r="7" fill={N} />
          <path
            d="M212 192 Q230 206 248 192"
            stroke={N}
            strokeWidth="6"
            fill="none"
          />
        </>
      )}
      {pose === "lelah" && (
        <>
          <path d="M198 172 L218 172" stroke={N} strokeWidth="6" />
          <path d="M242 172 L262 172" stroke={N} strokeWidth="6" />
          <path
            d="M214 200 Q230 192 246 200"
            stroke={N}
            strokeWidth="6"
            fill="none"
          />
          <path
            d="M292 120 Q300 136 292 146 Q284 136 292 120 Z"
            fill="#5BC0EB"
            stroke={N}
            strokeWidth="4"
          />
        </>
      )}
      {(pose === "senang" ||
        pose === "biasa" ||
        pose === "makan" ||
        pose === "tidur") && (
        <>
          <ellipse
            cx="192"
            cy="190"
            rx="12"
            ry="7"
            fill="#FF6B57"
            opacity="0.55"
          />
          <ellipse
            cx="268"
            cy="190"
            rx="12"
            ry="7"
            fill="#FF6B57"
            opacity="0.55"
          />
        </>
      )}
      {wajah?.kantung && pose !== "tidur" && (
        <g
          fill="none"
          stroke="#8B6FB0"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.75"
        >
          <path d="M199 186 Q208 191 217 186" />
          <path d="M243 186 Q252 191 261 186" />
        </g>
      )}
      {wajah?.kacamata && aksesori !== "aksKacamata" && pose !== "tidur" && (
        <g fill="none" stroke={N} strokeWidth="5">
          <rect
            x="192"
            y="158"
            width="32"
            height="24"
            rx="9"
            fill="#FFFFFF"
            fillOpacity="0.25"
          />
          <rect
            x="236"
            y="158"
            width="32"
            height="24"
            rx="9"
            fill="#FFFFFF"
            fillOpacity="0.25"
          />
          <path d="M224 168 L236 168" />
        </g>
      )}
      {!(
        (pose === "semangat" || pose === "olahraga") &&
        (aksesori === "aksTopi" ||
          aksesori === "aksToga" ||
          aksesori === "aksMahkota")
      ) && <Aksesori id={aksesori} />}
      </g>
    </svg>
  );
}
