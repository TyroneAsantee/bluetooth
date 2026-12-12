# Test report

<!-- Final version: written by Tyrone + Nitin before submission. Table per key test: component, test name, requirement, result; plus the mutation test for each (what was changed in production code, and did the test fail). -->

## Draft notes (kept by the AI as we go; reread before writing the final version, then delete)

| Date | Component | Test name | Requirement | Result | Mutation tested (change → test failed?) | Ran on |
|---|---|---|---|---|---|---|
| 2026-12-04 | Test setup (placeholder) | runsTheTestRunner | W-15 | Pass (1/1) | – (placeholder, removed in US-02.02) | Mac, Jest 30 via jest-expo |
| 2026-12-11 | elevationMath | returnsZeroDegreesWhenArmHangsDown, returnsNinetyDegreesWhenArmIsHorizontal, returnsFortyFiveDegreesHalfwayUp, returnsThirtyDegreesForAKnownTilt, ignoresVectorLength, ignoresRotationAroundTheArm | W-02 | Pass (6/6) | `atan2(across, y)` → `atan2(y, across)`: 3 of 6 failed ✔ | Mac, Jest |
| 2026-12-11 | EwmaFilter | passesFirstValueThrough, appliesTheEwmaFormula, doesNotFilterWhenAlphaIsOne, approachesASteadyInput, startsOverAfterReset, usesTheDefaultAlphaWhenNoneIsGiven, skipsInvalidInputWithoutLosingHistory, rejectsAlphaOutsideZeroToOne | W-02 | Pass (8/8) | swap α and (1−α): 3 of 7 failed ✔ (run before the NaN test was added) | Mac, Jest |
| 2026-12-11 | elevationMath (gyroscope) | returnsZeroWhenNotRotating, raisingTheArmGivesAPositiveChange, scalesWithElapsedTime, ignoresRotationAroundOtherAxes | W-03 | Pass (4/4) | sign −1 → +1: 2 of 31 failed ✔ | Mac, Jest |
| 2026-12-11 | ComplementaryFilter | startsAtTheAccelerometerAngle, appliesTheComplementaryFormula, ignoresAccelerometerJumpsDuringFastMovement, pullsGyroscopeDriftBackToTheAccelerometer, restartsAfterAGap, restartsWhenTimeDoesNotMoveForward, startsOverAfterReset, skipsInvalidInputWithoutLosingHistory, usesTheDefaultAlphaWhenNoneIsGiven, rejectsAlphaOutsideZeroToOne | W-03 | Pass (10/10) | swap α and (1−α): 4 of 31 failed ✔ | Mac, Jest |
| 2026-12-11 | AngleProcessor | returnsBothAlgorithmsWithTheTimestamp, feedsTheGyroscopeChangeIntoAlgorithmTwo, recoversFromABrokenTimestamp, startsOverAfterReset | W-02, W-03, W-04 | Pass (4/4) | Δt in ms instead of s (drop `/ 1000`): 1 of 31 failed ✔ | Mac, Jest |
| 2026-12-11 | MeasurementRecorder | recordsPointsWhileRecording, ignoresPointsAfterStop, ignoresPointsBeforeStart, startClearsThePreviousMeasurement, setsStartAndStopTimes, returnsACopyThatCannotChangeTheRecording | W-04, W-05 | Pass (6/6) | remove the "only while recording" guard in add(): 2 of 6 failed ✔ | Mac, Jest |
| 2026-12-11 | graphGeometry | placesTheFirstPointAtTheLeftEdge, placesZeroDegreesAtTheBottom, placesNinetyDegreesAtThreeQuartersHeight, drawsEachAlgorithmOnItsOwnLine, showsAtLeastTenSeconds, stretchesTheTimeAxisForLongRecordings, growsTheAngleAxisForOvershoot, thinsLongRecordingsButKeepsTheLastPoint, skipsPointsWithInvalidAngles, returnsEmptyPathsWithoutPoints | W-07 | Pass (10/10) | angle axis upside down (drop `size.height −`): 3 of 10 failed ✔ | Mac, Jest |
| 2026-12-12 | gpsStatus | reportsPermissionOff, reportsServicesOff, reportsUnavailableWhenTrackingFailed, waitsForTheFirstFix, reportsAFixWhilePositionsArrive, reportsLostAfterFiveSecondsWithoutAPosition, reportsAFixAgainWhenPositionsReturn | W-11 | Pass (7/7) | fix boundary `<=` → `<`: 1 of 6 failed ✔ (before the unavailable test was added) | Mac, Jest |
| 2026-12-12 | MeasurementRecorder (locations) | recordsLocationsWhileRecording, ignoresLocationsAfterStop, ignoresInvalidLocations, startClearsTheLocations | W-08 | Pass (4/4) | – (guard mutation from 2026-12-11 covers addLocation's twin) | Mac, Jest |
| 2026-12-12 | routeRegion | centresOnTheRoute, spansTheWholeRouteWithMargin, neverZoomsCloserThanAboutAHundredMetres, widensLongitudeForNorthernLatitudes, skipsInvalidPositions, returnsNullWithoutPositions | W-09 | Pass (6/6) | margin dropped (`× (1 + 2·margin)` → `× 1`): 1 of 6 failed ✔ | Mac, Jest |
| 2026-12-11 | Test setup placeholder | runsTheTestRunner | – | Removed (replaced by the real tests) | – | – |

**Test plan (agreed 2026-12-04):**
- Logic in `src/models/` gets Jest unit tests (run with `pnpm test`), one deliberate mutation per file.
- Everything else is checked on the iPhone with written steps and expected results per requirement; results go in this report.
- Tests use only `describe` / `it` / `expect` with `toBe`, `toBeCloseTo`, `toEqual`, so they could also run in an on-device runner if the teacher requires it (NIT-821).

**Note (2026-12-11):** a first version of the "fast movement" test failed: it assumed the accelerometer stays at 0° for a whole 1 s raise, and after 1 s the filter had (correctly) been pulled halfway toward that wrong value. The test, not the code, was unrealistic; it was replaced by one where the accelerometer reads the true angle with ±20° jumps. Worth mentioning for Q28: a failing test can mean the expectation is wrong.

**On the iPhone (2026-12-11), phone on the upper arm, top toward the shoulder, screen outward:**
| Check | Requirement | Expected | Result |
|---|---|---|---|
| Arm down / out / halfway | W-02 | ≈ 0° / 90° / 45° | Pass |
| Raise arm slowly | W-03 | both algorithms rise together (gyroscope sign) | Pass |
| Hold still 30 s | W-03 | algorithm 2 doesn't drift | Pass |
| Raise in ~1 s | W-03 | algorithm 2 follows faster than algorithm 1 | Pass |
| Shake arm without raising | W-02, W-03 | algorithm 1 jumps, algorithm 2 stays calmer | Pass |

**On the iPhone (2026-12-11), US-03.01–03.03:**
| Check | Requirement | Expected | Result |
|---|---|---|---|
| Start from Home opens a measurement | W-01 | Recording starts | Pass |
| Stop ends recording; summary shown | W-04, W-05 | ~50 readings/s | Pass (24.7 s, 1238 readings, 50/s) |
| Background / back / double tap | W-05 | stop with note / discard / no duplicate | Pass |
| Live graph while recording, full graph after stop | W-07 | lines grow live; whole recording after stop | Pass |
| Quick raise | W-03, W-14 | algorithm 2 leads, algorithm 1 lags and undershoots | Pass (peak ≈ 120° vs ≈ 108°) |

**Observation:** with the arm hanging, both algorithms read ≈ 15–20°, not 0°. Both agree, so it comes from how the phone sits on the arm (tilted outward by the shoulder muscle, arm not perfectly vertical), not from the algorithms. At rest algorithm 2 reads ≈ 2° below algorithm 1: the gyroscope's small bias, reduced but not removed by the complementary filter.

**On the iPhone (2026-12-12), US-04.01–04.02:**
| Check | Requirement | Expected | Result |
|---|---|---|---|
| Fresh install, first Start shows the iOS dialog; Don't Allow still measures | W-10 | dialog, then recording | Pass |
| Denied card + Open Settings; Home updates after returning | W-10 | yellow card → green after allowing | Pass |
| Positions recorded during a measurement | W-08 | GPS line counts up; positions in results | Pass (indoors: 7 positions in 21.8 s) |
| Location services off / permission off | W-11 | own message each; angles still recorded | Pass |
| Signal lost | W-11 | "signal lost" after 5 s without a position; recording continues | Pass (seen indoors, poor signal) |
| Outdoors, clear sky | W-08 | ≈ 1 position per second, no "lost" | To do |

**Observation:** indoors iOS falls back on Wi-Fi/cell positioning and sends a position only every few seconds, so "signal lost" appears in gaps > 5 s. Kept at 5 s on purpose (decision 2026-12-12); the indoor case demonstrates W-11.

**On the iPhone (2026-12-12), US-04.03:**
| Check | Requirement | Expected | Result |
|---|---|---|---|
| Route map after a recording with GPS | W-09 | green start, red end, blue line | Pass |
| Map can be zoomed and moved | W-09 | pinch / drag work | Pass |
| No positions (permission off) | W-09 | "No route recorded" card instead of a map | Pass |
| One position | W-09 | single pin, ~100 m view | Pass |
