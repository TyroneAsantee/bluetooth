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
