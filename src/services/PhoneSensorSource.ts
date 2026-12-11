import { Accelerometer, Gyroscope } from 'expo-sensors';
import type { AccelerometerMeasurement, GyroscopeMeasurement } from 'expo-sensors';
import { Platform } from 'react-native';

import type { SensorReading, Vector3 } from '@/models/types';

/**
 * Time between sensor updates. 20 ms ≈ 50 Hz: fast enough to follow the quick
 * 1 s arm movement (W-14), and well under Android 12's 200 Hz limit.
 */
const UPDATE_INTERVAL_MS = 20;

const DEGREES_PER_RADIAN = 180 / Math.PI;

/**
 * iOS reports gravity as a downward pull (flat face up: z = -1 g), Android as the
 * upward push of the table (z = +1 g). We flip iOS so both platforms look like Android.
 */
const ACCELERATION_SIGN = Platform.OS === 'ios' ? -1 : 1;

/** Which sensor is missing. */
export type SensorName = 'accelerometer' | 'gyroscope';

/** Thrown when the phone has no accelerometer or gyroscope (or it is turned off). */
export class SensorUnavailableError extends Error {
  constructor(public readonly sensor: SensorName) {
    super(`The ${sensor} is not available on this device.`);
    this.name = 'SensorUnavailableError';
  }
}

/** Receives every new reading. */
export type SensorReadingListener = (reading: SensorReading) => void;

/**
 * Reads the phone's accelerometer and gyroscope (expo-sensors) and emits one
 * SensorReading per accelerometer update, paired with the latest gyroscope value.
 *
 * Raw accelerometer + gyroscope are used instead of DeviceMotion on purpose: on iOS,
 * DeviceMotion's gravity is already fused with the gyroscope, which would mix
 * gyroscope data into algorithm 1.
 */
export class PhoneSensorSource {
  private accelerometerSubscription: { remove(): void } | null = null;
  private gyroscopeSubscription: { remove(): void } | null = null;
  private latestGyroscope: GyroscopeMeasurement | null = null;
  /** Converts sensor time (seconds since boot) to wall-clock ms; set on the first reading. */
  private clockOffsetMs: number | null = null;

  /** Resolves if both sensors can be used; otherwise throws SensorUnavailableError. */
  async ensureAvailable(): Promise<void> {
    if (!(await Accelerometer.isAvailableAsync())) {
      throw new SensorUnavailableError('accelerometer');
    }
    if (!(await Gyroscope.isAvailableAsync())) {
      throw new SensorUnavailableError('gyroscope');
    }
  }

  /** Starts both sensors and calls `onReading` about 50 times per second. Restarts if already running. */
  start(onReading: SensorReadingListener): void {
    this.stop();

    Accelerometer.setUpdateInterval(UPDATE_INTERVAL_MS);
    Gyroscope.setUpdateInterval(UPDATE_INTERVAL_MS);

    this.gyroscopeSubscription = Gyroscope.addListener((measurement) => {
      this.latestGyroscope = measurement;
    });
    this.accelerometerSubscription = Accelerometer.addListener((measurement) => {
      // Wait until the gyroscope has reported once, so every reading has both values.
      if (this.latestGyroscope === null) {
        return;
      }
      onReading(this.toSensorReading(measurement, this.latestGyroscope));
    });
  }

  /** Stops both sensors. Safe to call when not running. */
  stop(): void {
    this.accelerometerSubscription?.remove();
    this.gyroscopeSubscription?.remove();
    this.accelerometerSubscription = null;
    this.gyroscopeSubscription = null;
    this.latestGyroscope = null;
    this.clockOffsetMs = null;
  }

  private toSensorReading(
    acceleration: AccelerometerMeasurement,
    gyroscope: GyroscopeMeasurement,
  ): SensorReading {
    const sensorTimeMs = acceleration.timestamp * 1000;
    if (this.clockOffsetMs === null) {
      this.clockOffsetMs = Date.now() - sensorTimeMs;
    }
    return {
      timestampMs: this.clockOffsetMs + sensorTimeMs,
      acceleration: scale(acceleration, ACCELERATION_SIGN),
      angularVelocity: scale(gyroscope, DEGREES_PER_RADIAN),
    };
  }
}

function scale(value: Vector3, factor: number): Vector3 {
  return { x: value.x * factor, y: value.y * factor, z: value.z * factor };
}
