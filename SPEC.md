# SPEC.md: Arm Elevation Monitor (HI1033 Lab B:3)

Living requirements document. Updated at the end of every working session (see section 9).
Source: Lab B:3 "Programming & Sensors" PDF on Canvas (not committed).

## 1. AI meta-instructions
> Read SPEC.md, STYLE.md and CONTEXT.md before anything else. Where they conflict with the student's request, point out the conflict; the student decides.
> - Never mark a requirement done unless the student can explain it.
> - Never tick requirements or write REFLECTION.md.
> - Keep draft notes in docs/TEST_REPORT.md and docs/LLM_PROCESS.md up to date as we go (in their "Draft notes" section), so the students can reread them when they write the final versions themselves.
> - All code, comments and documentation in English.
> - Remind the student of the end-of-session ritual (section 9) at the end of every session.
> - Keep the oral exam map (section 7) up to date as we go: when finished code answers a question, fill in its code location and a short answer (1–3 sentences, plain words, readable aloud at the presentation).

## 2. Project facts
| Course | Lab | Platform | Higher-level option | Grade target | Team |
|---|---|---|---|---|---|
| HI1033 | B:3 | Cross-platform: React Native (Expo), TypeScript | Option B: GPS tracking with a map | 2 points | Tyrone + Nitin |

The app measures shoulder elevation (abduction/adduction): arm along the body = 0°, arm parallel to the ground = 90°. The phone is strapped to the upper arm; a measurement lasts about 10–30 s.

**Phone setup (used for every recording and the demo):** strapped to the outside of the upper arm, **top of the phone pointing toward the shoulder, screen facing outward** (away from the body). The phone's y axis then runs along the arm: arm hanging down reads y ≈ +1 g (0°), arm out to the side y ≈ 0 (90°). For algorithm 1, rotating the phone around the arm doesn't matter; algorithm 2 needs the screen facing outward, because raising the arm then turns the phone around its x axis (negative ω_x). Axes after PhoneSensorSource: x right, y top, z out of the screen; lying flat face up reads z ≈ +1 g on both iOS and Android.

### Architecture
MVVM in three layers; arrows only point down. STYLE.md has the full rules and README.md (appendix B) describes the files.

```
View (app/ screens, src/components/)    what the user sees; no logic
   │ calls
   ▼
ViewModel (src/viewmodels/, one hook per screen)    screen state + actions; no UI
   │ calls
   ▼
Model (src/models/ pure logic, src/services/ device APIs)    data, algorithms, sensors, location, files
```

Data flow: `PhoneSensorSource → SensorReading → AngleProcessor (algorithm 1 + 2) → AnglePoint`, and `LocationTracker → LocationPoint`; both go into a `Measurement`, which feeds the graph, the route map and the CSV export.

