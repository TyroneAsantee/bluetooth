# Test report

<!-- Final version: written by Tyrone + Nitin before submission. Table per key test: component, test name, requirement, result; plus the mutation test for each (what was changed in production code, and did the test fail). -->

## Draft notes (kept by the AI as we go; reread before writing the final version, then delete)

| Date | Component | Test name | Requirement | Result | Mutation tested (change → test failed?) | Ran on |
|---|---|---|---|---|---|---|
| 2026-12-04 | Test setup (placeholder) | runsTheTestRunner | W-15 | Pass (1/1) | – (placeholder, removed in US-02.02) | Mac, Jest 30 via jest-expo |

**Test plan (agreed 2026-12-04):**
- Logic in `src/models/` gets Jest unit tests (run with `pnpm test`), one deliberate mutation per file.
- Everything else is checked on the iPhone with written steps and expected results per requirement; results go in this report.
- Tests use only `describe` / `it` / `expect` with `toBe`, `toBeCloseTo`, `toEqual`, so they could also run in an on-device runner if the teacher requires it (NIT-821).
