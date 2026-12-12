# STYLE.md: code architecture and conventions

The baseline for all code in this project. If code and this file disagree, fix one of them.

## MVVM in one picture

```
View (screens, components)       what the user sees; no logic
   │ calls
   ▼
ViewModel (one hook per screen)  screen state + actions; no UI
   │ calls
   ▼
Model (models + services)        data, algorithms, sensors, location, files
```

Arrows only point down. A View never imports a service, and a Model never imports React.

## Folder structure

```
./
├── README.md                     # how the code is structured (appendix B)
├── SPEC.md                       # requirements, decisions, oral exam map (appendix C)
├── STYLE.md                      # this file: architecture and conventions
├── CONTEXT.md                    # course constraints
├── CLAUDE.md                     # loads SPEC, STYLE and CONTEXT into every Claude Code session
├── docs/
│   ├── LLM_PROCESS.md            #   AI usage log (appendix D)
│   ├── TEST_REPORT.md            #   tests, results, mutation tests (appendix A)
│   └── REFLECTION.md             #   reflection notes and final text
│
├── app/                          # Views: the screens (Expo Router, one file = one screen)
│   ├── _layout.tsx               #   navigation setup shared by all screens
│   ├── index.tsx                 #   Home: location permission status, start measurement
│   └── measurement.tsx           #   live graph, stop; afterwards: full graph, route map, export
│
└── src/
    ├── theme.ts                  # spacing, colors and text styles used by every screen
    │
    ├── components/               # Views: reusable UI pieces
    │   ├── AngleGraph.tsx        #   line chart of algorithm 1 + 2 over time
    │   ├── RouteMap.tsx          #   map with the recorded route
    │   └── StatusMessage.tsx     #   designed loading / empty / error message
    │
    ├── viewmodels/               # ViewModels: one hook per screen, holds its state and actions
    │   ├── useHomeViewModel.ts
    │   └── useMeasurementViewModel.ts
    │
    ├── models/                   # Model: data types and pure logic (no React, no I/O)
    │   ├── types.ts              #   SensorReading, AnglePoint, LocationPoint, Measurement
    │   ├── elevationMath.ts      #   accelerometer → angle, gyroscope → angle change
    │   ├── EwmaFilter.ts         #   algorithm 1's filter (W-02)
    │   ├── ComplementaryFilter.ts#   algorithm 2's filter (W-03)
    │   ├── AngleProcessor.ts     #   runs each reading through both algorithms → AnglePoint
    │   ├── MeasurementRecorder.ts#   collects AnglePoints between start and stop (W-04, W-05)
    │   ├── graphGeometry.ts      #   AnglePoints → SVG paths and axis ticks for AngleGraph (W-07)
    │   ├── gpsStatus.ts          #   permission / services / position age → GPS state (W-11)
    │   ├── routeRegion.ts        #   positions → where the route map starts (W-09)
    │   ├── csvFormatter.ts       #   turns a Measurement into CSV text
    │   └── __tests__/            #   one test file per file above
    │
    └── services/                 # Model: everything that talks to the device
        ├── PhoneSensorSource.ts  #   accelerometer + gyroscope (expo-sensors)
        ├── LocationTracker.ts    #   permission, position updates, no-fix detection (expo-location)
        ├── AppLifecycleWatcher.ts#   tells when the app goes to the background or comes back (react-native AppState)
        └── CsvExporter.ts        #   writes the CSV file and opens the share sheet
```

## What goes where

| Layer | Allowed | Not allowed |
|---|---|---|
| `app/`, `components/` | JSX, styling from `theme.ts`, calling its ViewModel hook | sensor, location or file code; calculations |
| `viewmodels/` | React state/effects, calling models and services, turning errors into UI states | JSX, styling, navigation |
| `models/` | plain TypeScript types and functions/classes | React, Expo, device APIs |
| `services/` | Expo APIs (sensors, location, files, sharing) | React, UI |

Screens handle navigation; ViewModels only expose state and actions.

## The data flow

```
PhoneSensorSource ─► SensorReading ─► AngleProcessor ─► AnglePoint ─┐
                                                                    ├─► Measurement ─► graph / map / CSV
LocationTracker ──────────────────────────────────► LocationPoint ──┘
```

- Everything in `models/` is pure, so it can be unit-tested without a phone UI.
- `AngleProcessor` only wires the steps together: `elevationMath` → `EwmaFilter` gives algorithm 1; `elevationMath` → `ComplementaryFilter` gives algorithm 2.
- Units in `SensorReading`: timestamp in milliseconds, acceleration in g, angular velocity in degrees/second. `PhoneSensorSource` converts to these before emitting.
- Angles (`AnglePoint`) are in degrees: 0° = arm down, 90° = arm out to the side.
- `LocationPoint`: timestamp in milliseconds, latitude and longitude in degrees.

## UI states

Every screen designs these states instead of leaving defaults:
- Home: permission not asked yet, permission denied, ready to start.
- Measurement: starting, recording, waiting for GPS fix / no fix, stopped (results), export in progress, export failed.
- Use `StatusMessage` for loading, empty and error states, and `theme.ts` for all spacing, colors and text sizes.

## Naming

- Classes, types, components: `PascalCase` (`AngleProcessor`, `SensorReading`, `AngleGraph`).
- Functions, variables, hooks: `camelCase`. Hooks start with `use` (`useHomeViewModel`).
- A file is named after its main export.
- Names say what something does: `startMeasurement()`, not `go()`; `elevationDegrees`, not `val`.
- ViewModels are named after their screen: `measurement` screen → `useMeasurementViewModel`.
- Tests are named after the behaviour they check: `returnsNinetyDegreesWhenArmIsHorizontal`.

## Code rules

- TypeScript strict mode. No `any`.
- All code, comments and documentation in English.
- One responsibility per file. If a file does two jobs, split it (no god classes).
- Every exported class and function gets a short doc comment (`/** ... */`) that says what it does and, where it isn't obvious, why.
- Filter constants (α values) live as named constants in `EwmaFilter.ts` and `ComplementaryFilter.ts`, with a comment on how they were tuned.
- Services throw errors; ViewModels catch them and turn them into UI states; Views only display them.
- Package manager: pnpm.
