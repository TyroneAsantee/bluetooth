import { accelerometerElevationDegrees, gyroscopeAngleChangeDegrees } from '../elevationMath';

describe('accelerometerElevationDegrees', () => {
  it('returnsZeroDegreesWhenArmHangsDown', () => {
    // Top of the phone toward the shoulder: gravity pushes along +y.
    expect(accelerometerElevationDegrees({ x: 0, y: 1, z: 0 })).toBeCloseTo(0, 5);
  });

  it('returnsNinetyDegreesWhenArmIsHorizontal', () => {
    // Arm out to the side: y is horizontal, gravity is across the phone.
    expect(accelerometerElevationDegrees({ x: 0, y: 0, z: -1 })).toBeCloseTo(90, 5);
    expect(accelerometerElevationDegrees({ x: 1, y: 0, z: 0 })).toBeCloseTo(90, 5);
  });

  it('returnsFortyFiveDegreesHalfwayUp', () => {
    const half = Math.SQRT1_2;
    expect(accelerometerElevationDegrees({ x: 0, y: half, z: half })).toBeCloseTo(45, 5);
  });

  it('returnsThirtyDegreesForAKnownTilt', () => {
    // cos 30° = 0.866, sin 30° = 0.5
    expect(accelerometerElevationDegrees({ x: 0.5, y: Math.sqrt(3) / 2, z: 0 })).toBeCloseTo(30, 5);
  });

  it('ignoresVectorLength', () => {
    // During movement the vector is not exactly 1 g; only its direction counts.
    expect(accelerometerElevationDegrees({ x: 0, y: 2, z: 2 })).toBeCloseTo(45, 5);
  });

  it('ignoresRotationAroundTheArm', () => {
    // Same tilt of the y axis, with the phone turned around the arm.
    const tiltedTowardX = accelerometerElevationDegrees({ x: 0.5, y: 0.5, z: 0 });
    const tiltedTowardZ = accelerometerElevationDegrees({ x: 0, y: 0.5, z: -0.5 });
    expect(tiltedTowardX).toBeCloseTo(tiltedTowardZ, 5);
  });
});

describe('gyroscopeAngleChangeDegrees', () => {
  it('returnsZeroWhenNotRotating', () => {
    expect(gyroscopeAngleChangeDegrees({ x: 0, y: 0, z: 0 }, 0.02)).toBeCloseTo(0, 10);
  });

  it('raisingTheArmGivesAPositiveChange', () => {
    // Screen outward, top toward the shoulder: raising the arm is negative rotation around x.
    expect(gyroscopeAngleChangeDegrees({ x: -90, y: 0, z: 0 }, 0.1)).toBeCloseTo(9, 10);
  });

  it('scalesWithElapsedTime', () => {
    const rotation = { x: -50, y: 0, z: 0 };
    expect(gyroscopeAngleChangeDegrees(rotation, 0.04)).toBeCloseTo(2 * gyroscopeAngleChangeDegrees(rotation, 0.02), 10);
  });

  it('ignoresRotationAroundOtherAxes', () => {
    // Turning the phone around the arm (y) or forward/back (z) is not abduction.
    expect(gyroscopeAngleChangeDegrees({ x: 0, y: 200, z: -150 }, 0.02)).toBeCloseTo(0, 10);
  });
});
