/**
 * Renders the game's music to WAV files for listening outside the game (src/music.ts, `music.render`), and prints
 * each track's levels (peak, loudness, clipped samples) as a mix check.
 *
 *   GAME_URL=http://localhost:4173/ node playtest/music-preview.cjs [--out dir] [--tracks title,forest,...]
 *
 * The boss track is rendered through its three intensities, a third of its length each.
 */
const fs = require("fs");
const path = require("path");
const { launch } = require("./harness.cjs");

const LENGTHS = { title: 60, forest: 80, home: 50, dusk: 60, indoor: 40, night: 70, boss: 72, aftermath: 55 };
const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const outDir = path.resolve(arg("out", path.join(require("os").tmpdir(), "cuu-vuc-music"))); // WAVs stay out of git
const tracks = arg("tracks", Object.keys(LENGTHS).join(",")).split(",");

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const h = await launch();
  await h.page.waitForFunction(() => !!window.__cuuVucMusic, null, { timeout: 20000 });
  for (const track of tracks) {
    const sec = LENGTHS[track];
    const res = await h.page.evaluate(async ({ track, sec }) => {
      const buf = await window.__cuuVucMusic.render(track, sec, track === "boss" ? [1, 2, 3] : [1]);
      const n = buf.length, chs = [buf.getChannelData(0), buf.getChannelData(1)];
      let peak = 0, sum = 0, clipped = 0;
      const pcm = new Int16Array(n * 2);
      for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) {
        const v = chs[c][i], a = Math.abs(v);
        if (a > peak) peak = a; if (a >= 1) clipped++; sum += v * v;
        pcm[i * 2 + c] = Math.max(-32768, Math.min(32767, Math.round(v * 32767)));
      }
      // WAV: 16-bit stereo PCM
      const head = new DataView(new ArrayBuffer(44)), sr = buf.sampleRate, bytes = pcm.length * 2;
      const str = (o, s) => [...s].forEach((ch, i) => head.setUint8(o + i, ch.charCodeAt(0)));
      str(0, "RIFF"); head.setUint32(4, 36 + bytes, true); str(8, "WAVE"); str(12, "fmt "); head.setUint32(16, 16, true);
      head.setUint16(20, 1, true); head.setUint16(22, 2, true); head.setUint32(24, sr, true); head.setUint32(28, sr * 4, true);
      head.setUint16(32, 4, true); head.setUint16(34, 16, true); str(36, "data"); head.setUint32(40, bytes, true);
      const all = new Uint8Array(44 + bytes); all.set(new Uint8Array(head.buffer), 0); all.set(new Uint8Array(pcm.buffer), 44);
      let bin = ""; for (let i = 0; i < all.length; i += 0x8000) bin += String.fromCharCode.apply(null, all.subarray(i, i + 0x8000));
      return { b64: btoa(bin), peak, rmsDb: 10 * Math.log10(sum / (n * 2)), clipped };
    }, { track, sec });
    const file = path.join(outDir, `${track}.wav`);
    fs.writeFileSync(file, Buffer.from(res.b64, "base64"));
    console.log(`${track.padEnd(10)} ${String(sec).padStart(3)} s  peak ${res.peak.toFixed(2)}  rms ${res.rmsDb.toFixed(1)} dBFS  clipped ${res.clipped}  → ${file}`);
  }
  if (h.log.errors.length) console.log("page errors:", h.log.errors);
  await h.browser.close();
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
