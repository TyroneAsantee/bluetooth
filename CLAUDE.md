# bluetooth

School lab (HI1033, Lab 1.3 "Programming & Sensors"): a phone app that measures shoulder arm elevation (abduction/adduction, 0–90°) with the phone's internal sensors and an external Polar Bluetooth sensor, using two algorithms, and exports the results as CSV.

- Type: mobile app
- Started: 2026-12-04
- Team: duo assignment (Tyrone + Nitin)
- Source spec: `~/Desktop/KTH/HI1033 - Mobila applikationer och trådlösa nät/Lab-B3-Bluetooth.pdf` (local to Tyrone's machine, not committed)

## Project rules
- The lab spec below is the scope. Build exactly what it asks: no extra features, no shortcuts that skip a requirement.
- Architecture: MVVM (MVC is accepted). No "god" classes: they count as insufficient.
- Organize the solution into fitting classes. Class, method and field names must describe what they do.
- Document the code: short comments that explain the why.
- Follow the hint: one class that processes data (both algorithms), plus two separate classes that acquire data (internal sensors, Polar sensor).
- Source code must be submitted at least one day before the presentation.

## Lab requirements (summary of the spec)

### The app
- The user straps the phone or the Polar sensor to the arm and slowly raises it from rest (arm along the body = 0°) to parallel with the ground (90°). Measurement window is short (about 10–30 s), not a full day.
- Both measurement methods (internal and Polar) run both algorithms.
- The user starts a recording, the values from both algorithms are saved, and after stopping the user can export the data (elevation + timestamps) as CSV.

### Algorithms
- Algorithm 1, linear acceleration only: compute the angle from the accelerometer, then smooth it with an EWMA filter: `y(n) = α·x(n) + (1 − α)·y(n − 1)`, with 0 ≤ α ≤ 1 (α = 1 means no filtering).
- Algorithm 2, sensor fusion: complementary filter combining accelerometer angle and gyroscope angle: `y(n) = α·x1(n) + (1 − α)·x2(n)`, where x1 = accelerometer angle and x2 = gyroscope angle. Tune α to reduce gyro drift while still responding to orientation changes.
- Use the device axes (x right, y up along the screen, z out of the screen) to work out the angle.

### Mandatory (needed to pass)
- Scan for Bluetooth devices, showing only Polar devices.
- Connect to a sensor from the scanned list.
- Show an alert if there is a problem with the Polar connection.
- Start a recording with either the internal sensor or the external sensor from the home screen.

### Basic level (1 point)
- Home screen: connect to the internal sensor and start a measurement. Stop it during measurement, then export the data.
- Presentation: a plot (Excel is fine) of exported algorithm 1 vs algorithm 2 data, for arm 0→90→0°, once slow (~10 s) and once quick (~1 s).
- Plus at least ONE of:
  1. A live-updating graph of the elevation angle during measurement, still shown after it ends.
  2. Measurements saved in a local database, a separate view listing them, and export of old results.
  3. Background recording that continues after leaving the app, with a notification that it is running.

### Higher level (2 points)
- At least TWO of the three options above.
- Home screen: connect to a Bluetooth sensor (Polar Verity Sense, Movesense or Seeed Studio; details on Canvas), choose Bluetooth or internal sensors, start, stop, export.
- Presentation: plots of algorithm 1 vs algorithm 2 for BOTH the Bluetooth sensor and the phone's internal sensor.

## Open decisions
- Platform and language (the spec doesn't say; follow the course's setup).
- Target level (1 or 2 points) and which of the three options to build.
- Which Bluetooth sensor (the spec text says Polar throughout).

## Commands
<!-- dev / build / test commands go here once they exist -->
