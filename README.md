# 3D Prana Guru

A guided pranayama and yoga nidra app for iOS and Android. Choose your guru (Anadriya, Rishi or Anand), pick a practice, and follow the breath through an animated 3D scene with spoken cues, counting, encouragement and haptic pulses. Everything works offline.

![The three gurus](docs/screenshots/gurus-lineup.png)

| Anadriya, alternate nostril | Rishi | Anand | Guru picker | Practice |
| --- | --- | --- | --- | --- |
| ![Session](docs/screenshots/session.png) | ![Rishi](docs/screenshots/session-rishi.png) | ![Anand](docs/screenshots/session-anand.png) | ![Picker](docs/screenshots/guru-picker.png) | ![Practice](docs/screenshots/exercise.png) |

_Screenshots are from the web preview; the phone app renders the same scene through expo-gl._

## What's in the prototype

- **13 pranayamas**, each with rhythm variants (beginner to advanced), rounds, cautions, benefits, technique and posture: Dirgha, Ujjayi, Sama Vritti (incl. box), Vishama Vritti 4-7-8, Nadi Shodhana, Bhramari, Udgeeth (Om), Kapalabhati, Bhastrika, Sheetali, Sheetkari, Surya Bhedana, Chandra Bhedana.
- **2 yoga nidra sessions** (about 13 and 15 minutes) with the classical stages: settling, sankalpa, rotation of consciousness, breath counting, opposite sensations, visualisation, and return (or drift into sleep).
- **3 gurus as 3D characters** from the Prime Mentor Explains character kit: Anadriya (as the Yogi's student), Rishi the Yogi, and Anand, a new Buddhist monk built in the same soft-sculpt style. Each has their own voice settings, phrasing for every cue and encouragement, and colour theme.
- **The guru in front of the scene**: seated in lotus on a lotus seat, chest and shoulders rising with every breath, eyes closed in practice and smiling at the start and end, mouth moving while they speak, right hand raised to the nose (Vishnu mudra) for nostril practices. Drag to turn them around; tap them for a smile, an aura flare and a word of encouragement.
- **Lotus Sanctum 3D scene**: a breath orb behind the guru that swells and softens with each breath, lotus petals that open and close, starfield and drifting light motes. Fully procedural, no image or model files.
- **Guidance engine**: spoken phase cues, counting aloud, round encouragement, "last round" calls, haptic taps (including each pump of Kapalabhati), pause/resume, auto-pause when the app is backgrounded, screen kept awake.
- **On-device data**: settings, favourites, session journal, totals and day streak in SQLite.
- **Health notice** on first launch and cautions on every practice.

## Tech choices

| Need | Choice | Why |
| --- | --- | --- |
| App framework | [Expo](https://expo.dev) SDK 58 (React Native) + Expo Router | One TypeScript codebase for iOS and Android, cloud builds and store submission with EAS, no Mac required for Android. |
| 3D | three.js via `@react-three/fiber/native` + `expo-gl` | Real WebGL scenes on the phone, the same scene code runs on web for quick previews. |
| Exercise database | Typed data in `src/data/` | Ships inside the app, works offline, version-controlled, validated by `npm run validate-data`. Easy to export to JSON or SQL later. |
| User data | SQLite via `expo-sqlite` | Free and open source, offline, private (nothing leaves the phone), no server to run or pay for. Fits a one-time-purchase app. |
| Voice | `expo-speech` (on-device text to speech) | Offline today. The cue text is centralised in `src/data/gurus.ts`, so it can be swapped for pre-recorded guru voice clips. |
| Haptics | `expo-haptics` | Lets people practise with eyes closed. |

If accounts or cross-device sync are ever wanted, Supabase (open-source Postgres) can sit on top without changing the exercise data.

## Run it

```bash
npm install
npx expo start        # scan the QR code with Expo Go (SDK 58) on your phone
npm run web           # or preview in a browser
```

Checks:

```bash
npm run typecheck
npm test              # breath engine unit tests (Node's built-in runner)
npm run validate-data # exercise database checks
```

## Project layout

```
src/
  app/                 screens (Expo Router)
    index.tsx          home: guru card, stats, practice list
    exercise/[id].tsx  practice details, rhythm and rounds
    session/[id].tsx   the 3D guided session
    gurus.tsx  settings.tsx  history.tsx
  data/                exercise database and guru personas
  engine/              timeline.ts (pure breath engine), useBreathSession.ts (voice, counting, haptics)
  characters/          Prime Mentor character kit (pm-kit.js), guru presets, baked textures
  scenes/              LotusScene.tsx, GuruFigure.tsx (interactive guru), GuruPreview.tsx, native/web canvas
  db/                  SQLite schema, migrations and queries
  state/               app-wide settings, guru and favourites
tests/                 engine tests
scripts/               data validation
```

## Characters

`src/characters/pm-kit.js` is a fork of the Prime Mentor Explains kit (`ep46b-yoga-nidra/render/kit/pm-kit.js`). Characters are built entirely in code. Phones have no HTML canvas, so the kit's painted textures (mouth shapes, irises, tilak) are pre-rendered to PNGs. After changing a character's look, re-bake:

```bash
node scripts/bake/bake-textures.mjs                       # writes assets/textures and src/characters/bakedTextures.ts
node scripts/bake/bake-textures.mjs --preview out.png --query "chars=anadriya,rishi,anand&pose=nadi"
```

Set `CHROME=/path/to/chrome` if Chrome isn't at `/usr/bin/google-chrome` (on a Mac: `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`).

## Adding a practice

Add an entry to `src/data/pranayama.ts` (or `nidra.ts`). A pranayama is a list of variants, and each variant is one breath cycle of phases (`inhale`, `hold`, `exhale`, `holdEmpty`, `rapid`) with seconds, optional nostril, sound and instruction. Run `npm run validate-data`.

## Roadmap

- Record each guru's voice (for example with ElevenLabs) and bundle the clips so the voices are distinct and natural, still offline.
- One scene per guru (Himalayan dawn for Rishi, temple garden for Anand).
- More guru gestures: hands on the belly for Dirgha, fingers to the ears for Bhramari, a visible belly snap for Kapalabhati.
- Ambient soundscapes and a bell or chime between phases.
- More practices: Viloma, Moorcha, Plavini, extended nidra sessions.
- App icon, splash screen, store listing, and EAS builds for a $4.99 paid release on the App Store and Google Play.