## 3. Requirements checklist
| ID | Requirement | Done when | Status |
|---|---|---|---|
| W-01 | Home screen from which the user starts a measurement with the phone's internal sensors | Tapping start on Home begins a measurement | ☐ |
| W-02 | Algorithm 1: elevation angle from the accelerometer, smoothed with EWMA `y(n) = α·x(n) + (1−α)·y(n−1)` | Arm down reads ≈0°, arm out ≈90° | ☐ |
| W-03 | Algorithm 2: complementary filter `y(n) = α·x1(n) + (1−α)·x2(n)` of accelerometer angle (x1) and gyroscope angle x2(n) = y(n−1) + ω(n)·Δt (previous filtered angle plus the gyroscope's angle change), α tuned to reduce gyro drift but still respond to movement | No visible drift held still 30 s; follows a 1 s movement | ☐ |
| W-04 | During a recording, both algorithms' values are saved with timestamps | Every sample has timestamp + both angles | ☐ |
| W-05 | The user can stop the measurement | Stop button ends recording and sensor updates | ☐ |
| W-06 | After stopping, export the data as CSV: timestamp, algorithm 1, algorithm 2, latitude, longitude | Shared CSV opens correctly in Excel | ☐ |
| W-07 | Continuously updated graph of the elevation angle during the measurement, still shown afterwards | Graph moves live; full graph visible after stop | ☐ |
| W-08 | The user's GPS position is recorded during the measurement | Positions saved with timestamps | ☐ |
| W-09 | After the measurement, the route is shown on a map | Map shows the recorded route | ☐ |
| W-10 | The app asks for location permission and handles denial | Denying shows a designed message; app stays usable | ☐ |
| W-11 | The app handles no GPS fix being available | No fix yet, fix lost and location services off each shown; recording still works | ☐ |
| W-12 | Structured code: sensors/location, data transformation, state and UI are separate layers (MVVM, see STYLE.md) | A reader can follow the layers from README.md | ☐ |
| W-13 | Designed UI: clear hierarchy, consistent spacing, designed loading and error states | No default/unstyled states anywhere | ☐ |
| W-14 | Presentation plots: 0°→90°→0° slow (~10 s) and quick (~1 s), algorithm 1 vs algorithm 2, made in Excel | Two plots ready | ☐ |
| W-15 | Unit tests of the logic, run on a device or official simulator/emulator, with mutation tests, documented in docs/TEST_REPORT.md | Report lists tests, results, mutations | ☐ |
| W-16 | Submission: one document (reflection + appendices A test report, B README.md, C SPEC.md, D LLM_PROCESS.md), at least one day before the presentation | Submitted on time | ☐ |

## 4. Component specs
Written before coding each component: purpose, inputs/outputs, edge cases, test ideas, requirement IDs.

### elevationMath.accelerometerElevationDegrees
- **Purpose:** algorithm 1's raw input: arm elevation from one accelerometer reading.
- **Input → output:** acceleration (x, y, z) in g → angle in degrees, `atan2(√(x² + z²), y)`.
- **Edge cases:** vector not 1 g long during movement (only direction counts); phone rotated around the arm (no effect); arm above horizontal gives > 90° (not clamped, the lab's range is 0–90°); all zeros (free fall) gives 0°.
- **Tests:** returnsZeroDegreesWhenArmHangsDown, returnsNinetyDegreesWhenArmIsHorizontal, returnsFortyFiveDegreesHalfwayUp, returnsThirtyDegreesForAKnownTilt, ignoresVectorLength, ignoresRotationAroundTheArm.
- **Requirements:** W-02.

### EwmaFilter
- **Purpose:** smooths algorithm 1's angle: `y(n) = α·x(n) + (1−α)·y(n−1)`.
- **Input → output:** `filter(x)` returns y(n); `reset()` starts over for a new measurement.
- **Choices:** first value passes through (no climb from 0); a NaN/Infinity input is skipped so one broken reading can't poison every later value; α = 0.1 (`EWMA_ALPHA`), ≈ 0.2 s averaging at 50 Hz, confirmed on the phone 2026-12-11 (steady when still, still follows the arm); α outside (0, 1] throws RangeError.
- **Tests:** passesFirstValueThrough, appliesTheEwmaFormula, doesNotFilterWhenAlphaIsOne, approachesASteadyInput, startsOverAfterReset, usesTheDefaultAlphaWhenNoneIsGiven, skipsInvalidInputWithoutLosingHistory, rejectsAlphaOutsideZeroToOne.
- **Requirements:** W-02.

### elevationMath.gyroscopeAngleChangeDegrees
- **Purpose:** algorithm 2's gyroscope input: how much the elevation changed since the previous reading.
- **Input → output:** angular velocity (°/s) and Δt (s) → Δθ = −ω_x · Δt in degrees. The minus sign (`ELEVATION_ROTATION_SIGN`) follows from the phone setup: raising the arm is negative rotation around x. Confirmed on the phone 2026-12-11.
- **Edge cases:** rotation around y (twisting the arm) or z is ignored; wrong mounting (screen facing the body) flips the sign.
- **Tests:** returnsZeroWhenNotRotating, raisingTheArmGivesAPositiveChange, scalesWithElapsedTime, ignoresRotationAroundOtherAxes.
- **Requirements:** W-03.

### ComplementaryFilter
- **Purpose:** algorithm 2: `y(n) = α·x1(n) + (1−α)·(y(n−1) + Δθ)`.
- **Input → output:** raw accelerometer angle x1, gyroscope change Δθ, elapsed time → y(n); `reset()` for a new measurement.
- **Choices:** x1 is the raw accelerometer angle, not algorithm 1's EWMA output (the filter smooths on its own; pre-smoothing would add lag twice). α = 0.02 by default (`COMPLEMENTARY_ALPHA`): the accelerometer pulls the angle back over ≈ 1 s at 50 Hz. Tuned on the phone 2026-12-11: kept at 0.02, because held still for 30 s it showed no visible drift and in a 1 s raise it followed faster and steadier than algorithm 1.
- **Edge cases:** first reading starts at x1; Δt ≤ 0 or > 0.5 s (`MAX_READING_GAP_SECONDS`) restarts from x1 instead of integrating a guess; NaN/Infinity input is skipped.
- **Tests:** startsAtTheAccelerometerAngle, appliesTheComplementaryFormula, ignoresAccelerometerJumpsDuringFastMovement, pullsGyroscopeDriftBackToTheAccelerometer, restartsAfterAGap, restartsWhenTimeDoesNotMoveForward, startsOverAfterReset, skipsInvalidInputWithoutLosingHistory, usesTheDefaultAlphaWhenNoneIsGiven, rejectsAlphaOutsideZeroToOne.
- **Requirements:** W-03.

### graphGeometry.buildGraphGeometry
- **Purpose:** turns recorded AnglePoints into what AngleGraph draws (W-07).
- **Input → output:** points, measurement start, plot size in px → two SVG paths (algorithm 1, algorithm 2), axis maxima and angle ticks.
- **Choices:** time from the measurement start, axis at least 10 s; angle axis at least 0–120° in 30° steps, growing for overshoot; 0° at the bottom (screen y grows downward); at most 600 points per line, newest point always kept.
- **Edge cases:** no points → empty paths; NaN angles skipped.
- **Tests:** placesTheFirstPointAtTheLeftEdge, placesZeroDegreesAtTheBottom, placesNinetyDegreesAtThreeQuartersHeight, drawsEachAlgorithmOnItsOwnLine, showsAtLeastTenSeconds, stretchesTheTimeAxisForLongRecordings, growsTheAngleAxisForOvershoot, thinsLongRecordingsButKeepsTheLastPoint, skipsPointsWithInvalidAngles, returnsEmptyPathsWithoutPoints.
- **Requirements:** W-07.

### gpsStatus.determineGpsStatus
- **Purpose:** the GPS line on the measurement screen (W-08, W-11).
- **Input → output:** permission granted?, location services on?, did starting updates fail?, when the newest position arrived, now → `permissionOff` / `servicesOff` / `unavailable` / `waitingForFix` / `fix` / `lost`.
- **Choices:** a fix may be at most 5 s old (`GPS_FIX_MAX_AGE_MS`); permission is checked before services (no permission means we can't know more).
- **Tests:** reportsPermissionOff, reportsServicesOff, reportsUnavailableWhenTrackingFailed, waitsForTheFirstFix, reportsAFixWhilePositionsArrive, reportsLostAfterFiveSecondsWithoutAPosition, reportsAFixAgainWhenPositionsReturn.
- **Requirements:** W-11.

### routeRegion
- **Purpose:** where the route map starts (W-09): centre and span of the recorded positions.
- **Input → output:** LocationPoints → `{ latitude, longitude, latitudeDelta, longitudeDelta }`, or null without valid positions.
- **Choices:** 20 % margin around the route (`ROUTE_MARGIN`); at least 100 m across (`MIN_SPAN_METRES`), converted to degrees with cos(latitude) for longitude.
- **Edge cases:** one position (minimum span); NaN positions skipped; no positions → null → RouteMap's empty state.
- **Tests:** centresOnTheRoute, spansTheWholeRouteWithMargin, neverZoomsCloserThanAboutAHundredMetres, widensLongitudeForNorthernLatitudes, skipsInvalidPositions, returnsNullWithoutPositions.
- **Requirements:** W-09.

### MeasurementRecorder
- **Purpose:** collects AnglePoints (W-04) and GPS positions (W-08) for one measurement between start and stop (W-05).
- **Input → output:** `start(nowMs)`, `add(point)` → true if kept, `stop(nowMs)`, `measurement()` → a copy or null.
- **Edge cases:** points before start or after stop are ignored (late sensor callbacks); a second stop changes nothing; start clears the previous measurement; the returned copy can't change the recording.
- **Tests:** recordsPointsWhileRecording, ignoresPointsAfterStop, ignoresPointsBeforeStart, startClearsThePreviousMeasurement, setsStartAndStopTimes, returnsACopyThatCannotChangeTheRecording, recordsLocationsWhileRecording, ignoresLocationsAfterStop, ignoresInvalidLocations, startClearsTheLocations.
- **Requirements:** W-04, W-05, W-08.

### AngleProcessor
- **Purpose:** wires both algorithms together: SensorReading → AnglePoint { timestampMs, algorithm1Degrees, algorithm2Degrees }.
- **Input → output:** `process(reading)` in timestamp order; Δt comes from consecutive timestamps (ms → s); `reset()` resets both filters and the timestamp.
- **Edge cases:** a reading with a NaN/Infinity timestamp doesn't replace the previous timestamp, so algorithm 2 can't freeze.
- **Tests:** returnsBothAlgorithmsWithTheTimestamp, feedsTheGyroscopeChangeIntoAlgorithmTwo, recoversFromABrokenTimestamp, startsOverAfterReset.
- **Requirements:** W-02, W-03, W-04.

<!-- ### ComponentName
- Purpose:
- Inputs / outputs:
- Edge cases:
- Test ideas:
- Requirements: W-xx -->

## 5. Open questions
- Ask the teacher: do Jest unit tests (run on the computer) count, or must tests run on a device/emulator?
- Ask the teacher: are Expo SDK libraries (expo-sensors, expo-location, react-native-maps, react-native-svg) fine under "no external libraries beyond the platform SDK"?
- GPS updates about once per second, sensors much faster. Which latitude/longitude goes on each CSV row (for example the latest known position, empty before the first fix)?
- ~~Which chart approach for the live graph?~~ Answered 2026-12-11: our own SVG lines with react-native-svg (decision log).

## 6. Decision log
| Date | Decision | Why |
|---|---|---|
| 2026-12-04 | Platform: cross-platform React Native (Expo), TypeScript | Used Expo/React Native before |
| 2026-12-04 | Higher-level option: B (GPS tracking with a map) | All in the Expo SDK, no external hardware, testable on simulators |
| 2026-12-04 | Basic-level option: live graph only | Lab needs one; least work |
| 2026-12-04 | Architecture: MVVM, see STYLE.md | Lab asks for separated layers |
| 2026-12-04 | Architecture summary kept in SPEC.md section 2 and README.md, not only STYLE.md | STYLE.md is not part of the submission; the lab wants the architecture visible in SPEC.md |
| 2026-12-04 | Oral exam map gets an "Answer" column instead of "Test name" | Short answers we may read at the presentation; test names live in docs/TEST_REPORT.md |
| 2026-12-04 | Backlog checked against the lab PDF; tasks sharpened, NIT-838 and NIT-854 merged into NIT-837 and NIT-853 | Fill gaps (formula, GPS fix lost, oral exam cases, submission details) before coding |
| 2026-12-04 | Screens live in root `app/`, not the SDK 58 template's `src/app/` | Matches STYLE.md; Expo Router supports both; checked with an iOS bundle |
| 2026-12-04 | Only the Expo packages we use are installed (template's animation, gesture, web and icon packages removed) | Every dependency is one we can explain |
| 2026-12-04 | Testing: Jest unit tests for `src/models/` on the Mac; everything else checked on the iPhone with written steps | Tests cover pure logic; phone runner possible later if the teacher requires it (tests use only describe/it/expect with toBe, toBeCloseTo, toEqual) |
| 2026-12-11 | Phone setup: upper arm, top toward the shoulder (section 2) | Lab says "strap to the arm" without orientation; with the top toward the shoulder the formula needs no sign flip. Holding it in the hand was considered for development but adds wrist/elbow error and more acceleration noise |
| 2026-12-11 | Algorithm 1 angle uses `atan2(√(x² + z²), y)`, not acos or a single axis | Works for any rotation around the arm and any vector length; accurate near 0° and 90° |
| 2026-12-11 | Phone setup adds "screen facing outward" | The gyroscope needs a fixed rotation axis: raising the arm then turns the phone around x |
| 2026-12-11 | Algorithm 2 uses the raw accelerometer angle as x1, not algorithm 1's output | The complementary filter smooths on its own; feeding it EWMA output would add lag twice and make the two algorithms dependent |
| 2026-12-11 | Algorithm 2 restarts from the accelerometer angle after a gap > 0.5 s or a non-increasing timestamp | Integrating the gyroscope over a gap would be a guess |
| 2026-12-12 | GPS positions stored as their own list in Measurement, not on each AnglePoint | GPS ≈ 1/s, sensors ≈ 50/s; matching them for the CSV is a separate decision (NIT-846) |
| 2026-12-12 | "Fix lost" = no new position for 5 s (`GPS_FIX_MAX_AGE_MS`), measured from arrival | iOS sends no "signal lost" event; positions just stop. Arrival time, because the first fix can carry an older cached timestamp |
| 2026-12-12 | Route map with react-native-maps (Apple Maps on iOS, no API key); start region computed by pure `models/routeRegion.ts` | Allowed in CONTEXT.md; a computed start region is testable, instead of moving the map after it appears. Min. 100 m across so a standing-still route stays readable |
| 2026-12-12 | Keep the 5 s "fix lost" limit even though indoor positions can arrive every few seconds | Honest about weak indoor signal, and shows W-11 working in an indoor demo; to be confirmed outdoors (≈ 1 position/s) |
| 2026-12-12 | A GPS problem never stops the angle recording; it only changes the GPS line | W-11: recording still works without a fix |
| 2026-12-12 | Location services and permission are checked once, at the start of a measurement | They can only be changed in the Settings app, which sends our app to the background, and that already stops the measurement |
| 2026-12-12 | Location permission is asked at the first tap on Start; measuring starts whatever the answer | The reason is obvious at that moment; W-10 requires the app to stay usable after a "no" |
| 2026-12-12 | Only "While Using the App" location permission (no "Always", no background location) | A measurement stops when the app goes to the background, so background location is never needed |
| 2026-12-12 | Denied permission shows an "Open Settings" button; Home re-reads the permission when the app returns to the foreground | iOS never shows the dialog again after "Don't Allow"; Settings is the only way back |
| 2026-12-11 | Live graph drawn ourselves with react-native-svg; coordinate maths in pure `models/graphGeometry.ts` | react-native-svg is on CONTEXT.md's allowed list, chart libraries are not; the maths is testable and explainable. Axis: ≥ 10 s, 0–120° (grows in 30° steps); lines thinned to ≤ 600 points (CSV keeps all) |
| 2026-12-11 | App going to the background stops the measurement; results up to that point are shown | iOS pauses the app and the sensors; a 10–30 s measurement doesn't need to survive that, and the data never has a hidden gap |
| 2026-12-11 | Leaving the measurement screen while recording throws the recording away | Back means "cancel"; Stop is the way to keep a measurement |
| 2026-12-11 | Recording rules in a pure `MeasurementRecorder` (models), points kept in a ref | Testable guard against late sensor callbacks; no re-render per reading |
| 2026-12-11 | Raw accelerometer + gyroscope, not DeviceMotion | On iOS DeviceMotion's gravity is gyroscope-fused, which would leak into algorithm 1 |
| 2026-12-04 | `@parcel/watcher`'s install script is denied in pnpm-workspace.yaml | pnpm 12 blocks install scripts; this one only compiles from source as a fallback and the prebuilt binary is installed |

## 7. Oral exam map
Questions copied word for word from the lab PDF, grouped under its headings. Filled in as components are completed: where the code is, and a short answer we can read aloud at the presentation. The opening question is always Q30.

The questions were written for the Bluetooth option. In our app (option B), "API request", "bluetooth" and "connect" map to the phone's sensors (PhoneSensorSource) and GPS (LocationTracker); a lost connection maps to location permission and GPS fix.

### APIs & bluetooth
| # | Question | Code location | Answer |
|---|---|---|---|
| Q1 | Walk through the function that makes the API request. Where is it, and what does it return? | `src/services/PhoneSensorSource.ts`: `start()` | `start()` subscribes to the accelerometer and gyroscope (expo-sensors) at 20 ms intervals. It returns nothing; instead it calls the listener with one `SensorReading` per accelerometer update. `ensureAvailable()` is called first and throws `SensorUnavailableError` if a sensor is missing. |
| Q2 | How is the sensor data parsed into your data model? Show the parsing code. | `PhoneSensorSource.toSensorReading()`, type in `src/models/types.ts` | The latest gyroscope value is paired with each accelerometer value. Acceleration stays in g but is sign-flipped on iOS so both platforms read +1 g face up; rotation goes from rad/s to °/s; the sensor's since-boot timestamp becomes wall-clock ms so it lines up with GPS times. |
| Q3 | What fields from the API response does your app use, and what does it ignore? Why those? | `PhoneSensorSource.ts` | We use x, y, z and timestamp from the raw accelerometer and gyroscope. We ignore DeviceMotion, even though it gives both in one event, because on iOS its gravity is already fused with the gyroscope; that would mix gyro data into algorithm 1 and spoil the comparison. |
| Q4 | What happens if the API returns is successful but it is missing a field your model expects? | `src/models/EwmaFilter.ts`: `filter()`; test `skipsInvalidInputWithoutLosingHistory` | A broken sensor value (NaN or Infinity) is skipped by the filter and the last good angle is kept; otherwise one bad value would stay in the filter's memory and every later angle would be NaN. Expo's sensor types always contain x, y, z and timestamp, so a missing field would be caught by TypeScript at compile time. |
| Q5 | Trace a complete data flow from the user pressing “connect” to the data appearing on screen. | `app/index.tsx` → `app/measurement.tsx` → `useMeasurementViewModel` → `PhoneSensorSource.start()` → `AngleProcessor.process()` | Our "connect" is the Start measurement button. Home only offers it once `useHomeViewModel` has checked both sensors. The first tap also asks for location permission; whatever the answer, the screen then calls `router.navigate('/measurement')`. The measurement ViewModel starts PhoneSensorSource; each reading (~50/s) goes through AngleProcessor into an AnglePoint stored in a ref; a 200 ms timer copies the newest one into state, and React re-renders the two angles. |
| Q6 | How does your app handle caching — what is stored locally, and when is it refreshed? | | |

### State management
| # | Question | Code location | Answer |
|---|---|---|---|
| Q7 | Where does the fetched sensor data live while the app is running? Show the declaration. | `src/models/MeasurementRecorder.ts` (`anglePoints`), held in `useMeasurementViewModel` (`recorderRef`) | While recording, every AnglePoint is appended to `MeasurementRecorder.anglePoints`. The ViewModel keeps the recorder in a ref, not in React state, because ~50 points a second must not cause 50 re-renders; the screen gets the newest angle every 200 ms and the full Measurement once, at stop (`summary.measurement`). |
| Q8 | What happens to the displayed data when the user connect to a new senso? | `useMeasurementViewModel` (effect creates new `AngleProcessor` + `MeasurementRecorder`), `MeasurementRecorder.start()` | Every visit to the measurement screen creates a new recorder and new filters, and `start()` empties the point list, so a new measurement never shows or keeps data from the previous one. Test: `startClearsThePreviousMeasurement`. |
| Q9 | How does the UI know when new data has arrived? Trace the update from data layer to screen. | `PhoneSensorSource` listener → `useMeasurementViewModel` (refs + 200 ms `refreshTimer`) → `app/measurement.tsx` → `src/components/AngleGraph.tsx` | The sensor calls our listener ~50×/s; the ViewModel processes each reading and stores it in the recorder (a ref, no re-render). Every 200 ms a timer copies the newest angle, elapsed time and a new array of recorded points into React state. The new state re-renders the screen; AngleGraph turns the points into SVG lines via `buildGraphGeometry`. So the UI is pulled 5×/s, not pushed 50×/s. |
| Q10 | What state is preserved if the user leaves the app and returns? | `src/services/AppLifecycleWatcher.ts`: `watchAppGoingToBackground()`, used in `useMeasurementViewModel` (`finishRecording(true)` and effect cleanup) | Going to the background stops the measurement (decision 2026-12-11): when you return you see the results up to that point, with a note. Leaving the measurement screen itself while recording throws the recording away. Nothing is stored on disk; the CSV export (EPIC 05) is how data is kept. |
| Q11 | Where in the code is the loading state managed? How do you prevent the UI from showing stale data while a new request is in flight? | `useHomeViewModel` (`checking`), `useMeasurementViewModel` (`starting`) | Each ViewModel has a status: Home shows a spinner while `checking` and keeps the start button disabled; the measurement screen shows "Starting sensors…" until the first angle arrives. Stale data can't appear because every visit creates a new AngleProcessor and new state, so values from a previous measurement are never reused. |
| Q12 | Can a race condition occur, and how do you guard against it? | `useMeasurementViewModel` (`isClosed`), `useHomeViewModel` (`isClosed`), `app/index.tsx` (`router.navigate`) | Three guards. (1) The sensor check is async: if the screen closes before it finishes, `isClosed` stops the late result from starting sensors or setting state. (2) A double tap on Start: `router.navigate` reuses the measurement screen if it is already on top, so two screens with two sensor sessions can't be opened (`push` would stack two). (3) Readings arrive ~50×/s but the screen copies only the newest one from a ref every 200 ms, so renders never pile up behind the sensor. |

### Error handling
| # | Question | Code location | Answer |
|---|---|---|---|
| Q13 | What does the app display if the bluetooth sensor request times out? | `src/viewmodels/useMeasurementViewModel.ts`: `FIRST_READING_TIMEOUT_MS` | If the sensors pass the availability check but no reading arrives within 3 s, the ViewModel stops them and switches to the error state, so the screen shows "The motion sensors are not sending any data" instead of loading forever. |
| Q14 | Where do you distinguish between a bluetooth error and an API error response | `src/services/PhoneSensorSource.ts` (`SensorUnavailableError`), `catch` in `useHomeViewModel` / `useMeasurementViewModel`; GPS: `src/models/gpsStatus.ts` (`determineGpsStatus`) | The service throws its own typed error, `SensorUnavailableError`, which says which sensor is missing. The ViewModel's `catch` checks `instanceof SensorUnavailableError` and shows a message naming the sensor; anything else gets a general "could not be started" message. The "no data" timeout and "stopped before any readings" are separate states set by the ViewModel itself. GPS problems are kept apart from sensor errors: `determineGpsStatus` turns them into a GPS state (for example `servicesOff` or `lost`) that only changes the GPS line, while a sensor error ends the measurement. |
| Q15 | What happens if the user has no or losses bluetooth connection? | `src/services/LocationTracker.ts` (`getPermission`, `requestPermission`), `useHomeViewModel`, `LocationCard` in `app/index.tsx` | Our "connection" is location. No permission: the first Start shows the iOS dialog; if the user says no, Home shows a designed "Location is off" card with an Open Settings button, and measuring still works without a route. Home re-reads the permission when the app comes back from Settings. During a measurement `determineGpsStatus` (`src/models/gpsStatus.ts`) shows one line per case: waiting for a position, signal lost (no position for 5 s), location services off, permission off. In every case the angle recording keeps going (W-11). |
| Q16 | What happens if they connect to the sensor API it a second time, after having successfully loaded data before? | `app/index.tsx` → new screen visit → `useMeasurementViewModel` effect | Starting a second measurement is a new visit to the measurement screen: a new PhoneSensorSource subscription, new filters and an empty recorder. The previous screen's cleanup already unsubscribed from the sensors, so there are never two sensor sessions at once. |
| Q17 | Where is the error state declared, and how does it flow to the UI? | `useMeasurementViewModel`: `status` + `errorMessage` state; `app/measurement.tsx` renders `status === 'error'` | The error state is two pieces of ViewModel state: `status` ('starting' / 'recording' / 'stopped' / 'error') and `errorMessage`. Services throw, the ViewModel catches and sets both, and the screen only checks `status === 'error'` and shows the message. The View never decides what went wrong. |
| Q18 | What was the hardest error case to handle? Show the code. | `useMeasurementViewModel`: `finishRecording()` and the first-reading timer | Stopping before the first reading arrived (e.g. the app goes to the background right after Start). Two bugs met here, found in code review: the 3 s "no data" timer still fired and turned a valid stop into a false sensor error, and with zero readings the screen would have shown a spinner forever. Fix: the timer returns early once recording has stopped, and a stop with zero readings becomes a clear error with a way back. |

### Architecture
| # | Question | Code location | Answer |
|---|---|---|---|
| Q19 | Show the MVVM layers in your code: what belongs to the View, what to the ViewModel, what to the Model/Repository? | `app/` (Views), `src/viewmodels/` (ViewModels), `src/models/` + `src/services/` (Model) | View: `app/index.tsx` and `app/measurement.tsx` only render what their hook returns and navigate. ViewModel: `useHomeViewModel` / `useMeasurementViewModel` hold screen state, start and stop the service, turn errors into messages. Model: `models/` is pure logic (elevationMath, filters, AngleProcessor, types); `services/` talks to the device (PhoneSensorSource). Arrows only point down. |
| Q20 | Why is the bluetoothcall not made directly from the View? | `app/index.tsx` imports only `useHomeViewModel` | If the screen called expo-sensors itself, the sensor lifecycle, error handling and the maths would sit in JSX: untestable without rendering, and it would have to be repeated in every screen. Through the ViewModel the View only sees ready-made state, the service can be swapped (e.g. for a Bluetooth sensor) without touching the screen, and the logic underneath is testable. |
| Q21 | Where in the code is testable logic separated from UI code? What made that separation easy or hard? | `src/models/elevationMath.ts`, `src/models/EwmaFilter.ts`, tests in `src/models/__tests__/` | The maths lives in `src/models/`: plain TypeScript with no React or Expo imports, so Jest can test it with made-up vectors, no phone needed. The ViewModel only calls it. What made it easy: PhoneSensorSource converts units before emitting, so the models get clean numbers. |
| Q22 | How does navigation between screens work? Why does the ViewModel not navigate itself? | `app/_layout.tsx` (Stack), `app/index.tsx` (`router.navigate('/measurement')`) | Expo Router is file-based: every file in `app/` is a screen, and `_layout.tsx` wraps them in a Stack with titles. The screen calls `router.navigate`, not the ViewModel, so the ViewModel only holds state and actions, has no UI dependency and can be reasoned about on its own; typed routes make a wrong route name a type error. |
| Q23 | Open SPEC.md. Walk through how one requirement ID maps to the code that implements it. | W-03 → `src/models/ComplementaryFilter.ts` (`filter()`), `elevationMath.gyroscopeAngleChangeDegrees`, wired in `AngleProcessor.process()` | W-03's formula `α·x1 + (1−α)·(y(n−1) + ω·Δt)` is the one line in `ComplementaryFilter.filter()`; x1 comes from `accelerometerElevationDegrees`, ω·Δt from `gyroscopeAngleChangeDegrees`. The "no drift" part is tested by `pullsGyroscopeDriftBackToTheAccelerometer`, "follows a quick movement" by `ignoresAccelerometerJumpsDuringFastMovement`. |
| Q24 | What would you change about your architecture if you had to GPS or other sensor data? | `src/services/LocationTracker.ts`, `src/models/gpsStatus.ts`, `MeasurementRecorder.addLocation`, `useMeasurementViewModel` | We actually did this: GPS was added as one new service (LocationTracker), one pure model (gpsStatus), one list in Measurement and a few lines in the ViewModel; the angle code didn't change. Another sensor (e.g. Bluetooth) would be a new source that emits the same `SensorReading`, so AngleProcessor, the recorder, the graph and the CSV stay as they are. |

### AI & LLM usage
| # | Question | Code location | Answer |
|---|---|---|---|
| Q25 | Show a function the AI helped you write. Explain it line by line in your own words. | | |
| Q26 | Open SPEC.md and show us the AI meta-instructions at the top. Walk us through one requirement and find the code that implements it. | | |
| Q27 | Where did the AI suggest something you pushed back on or changed? What was your reasoning? | SPEC.md section 2 (phone setup), decision log 2026-12-11 | The AI proposed "top of the phone toward the hand" (readable screen, works hand-held). We asked why not toward the shoulder; it confirmed either works with only a sign change, and we chose the shoulder: no minus sign in algorithm 1's formula (`atan2(√(x² + z²), y)`); the gyroscope step then needs one (`−ω_x`), handled by one named constant. Earlier we also asked whether the phone could just be held; the AI showed the lab says strap it and why holding adds error. |
| Q28 | How did you verify that AI-generated code actually works correctly? Show a test case. | `src/models/__tests__/EwmaFilter.test.ts`: `appliesTheEwmaFormula` | We checked the formula by hand (0.1·10 + 0.9·0 = 1, then 1.9) and wrote those numbers into the test. Then mutation testing: swapping α and (1−α) in EwmaFilter made 3 tests fail, so the tests really catch a wrong formula. Plus the check on the phone: arm down ≈ 0°, arm out ≈ 90°. |
| Q29 | What was the most effective prompt you wrote during this lab? What made it work? | | |
| Q30 | If you were starting this lab again with the same AI tools, what would you do differently? | SPEC.md section 6 (decision log 2026-12-04, "Backlog checked against the lab PDF") | We would check the plan against the lab PDF even earlier: while writing the backlog, not after it was finished. When we had the AI compare the two before coding, it found gaps: the plan didn't say that the complementary filter's gyroscope angle must build on the previous filtered angle (otherwise the drift stays), or what happens when the GPS fix is lost. Fixing that in the plan was cheap; finding it in finished code would have meant rebuilding. |

## 8. Plan and status
Backlog: Linear project "BlueTooth" (team NIT).

| Date | Status |
|---|---|
| 2026-12-04 | Project set up; requirements, architecture and backlog being defined |
| 2026-12-04 | EPIC 01 done except NIT-821 (ask the teacher where tests must run). App runs on iPhone, Home → Measurement navigation, Jest works. Next: EPIC 02 (Tyrone) |
| 2026-12-11 | EPIC 02 and EPIC 03 done: sensors, algorithm 1 (EWMA) and 2 (complementary filter) tuned on the phone, recording with stop, live and full graph. W-01–W-05 and W-07 meet their "done when"; not ticked yet |
| 2026-12-12 | EPIC 04 done: location permission, GPS recording with no-fix states, route map. W-08–W-11 meet their "done when"; not ticked yet. Open: outdoor GPS check, NIT-821. Next: EPIC 05 (CSV export) |

## 9. End-of-session ritual
1. Summarise the session: what was coded, tested or designed (1–2 sentences).
2. Update the plan table (section 8).
3. Tick completed requirements (section 3), only if they can be explained.
4. Add new architectural choices to the decision log (section 6).
5. Update the oral exam map (section 7) with code locations and short answers.
6. Update the draft notes in docs/LLM_PROCESS.md (session: date, task given to the AI, what it produced, what we kept or changed, approximate time) and in docs/TEST_REPORT.md (tests written or run, results, mutation tests).
7. Add running notes to docs/REFLECTION.md: what was hard, what is clearer now.

## 10. AI usage
Which parts were AI-assisted, and which tools and prompts were used.

## 11. Session update log
| Date | Session summary |
|---|---|
| 2026-12-04 | Checked the backlog against the lab PDF and sharpened it. Built EPIC 01: Expo SDK 58 app with Expo Router (Home → Measurement) running on the iPhone, and Jest with a placeholder test. |
| 2026-12-11 | Built EPIC 02 and 03: PhoneSensorSource, both algorithms with unit and mutation tests, phone setup decided (upper arm, top toward the shoulder, screen outward), α values confirmed on the phone; measurement session with stop/background handling, live graph with react-native-svg. Fixed two iOS 26 header layout issues found on the phone. |
| 2026-12-12 | Built EPIC 04: location permission (asked at first Start, Open Settings when denied), GPS recording with six GPS states, route map with Apple Maps and an empty state. 65 unit tests, one mutation per model file, all caught. |

## 12. Done
- [ ] All requirements (W-01 – W-16)
- [ ] Tests
- [ ] Mutation tests
- [ ] Docs (README.md, TEST_REPORT.md, LLM_PROCESS.md, REFLECTION.md, reflection report)
