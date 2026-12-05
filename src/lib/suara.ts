// Efek suara sintetis (Web Audio), tanpa file audio. Bawaan: mati. Hanya berbunyi setelah interaksi pengguna.
type Jenis =
  "klik" | "sukses" | "gagal" | "sobek" | "koin" | "meriah" | "notif";

let ctx: AudioContext | null = null;
let aktif = false;

export function setSuara(nyala: boolean) {
  aktif = nyala;
}

function audio(): AudioContext | null {
  if (!aktif) return null;
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function nada(
  c: AudioContext,
  frek: number,
  mulai: number,
  durasi: number,
  tipe: OscillatorType = "sine",
  volume = 0.12,
) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = tipe;
  o.frequency.setValueAtTime(frek, c.currentTime + mulai);
  g.gain.setValueAtTime(0, c.currentTime + mulai);
  g.gain.linearRampToValueAtTime(volume, c.currentTime + mulai + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + mulai + durasi);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + mulai);
  o.stop(c.currentTime + mulai + durasi + 0.02);
}

function desis(c: AudioContext, durasi: number, volume = 0.08) {
  const n = Math.floor(c.sampleRate * durasi);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource();
  const g = c.createGain();
  g.gain.value = volume;
  s.buffer = buf;
  s.connect(g).connect(c.destination);
  s.start();
}

export function bunyi(j: Jenis) {
  const c = audio();
  if (!c) return;
  switch (j) {
    case "klik":
      nada(c, 660, 0, 0.06, "triangle", 0.06);
      break;
    case "sukses":
      nada(c, 523, 0, 0.12, "triangle");
      nada(c, 659, 0.1, 0.12, "triangle");
      nada(c, 784, 0.2, 0.22, "triangle");
      break;
    case "gagal":
      nada(c, 330, 0, 0.18, "sawtooth", 0.06);
      nada(c, 247, 0.16, 0.3, "sawtooth", 0.06);
      break;
    case "sobek":
      desis(c, 0.25);
      break;
    case "koin":
      nada(c, 988, 0, 0.08, "square", 0.05);
      nada(c, 1319, 0.07, 0.18, "square", 0.05);
      break;
    case "meriah":
      [523, 659, 784, 1047].forEach((f, i) =>
        nada(c, f, i * 0.09, 0.3, "triangle"),
      );
      break;
    case "notif":
      nada(c, 880, 0, 0.08, "sine", 0.08);
      nada(c, 1175, 0.09, 0.12, "sine", 0.08);
      break;
  }
}

// Getar ringan (haptic) untuk momen penting. Diabaikan bila perangkat tidak mendukung.
let getarAktif = true;
export function setGetar(nyala: boolean) {
  getarAktif = nyala;
}
export function getar(pola: number | number[]) {
  if (!getarAktif) return;
  try {
    navigator.vibrate?.(pola);
  } catch {
    /* tidak didukung */
  }
}
