# Rig Recall

A local-first, installable guitar rig notebook. No backend, login, API keys, or audio processing. Personal edits stay in the current browser; export a JSON backup to move them to another device. Settings record how to dial in physical gear, not control it.

## Run or deploy

```sh
npm test
python3 -m http.server 8080
```

GitHub Pages: set **Settings → Pages → Deploy from a branch → main → /(root)**. No build command is required. Offline use works after the service worker has cached the first visit (HTTPS or localhost).

## Presets

Includes 16 artist-inspired starting points, not documented original artist rigs. Seven DSL40C presets match the updated printable amp sheet, and eight include an optional, bypassed FX-loop pedal with the exact MXR 10-Band EQ sheet values. Unspecified amp knobs stay blank. The amplifier panel is modeled on the DSL40C (not the DSL40CR), with both channel volumes and reverbs, shared EQ, and Tone Shift. The original [DSL40C handbook](https://s3.amazonaws.com/sonicc/uploads/Marshall-DSL40C-40-Watt-2-channel-1x12-inch-Tube-Combo-Amplifier-handbook.pdf) describes the hardware controls. The internal library is searchable by artist, song, guitar, location, amp, or tags. Pick presets from the native drop-down. Star presets to filter them quickly.

The separate **Slash · Super Badass Distortion (M75)** preset uses the MXR into the DSL40C’s clean input. Knob notes record the clock positions; the 0–10 dials are approximate. Output and amp volume are left unset to match the physical rig. Existing users receive the new preset without replacing their original Slash preset or custom rigs.

Pedals are original stylized illustrations, not product photos; cosmetic revisions may vary. Configure each pedal, leave unknown values blank, drag to reorder or use the arrows. The input and FX loop are separate ordered paths. For alternate or parallel wiring, use notes. Routing is a record of settings, not an electrical diagram.

## Import format

Paste or upload JSON. Imports append copies without overwriting presets. Export a single preset or the complete library, including amp definitions. The easiest starting point is the app’s editable example:

```json
{"artist":"My artist","song":"Song title","ampId":"dsl40c","mode":"Crunch","settings":{"classicGain":5,"treble":6},"chain":[{"model":"ts","stage":"input","settings":{"Drive":1,"Tone":5,"Level":8}}]}
```

Optional strings: `guitar`, `location`, `tags`, `notes`, `source`. Backup format: `{"version":1,"amps":[],"presets":[]}`. To add another amp in the UI, open **Change amp → Add amp model**, name its knobs and modes, then select it on a new preset. This app is unaffiliated with equipment manufacturers. 
