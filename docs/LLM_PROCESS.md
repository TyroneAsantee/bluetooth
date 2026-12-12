# LLM process log

<!-- Final version: written by Tyrone + Nitin before submission (tools used, who-wrote-what table, 3–5 representative prompts, AI mistakes and how we handled them, work log). -->

## Draft notes (kept by the AI as we go; reread before writing the final version, then delete)

### 2026-12-04 – Project setup and planning (Tyrone + Claude Code, ~2 h)
- **Tool:** Claude Code (desktop app). Context: CLAUDE.md, later SPEC.md + STYLE.md + CONTEXT.md loaded through imports.
- **Tasks given to the AI:**
  - Create the project folder, git repo and public GitHub repo.
  - Read the lab PDF and summarise the requirements; explain what 1 vs 2 points needs.
  - Compare ways to talk to a Polar sensor from Expo (research subagent: ble-plx vs native module vs community wrappers).
  - Write an MVVM architecture in STYLE.md; define success criteria; cut the Linear backlog down to the lab.
- **What it produced:** project scaffold, SPEC/STYLE/CONTEXT docs, a 7-epic backlog draft for Option A (Bluetooth).
- **What we changed or pushed back on:**
  - We found the AI had been working from an **outdated lab PDF** (Lab-B3-Bluetooth). With the new PDF (Lab-B3-Sensors) the submission, the 2-point criteria and the option choice all changed.
  - The AI had first cut tests, LLM_PROCESS.md and REFLECTION.md from Nitin's backlog as "not in the spec"; the new PDF requires them, so they came back.
  - We chose Option B (GPS + map) instead of Bluetooth: everything stays in the Expo SDK, no byte-level Polar decoding, no borrowed hardware.
  - We dropped the local database: the new spec only needs one of graph / database / background, so we kept the live graph.
  - We decided ourselves what AI-role rules go in the docs (only the SPEC.md meta-instructions).
- **Observations:** the AI was useful for reading the spec and laying out options with trade-offs; it could not know the PDF was outdated, so checking the source document ourselves mattered.
- **Linear:** the AI created the new backlog (8 epics, 20 stories, 51 tasks: NIT-789 – NIT-867) and canceled Nitin's 362 placeholder issues (NIT-426 – NIT-787). Archiving wasn't possible through its tools, so we chose Canceled.
- **Architecture check:** we asked whether STYLE.md's folders match the new lab. The AI mapped them to the lab's four layers (networking/device APIs, transformation, state, UI) and found two gaps, which we fixed: the tree now shows the root and docs/ files, and `AngleProcessor` was split into `elevationMath`, `EwmaFilter` and `ComplementaryFilter` (one job per file, so W-02 and W-03 map to separate code for the oral exam).
- **Open:** questions for the teacher in SPEC.md section 5.

### 2026-12-04 – Backlog checked against the lab PDF (Tyrone + Claude Code, ~20 min)
- **Task given to the AI:** compare the Linear backlog with the app requirements in Lab-B3-Sensors.pdf and say what is overcomplicated or understated; then update Linear and SPEC.md.
- **What it found:**
  - STYLE.md is not submitted, but the lab wants the architecture visible in SPEC.md, so it was only documented in a file the graders won't see. Now in SPEC.md section 2 and planned for README.md (NIT-859).
  - The complementary filter's x2 must be the previous filtered angle plus the gyroscope's change (`y(n−1) + ω·Δt`); integrating the gyro on its own would keep its drift. Added to W-03, NIT-829, NIT-830.
  - Missing cases the oral exam asks about: GPS fix lost and location services off (NIT-843), a second measurement / leaving the screen / backgrounding (NIT-835, NIT-836), sensor availability on Home (NIT-834).
  - Sensor details: acceleration including gravity, rad/s → °/s, explicit update interval (NIT-822). Submission details: attach test files (NIT-856), the reflection's set topic (NIT-863).
  - Overcomplicated: two small tasks merged (NIT-838 → NIT-837, NIT-854 → NIT-853); mutation testing kept but limited to one mutation per logic file.
