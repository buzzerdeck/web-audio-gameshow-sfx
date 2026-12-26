import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SOUND_KINDS,
  SOUND_PRESETS,
  createStudioAudio,
  isStudioMuted,
  setStudioMuted,
} from "../src/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function createMockAudioContext(initialState = "running") {
  const oscillators = [];
  const gains = [];
  let resumeCount = 0;
  let closeCount = 0;

  const ctx = {
    currentTime: 10.0,
    state: initialState,
    destination: { kind: "destination" },
    resume() {
      resumeCount += 1;
      ctx.state = "running";
      return Promise.resolve();
    },
    close() {
      closeCount += 1;
      ctx.state = "closed";
      return Promise.resolve();
    },
    createOscillator() {
      const osc = {
        type: "sine",
        freqCalls: [],
        connectedTo: null,
        startedAt: null,
        stoppedAt: null,
        frequency: {
          setValueAtTime(v, t) {
            osc.freqCalls.push({ fn: "set", v, t });
          },
          exponentialRampToValueAtTime(v, t) {
            assert.ok(v > 0, "exponentialRampToValueAtTime target must be > 0");
            osc.freqCalls.push({ fn: "expRamp", v, t });
          },
        },
        connect(node) {
          osc.connectedTo = node;
        },
        start(t) {
          osc.startedAt = t;
        },
        stop(t) {
          osc.stoppedAt = t;
        },
      };
      oscillators.push(osc);
      return osc;
    },
    createGain() {
      const g = {
        gainCalls: [],
        connectedTo: null,
        gain: {
          setValueAtTime(v, t) {
            g.gainCalls.push({ fn: "set", v, t });
          },
          linearRampToValueAtTime(v, t) {
            g.gainCalls.push({ fn: "linRamp", v, t });
          },
          exponentialRampToValueAtTime(v, t) {
            assert.ok(v > 0, "gain exponentialRamp target must be strictly > 0");
            g.gainCalls.push({ fn: "expRamp", v, t });
          },
        },
        connect(node) {
          g.connectedTo = node;
        },
      };
      gains.push(g);
      return g;
    },
  };

  return {
    ctx,
    oscillators,
    gains,
    getResumeCount: () => resumeCount,
    getCloseCount: () => closeCount,
  };
}

// 1. Validate every preset schedules oscillators safely and starts/stops cleanly
assert.deepEqual(SOUND_KINDS, ["select", "reveal", "buzz", "correct", "strike", "lockout", "tick"]);

const mock = createMockAudioContext("suspended");
const studio = createStudioAudio({ createContext: () => mock.ctx });

let expectedOscCount = 0;
for (const kind of SOUND_KINDS) {
  const played = studio.play(kind);
  assert.equal(played, true, `Expected play("${kind}") to return true`);
  expectedOscCount += SOUND_PRESETS[kind].length;
}
assert.equal(mock.getResumeCount(), 1, "Suspended AudioContext must auto-resume on first play");
assert.equal(mock.oscillators.length, expectedOscCount);
assert.equal(mock.gains.length, expectedOscCount);

for (let i = 0; i < mock.oscillators.length; i += 1) {
  const osc = mock.oscillators[i];
  const g = mock.gains[i];
  assert.equal(osc.connectedTo, g);
  assert.equal(g.connectedTo, mock.ctx.destination);
  assert.ok(osc.startedAt >= 10.0);
  assert.ok(osc.stoppedAt > osc.startedAt);
}

// 2. Unknown sound returns false and creates zero oscillators
assert.equal(studio.play("nonexistent"), false);
assert.equal(mock.oscillators.length, expectedOscCount);

// 3. Mute & volume controls suppress output
studio.setMuted(true);
assert.equal(studio.isMuted(), true);
assert.equal(studio.play("buzz"), false);
assert.equal(mock.oscillators.length, expectedOscCount);

studio.setMuted(false);
studio.setVolume(0);
assert.equal(studio.play("buzz"), false);
studio.setVolume(0.5);
assert.equal(studio.getVolume(), 0.5);
assert.equal(studio.play("select"), true);
assert.equal(mock.oscillators.length, expectedOscCount + 1);

await studio.close();
assert.equal(mock.getCloseCount(), 1);

// 4. Singleton mute helper smoke check
setStudioMuted(true);
assert.equal(isStudioMuted(), true);
setStudioMuted(false);
assert.equal(isStudioMuted(), false);

// 5. TypeScript declaration parity & docs/index.html verification
const dts = fs.readFileSync(path.join(rootDir, "src", "index.d.ts"), "utf8");
for (const kind of SOUND_KINDS) {
  assert.ok(dts.includes(`"${kind}"`), `src/index.d.ts missing SoundKind "${kind}"`);
}
const demoHtml = fs.readFileSync(path.join(rootDir, "docs", "index.html"), "utf8");
assert.ok(demoHtml.includes("https://buzzerdeck.com/online-buzzer"), "docs/index.html missing online-buzzer link");
assert.ok(demoHtml.includes("AudioContext"), "docs/index.html missing Web Audio demo");

// 6. Hygiene scan (0 banned TV trademarks, 0 personal emails)
const BANNED = [
  /\bjeopardy\b/i,
  /\bfamily\s+feud\b/i,
  /\bdaily\s+double\b/i,
  /\bfast\s+money\b/i,
  /\bsurvey\s+says\b/i,
  /\bfremantle\b/i,
  /\bsony\s+pictures\b/i,
  /forestelf4@gmail\.com/i,
  /happyrichzhao@gmail\.com/i,
];

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const files = walk(rootDir);
for (const file of files) {
  if (path.basename(file) === "test-synth.mjs") continue;
  const text = fs.readFileSync(file, "utf8");
  for (const rx of BANNED) {
    assert.ok(!rx.test(text), `Banned pattern ${rx} found in ${path.relative(rootDir, file)}`);
  }
}

console.log(`PASS: Verified all ${SOUND_KINDS.length} Web Audio presets (${expectedOscCount} oscillator steps), mute/volume guards, TS declarations, soundboard demo, and hygiene gates across ${files.length} files.`);
