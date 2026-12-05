// Wajah tokoh cerita (vektor sederhana) dengan ekspresi. Dipakai di avatar, adegan komik, dan kota.
import { useId, useState } from "react";
import { TOKOH, type Pembicara } from "../engine";
import { GAMBAR_TOKOH } from "../lib/asetGambar";

export type Ekspresi = "biasa" | "senang" | "sedih" | "kaget" | "serius";

const N = "#13183A";
const KULIT = "#F5C9A0";
const KULIT_TUA = "#E0A87A";

function Mata({ e }: { e: Ekspresi }) {
  if (e === "senang")
    return (
      <g fill="none" stroke={N} strokeWidth="4" strokeLinecap="round">
        <path d="M33 52 Q39 45 45 52" />
        <path d="M55 52 Q61 45 67 52" />
      </g>
    );
  if (e === "kaget")
    return (
      <g fill="#fff" stroke={N} strokeWidth="3">
        <circle cx="39" cy="51" r="6" />
        <circle cx="61" cy="51" r="6" />
        <circle cx="39" cy="51" r="2.4" fill={N} />
        <circle cx="61" cy="51" r="2.4" fill={N} />
      </g>
    );
  return (
    <g fill={N}>
      <circle cx="39" cy="52" r="4" />
      <circle cx="61" cy="52" r="4" />
    </g>
  );
}

function Alis({ e }: { e: Ekspresi }) {
  const d =
    e === "sedih"
      ? "M31 43 L45 40 M55 40 L69 43"
      : e === "serius"
        ? "M31 39 L45 44 M55 44 L69 39"
        : e === "kaget"
          ? "M31 37 Q38 33 45 37 M55 37 Q62 33 69 37"
          : "M32 42 Q38 39 45 41 M55 41 Q62 39 68 42";
  return (
    <path
      d={d}
      fill="none"
      stroke={N}
      strokeWidth="3.5"
      strokeLinecap="round"
    />
  );
}

function Mulut({ e }: { e: Ekspresi }) {
  if (e === "senang")
    return (
      <path
        d="M40 64 Q50 76 60 64 Z"
        fill={N}
        stroke={N}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    );
  if (e === "sedih")
    return (
      <path
        d="M41 70 Q50 63 59 70"
        fill="none"
        stroke={N}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    );
  if (e === "kaget") return <ellipse cx="50" cy="68" rx="5" ry="6" fill={N} />;
  if (e === "serius")
    return (
      <path
        d="M42 67 L58 67"
        stroke={N}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    );
  return (
    <path
      d="M42 65 Q50 71 58 65"
      fill="none"
      stroke={N}
      strokeWidth="3.5"
      strokeLinecap="round"
    />
  );
}

function Pipi({ e }: { e: Ekspresi }) {
  if (e === "sedih" || e === "serius") return null;
  return (
    <g fill="#FF6B57" opacity="0.45">
      <ellipse cx="31" cy="61" rx="5" ry="3" />
      <ellipse cx="69" cy="61" rx="5" ry="3" />
    </g>
  );
}

function Rambut({ siapa }: { siapa: Pembicara }) {
  switch (siapa) {
    case "nadia":
      return (
        <g stroke={N} strokeWidth="3.5" strokeLinejoin="round">
          <path
            d="M20 58 C14 28 34 14 52 15 C72 16 88 30 81 60 L80 86 L70 86 L72 46 C60 40 44 30 32 40 L30 86 L20 86 Z"
            fill="#3B2418"
          />
          <circle cx="74" cy="24" r="6" fill="#2EC4B6" />
        </g>
      );
    case "bima":
      return (
        <path
          d="M24 46 L22 28 L32 32 L34 18 L44 28 L50 14 L56 28 L66 18 L68 32 L78 28 L76 46 C66 36 34 36 24 46 Z"
          fill="#1C1C24"
          stroke={N}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      );
    case "buRatna":
    case "ibu": {
      const w = siapa === "ibu" ? "#E8A33D" : "#6A3FC9";
      return (
        <path
          d="M17 60 C14 28 32 13 50 13 C68 13 86 28 83 60 L86 96 L14 96 Z M30 46 C30 34 40 28 50 28 C60 28 70 34 70 46 L70 74 C64 82 36 82 30 74 Z"
          fill={w}
          fillRule="evenodd"
          stroke={N}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      );
    }
    case "ayah":
      return (
        <g stroke={N} strokeWidth="3.5" strokeLinejoin="round">
          <path
            d="M23 46 C20 24 38 16 52 17 C68 18 80 26 77 46 C70 34 58 31 50 32 C40 31 30 36 23 46 Z"
            fill="#2A2A2A"
          />
          <path
            d="M40 60 Q50 56 60 60 Q56 64 50 62 Q44 64 40 60 Z"
            fill="#2A2A2A"
          />
        </g>
      );
    case "kamu":
      return (
        <path
          d="M21 52 C18 26 38 16 52 17 C68 18 82 28 79 52 C74 38 62 34 54 36 C48 31 34 33 28 42 C25 45 22 48 21 52 Z"
          fill="#2A1E17"
          stroke={N}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      );
    default:
      return null;
  }
}