- **What we changed:** we replaced the oral exam map's "Test name" column with "Answer": short answers we can read at the presentation, filled in as we go.
- **Observation:** the lab's suggested CONTEXT.md says "single-file preferred", which contradicts its own 2-point requirement for separated layers; we left it out on purpose.

### 2026-12-04 – US-01.01.T01: Expo app created (Tyrone + Claude Code, ~20 min)
- **Task given to the AI:** create the Expo TypeScript app with pnpm and Expo Router, strict mode, template files removed (NIT-817). Before that: create the STYLE.md folders with .gitkeep so both of us share the structure.
- **What it produced:** Expo SDK 58 app (React Native 0.88, expo-router 58) in the existing repo; minimal `app/_layout.tsx` (a Stack) and `app/index.tsx`; `app.json` named "Arm Elevation Monitor"; strict `tsconfig.json`; Expo entries added to `.gitignore`.
- **Choices made:**
  - The SDK 58 template puts screens in `src/app/`; we kept STYLE.md's root `app/` (Expo Router supports both) and checked it with an iOS bundle export.
  - Dropped template packages we don't use (animations, gestures, web, fonts, icons UI) so every dependency is one we can explain.
  - Planned `.npmrc` with `node-linker=hoisted` was dropped: pnpm 12 ignores it there, and the app bundles fine with pnpm's default layout.
- **Verified:** `pnpm tsc --noEmit` passes, expo-doctor 20/20, `expo export --platform ios` bundles the Home screen.

### 2026-12-04 – US-01.01.T02: placeholder screens (Tyrone + Claude Code, ~10 min)
- **Task given to the AI:** placeholder Home and Measurement screens with navigation between them (NIT-818).
- **What it produced:** `app/_layout.tsx` (Stack with titles "Arm Elevation" and "Measurement"), `app/index.tsx` with a temporary button calling `router.push('/measurement')`, `app/measurement.tsx`.
- **Observation:** with typedRoutes on, the typecheck first failed because the route types are generated by the running dev server; once Metro picked up the new file it passed. A typo in a route name would fail the same way, which is the point.
- **Asked along the way:** "Will we have a global router?" No: Expo Router is file-based; `_layout.tsx` sets how screens are shown, the files decide which exist (useful for oral exam Q22).

### 2026-12-04 – US-01.02.T01: Jest set up (Tyrone + Claude Code, ~15 min)
- **Task given to the AI:** set up jest-expo with one placeholder test (NIT-820). Before that we asked whether tests can run on the phone.
- **What it produced:** jest, jest-expo, @types/jest (versions picked by `expo install`); `"test": "jest"` and the jest-expo preset in package.json; `src/models/__tests__/setup.test.ts`.
- **Problems on the way:**
  - pnpm 12 refused to finish because `@parcel/watcher` (pulled in by Jest) has an install script. Its script only compiles from source as a fallback and the prebuilt Mac binary is installed, so we denied it in `pnpm-workspace.yaml`.
  - TypeScript 6 no longer loads `@types/*` automatically, so `describe`/`it`/`expect` were unknown until `"types": ["jest"]` was added to tsconfig.json.
- **Decision:** tests on the phone are possible (same test files + a ~50-line runner on a dev-only screen) but we skip it: our tests cover pure logic, and the app itself is checked on the iPhone after every task. Revisit only if the teacher says Jest on the Mac doesn't count.

### 2026-12-11 – US-02.01: read accelerometer and gyroscope (Tyrone + Claude Code)
- **Task given to the AI:** the whole story at once: `SensorReading` type, `PhoneSensorSource` service (start, stop, unit conversion, sensor-unavailable error), and a first `useMeasurementViewModel` that shows live values on the measurement screen.
- **What the AI checked first:** instead of trusting its memory, it read the installed expo-sensors source (Swift and Kotlin). Findings that changed the code:
  - Timestamps are seconds since the phone booted, not clock time; converted to wall-clock ms once, so readings can be matched with GPS times later.
  - iOS reports gravity as −1 g face up, Android as +1 g; the service flips iOS so the rest of the code sees one convention.
