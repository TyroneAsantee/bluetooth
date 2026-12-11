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