export function Wajah({
  siapa,
  ekspresi = "biasa",
  className = "",
  bingkai = true,
}: {
  siapa: Pembicara;
  ekspresi?: Ekspresi;
  className?: string;
  bingkai?: boolean;
}) {
  const clipId = useId();
  const [gagalUrl, setGagalUrl] = useState<string | null>(null);
  const t = TOKOH[siapa];
  const gambar = GAMBAR_TOKOH[siapa];
  if (gambar && gagalUrl !== gambar) {
    return (
      <span
        className={`relative inline-block overflow-hidden rounded-full ${bingkai ? "border-[2.5px] border-navy" : ""} ${className}`}
        style={{ backgroundColor: t.warna }}
        aria-hidden
      >
        <img
          src={gambar}
          alt=""
          width={256}
          height={256}
          loading="lazy"
          decoding="async"
          onError={() => setGagalUrl(gambar)}
          className="h-full w-full object-cover object-top"
        />
      </span>
    );
  }
  if (siapa === "narasi")
    return (
      <svg viewBox="0 0 100 100" className={className} aria-hidden>
        <circle
          cx="50"
          cy="50"
          r="46"
          fill="#FFF3C4"
          stroke={N}
          strokeWidth="6"
        />
        <path
          d="M30 34 L50 40 L70 34 L70 68 L50 74 L30 68 Z M50 40 L50 74"
          fill="#fff"
          stroke={N}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
    );
  const berhijab = siapa === "ibu" || siapa === "buRatna";
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <clipPath id={clipId}>
          <circle cx="50" cy="50" r="46" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="46" fill={t.warna} />
      <g clipPath={`url(#${clipId})`}>
        {/* badan & leher */}
        <path
          d="M14 104 C16 84 30 78 50 78 C70 78 84 84 86 104 Z"
          fill={siapa === "ayah" ? "#3D7BE8" : "#FFFFFF"}
          stroke={N}
          strokeWidth="3.5"
        />
        {!berhijab && (
          <rect x="43" y="68" width="14" height="14" fill={KULIT_TUA} />
        )}
        {berhijab && <Rambut siapa={siapa} />}
        <ellipse
          cx="50"
          cy="52"
          rx={berhijab ? 20 : 27}
          ry={berhijab ? 24 : 28}
          fill={KULIT}
          stroke={N}
          strokeWidth="3.5"
        />
        {!berhijab && <Rambut siapa={siapa} />}
        <Alis e={ekspresi} />
        <Mata e={ekspresi} />
        <Pipi e={ekspresi} />
        <Mulut e={ekspresi} />
        {siapa === "buRatna" && (
          <g fill="none" stroke={N} strokeWidth="2.5">
            <circle cx="39" cy="52" r="8" />
            <circle cx="61" cy="52" r="8" />
            <path d="M47 52 L53 52" />
          </g>
        )}
        {ekspresi === "sedih" && (
          <path
            d="M66 58 Q70 66 66 70 Q62 66 66 58 Z"
            fill="#5BC0EB"
            stroke={N}
            strokeWidth="2"
          />
        )}
      </g>
      {bingkai && (
        <circle cx="50" cy="50" r="46" fill="none" stroke={N} strokeWidth="6" />
      )}
    </svg>
  );
}

// Tebak ekspresi dari isi kalimat (untuk panel komik).
export function ekspresiDari(teks: string): Ekspresi {
  const t = teks.toLowerCase();
  if (
    /(maaf|sedih|gagal|nangis|😭|🥲|capek|takut|cemas|bingung harus|belum rezeki|kehilangan|sepi)/.test(
      t,
    )
  )
    return "sedih";
  if (/(\?!|!\?|apa\?!|hah|serius\?|kok bisa|astaga|ya ampun|wah)/.test(t))
    return "kaget";
  if (
    /(selamat|hebat|bangga|yuk|ayo|haha|wkwk|😆|😄|🎉|semangat|bisa!|senang|alhamdulillah|keren)/.test(
      t,
    )
  )
    return "senang";
  if (/(harus|jangan|fokus|serius|target|tolong)/.test(t)) return "serius";
  return "biasa";
}

export function Avatar({
  siapa,
  kecil = false,
  ekspresi,
}: {
  siapa: Pembicara;
  kecil?: boolean;
  ekspresi?: Ekspresi;
}) {
  return (
    <Wajah
      siapa={siapa}
      ekspresi={ekspresi}
      className={`shrink-0 ${kecil ? "size-9" : "size-12"}`}
    />
  );
}