- **Design choices:** raw accelerometer + gyroscope instead of DeviceMotion (on iOS its gravity is gyroscope-fused, which would leak into algorithm 1); emit on each accelerometer update with the latest gyroscope value; the screen refreshes 5×/s instead of 50×/s; a guard stops a late availability check from starting sensors after the screen closed.
- **Verified:** typecheck, Jest, iOS bundle. Device check pending.

### 2026-12-11 – US-02.02: algorithm 1 (Tyrone + Claude Code)
- **Task given to the AI:** the whole story: component specs, phone setup, `elevationMath`, `EwmaFilter`, unit + mutation tests, and the angle on the measurement screen.
- **Discussion before coding (our input):** we asked whether the phone could just be held in the hand. The AI quoted the lab ("strap their phone … to their arm"), and explained the cost: wrist/elbow error and ~3× more acceleration at the hand in the quick movement. We then questioned its proposal that the top of the phone point toward the hand and chose **toward the shoulder** (no sign flip in the formula). The AI pointed out the same choice fixes a sign in algorithm 2's gyroscope part.
- **What it produced:** `atan2(√(x² + z²), y)` (works for any rotation around the arm), EWMA with first value passing through and α = 0.1 as a named constant, 13 tests, two mutations (both caught, 3 failing tests each).
- **To check ourselves:** the EWMA numbers in `appliesTheEwmaFormula` were worked out by hand (1, then 1.9).

### 2026-12-11 – US-02.03: algorithm 2, complementary filter (Tyrone + Claude Code)
- **Task given to the AI:** the whole story: gyroscope step, ComplementaryFilter, AngleProcessor, tests + mutations, both angles on screen for tuning.
- **Our decision:** setup extended with "screen facing outward" so the gyroscope's rotation axis is fixed (x).
- **What it produced:** Δθ = −ω_x·Δt (sign derived on paper, to be confirmed on the phone), complementary filter with α = 0.02, restart on gaps > 0.5 s, AngleProcessor wiring both algorithms; 31 tests in total, three mutations all caught.
- **AI mistake:** its first "fast movement" test assumed the accelerometer reads 0° during the whole raise; the test failed because the filter (correctly) drifted toward that wrong value. The AI recognised the test was unrealistic and replaced it with ±20° accelerometer jumps around the true angle.
- **Still to do ourselves:** tune α on the phone (30 s still, 1 s quick raise) and record the final value and why.
- **Phone check (2026-12-11):** sign correct (both angles rise together), no drift in 30 s, algorithm 2 faster and calmer in the quick raise and when shaking the arm. α = 0.02 kept; EWMA α = 0.1 kept.

### 2026-12-11 – US-03.01: start from Home (Tyrone + Claude Code)
- **Task given to the AI:** the whole story: `useHomeViewModel` with a sensor availability check, and a real Home screen with the phone setup and a Start measurement button.
- **What it produced:** three states (checking / ready / unavailable); the button is disabled while checking and replaced by an error when a sensor is missing; the setup from SPEC section 2 shown before starting. Styling is temporary until theme.ts (EPIC 06).
- **Oral exam map:** Q5, Q11, Q19 and Q20 filled in.
- **Review fixes:** a double tap on Start could open two measurement screens (two sensor sessions); fixed with `router.navigate` instead of `push`, after checking expo-router's stack router source that navigate reuses the screen already on top. Also: screen-reader labels, darker disabled button, ScrollView for large text. Oral exam Q12 filled in.

