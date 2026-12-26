# web-audio-gameshow-sfx

[![Test Web Audio Synth](https://github.com/buzzerdeck/web-audio-gameshow-sfx/actions/workflows/validate.yml/badge.svg)](https://github.com/buzzerdeck/web-audio-gameshow-sfx/actions/workflows/validate.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Zero-dependency **Web Audio API** synthesized studio sound effects (`select`, `reveal`, `buzz`, `correct`, `strike`, `lockout`, `tick`) for live browser quiz boards, classroom buzzers, and standalone offline HTML games — extracted and open-sourced under the MIT License from **[BuzzerDeck](https://buzzerdeck.com/online-buzzer)**.

- **Interactive Browser Soundboard (GitHub Pages)**: [https://buzzerdeck.github.io/web-audio-gameshow-sfx/](https://buzzerdeck.github.io/web-audio-gameshow-sfx/)
- **Live Multiplayer Buzzer App Using This Synth**: [https://buzzerdeck.com/online-buzzer](https://buzzerdeck.com/online-buzzer)

---

## Why Synthesized Web Audio Instead of `.mp3` / `.wav` Files?

1. **Zero external media assets & zero network latency**: Works immediately on the first click with no audio file preload or CDN round-trip.
2. **School Wi-Fi & single-file offline HTML safe**: School firewalls frequently block third-party audio CDNs, and standalone offline HTML exports cannot fetch remote `.mp3` files. Pure Web Audio oscillators run identically inside an offline single-file HTML board in airplane mode.
3. **100% clean copyright hygiene**: Every cue is generated mathematically from oscillators and gain envelopes — zero sampled clips or copyrighted TV melodies.
4. **Autoplay-policy & Safari safe**: Lazily constructs `AudioContext` on user interaction, automatically calls `resume()` if suspended, and clamps exponential gain ramps strictly above `0.0001` to avoid Web Audio `RangeError` exceptions.

---

## Included Sound Presets (`SOUND_PRESETS`)

| Kind | Role | Oscillator Recipe | Duration |
| :--- | :--- | :--- | :---: |
| `select` | Tile selection chime | `triangle` `520 -> 680 Hz` | `140 ms` |
| `reveal` | Answer reveal sweep | `triangle` `587.33 -> 880 Hz` | `220 ms` |
| `buzz` | Smartphone buzzer ring | `sine` `540 -> 810 Hz` + harmonic `triangle` `1080 Hz` (`+40 ms`) | `280 ms` |
| `correct` | Positive triad ding | 3-step `triangle` triad (`523.25` -> `659.25` -> `783.99 Hz`) | `420 ms` |
| `strike` | Wrong-answer buzz | `sawtooth` `155 -> 118 Hz` + `square` `112 -> 92 Hz` (`+20 ms`) | `320 ms` |
| `lockout` | Early-buzz lockout alert | `square` `210 -> 150 Hz` | `140 ms` |
| `tick` | Countdown second tick | `sine` `880 -> 660 Hz` | `55 ms` |

---

## Usage

### Singleton Helper (Drop-In)

```js
import { playStudioSound, setStudioMuted, isStudioMuted } from "./src/index.js";

button.addEventListener("click", () => {
  playStudioSound("buzz");
});

setStudioMuted(false);
```

### Isolated Engine Instance (With Volume Control & Mockable Context)

```js
import { createStudioAudio } from "./src/index.js";

const studio = createStudioAudio({ volume: 0.85, muted: false });
studio.play("select");
studio.play("correct");
await studio.close();
```

### Run Unit Tests (Node.js `>= 18`, Zero Dependencies)

```bash
npm test
```

---

## Maintainer & Related Guides

Maintained by **Richard Zhao** at **[BuzzerDeck](https://buzzerdeck.com/)** (`support@buzzerdeck.com`) under the [MIT License](LICENSE).

- **[BuzzerDeck Online Buzzer](https://buzzerdeck.com/online-buzzer)** — Live browser smartphone buzzer with 250ms early-buzz lockout, Screen Wake Lock, and 5 free simultaneous phones.
- **[School Wi-Fi & Chromebook Buzzer Guide](https://buzzerdeck.com/docs/school-wifi-chromebook-buzzer-guide)** — Zero student accounts, single-domain HTTPS, and automatic 3-second WebSocket-to-HTTPS polling fallback.
- **[Offline HTML Trivia Backup Guide](https://buzzerdeck.com/docs/offline-html-trivia-backup-guide)** — Export standalone offline HTML trivia boards with synthesized Web Audio sound effects built in.