### 2026-12-11 – US-03.02: measurement session (Tyrone + Claude Code)
- **Task given to the AI:** the whole story: Measurement type, recording with stop, results summary, background behaviour.
- **Our decision:** option A: going to the background stops the measurement (alternative B, keep recording with a gap, rejected).
- **What it produced:** pure `MeasurementRecorder` (6 tests, mutation caught), ViewModel states starting / recording / stopped / error with `stopMeasurement()`, AppState listener, a recording view (timer, live angles, Stop) and a results view (duration, readings, readings per second, Done). STYLE.md got the new file.
- **AI self-correction:** its first version copied the whole recording 5×/s just to read the start time; it changed this to a local variable before review.
- **Oral exam map:** Q7, Q8, Q10, Q16 filled in.
- **Review fixes:** (1) the 3 s "no data" timer could fire after a stop and turn it into a false sensor error; (2) a stop before any reading would have shown a spinner forever. Fixed: timer returns early once stopped; zero readings → clear error. (3) `AppState` moved from the ViewModel into `src/services/AppBackgroundWatcher.ts` (STYLE.md: device APIs live in services). Oral exam Q14, Q17, Q18 filled in.
- **Found on the phone (by us):** on iOS 26 the translucent header covered the top of the scrolling screens, and after fixing that (`contentInsetAdjustmentBehavior="automatic"`) the Home button fell below the screen edge. Fix: Home's text scrolls, the Start button is pinned to the bottom above the home indicator (safe-area inset). Neither showed up in typecheck, tests or code review; only the device check caught them.

### 2026-12-11 – US-03.03: live graph (Tyrone + Claude Code)
- **Task given to the AI:** the whole story: live graph during recording and the full graph after stop.
- **Our decision:** draw the graph ourselves with react-native-svg (allowed in CONTEXT.md) instead of a chart library (external, not allowed); closes the open question in SPEC section 5.
- **What it produced:** pure `graphGeometry.ts` (10 tests, mutation caught) that maps time and angle to pixels and thins long recordings; `AngleGraph` component with gridlines, axis labels, two coloured lines and a legend; the ViewModel passes a new copy of the points every 200 ms.
- **Oral exam map:** Q9 filled in.

### 2026-12-12 – US-04.01: location permission (Tyrone + Claude Code)
- **Task given to the AI:** the whole story: expo-location, permission states, the Home location card, asking at the first Start.
- **Our decision:** ask at the first Start (not with a separate button); measuring starts whatever the answer.
- **What it produced:** `LocationTracker` (getPermission, requestPermission, openSettings), `AppLifecycleWatcher` (renamed from AppBackgroundWatcher, now also tells when the app comes back), Home location card for not asked / granted / denied, app.json permission text with "Always" and motion keys switched off. The AI regenerated the iOS project and checked Info.plist itself.
- **Oral exam map:** Q15 filled in (permission part).
- **Review fixes:** a ref guard so two taps in one frame can't ask twice; `LocationPermission` moved to `models/types.ts` so the Home screen no longer imports from a service (STYLE.md); Android's "may ask again" after a first denial now counts as not asked.

### 2026-12-12 – US-04.02: record GPS positions (Tyrone + Claude Code)
- **Task given to the AI:** the whole story: LocationPoint, tracking in LocationTracker, positions in the recorder, the five GPS states and the GPS line on screen.
- **What it produced:** pure `gpsStatus.ts` (6 tests, boundary mutation caught), `addLocation` in the recorder (4 tests), `startTracking` / `stopTracking` with a guard against a stop arriving while tracking is still starting, GPS started next to the sensors in the ViewModel, a GPS line with one message per state and a "GPS positions" row in the results.
- **Design choice explained by the AI:** "fix lost" has no event on iOS, so it is the age of the newest position (> 5 s), measured from when it arrived.
- **Oral exam map:** Q15 completed (GPS part), Q24 filled in.
- **Review fixes:** a failed GPS start no longer pretends "location services are off"; it has its own `unavailable` state and test. Not changed, with reasons: services switched off mid-recording can't happen (Settings sends the app to the background, which stops the measurement), and Highest accuracy stays because a 10–30 s measurement doesn't need to save battery.

### 2026-12-12 – US-04.03: route map (Tyrone + Claude Code)
- **Task given to the AI:** the whole story: route on a map after the measurement, designed empty state without positions.
- **What it produced:** pure `routeRegion.ts` (6 tests, margin mutation caught) that computes the map's start region incl. the cos(latitude) correction for longitude; `RouteMap` with the route line, green start / red end markers and a "No route recorded" empty state; the region is computed in the ViewModel (not layout-dependent), so the component only draws.
