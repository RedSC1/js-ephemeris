import test from "node:test";
import assert from "node:assert/strict";
import {
  AstroDateTime,
  Ephemeris,
  DeltaTModel,
  EphemerisFamily,
  LunarTidalAccelerationMode,
  LunarTidalAccelerationModel,
  HouseSystem,
  Ayanamsha,
  SiderealOption,
  TtJulianDate,
  PositionFlag,
} from "./all-packages.mjs";

test("1.4.1 future Delta-T prediction", async () => {
  const eph = await Ephemeris.initialize({ loadBuiltinEop: false });
  const ctx = eph.createContext();
  try {
    for (const [year, expected] of [
      [2000, 63.8285276],
      [2027, 69.3090088],
    ]) {
      const scales = ctx.time.estimatedScalesFromUt1(
        new AstroDateTime(year, 1, 1),
      ).value;
      assert.ok(Math.abs(scales.deltaTSeconds - expected) < 1e-9);
    }
  } finally {
    ctx.close();
    eph.close();
  }
});

test("1.4 historical tidal model and extended sidereal houses", async () => {
  const eph = await Ephemeris.initialize({ loadBuiltinEop: false });
  const ctx = eph.createContext({ allowUtcOutOfRangeEstimate: true });
  try {
    const date = new AstroDateTime(1000, 1, 1);
    ctx.configuration.setDeltaTModel(
      DeltaTModel.estimatedDe441,
      EphemerisFamily.de441,
    );
    const baseline = ctx.time.scalesFromUtc(date).value.value.deltaTSeconds;
    ctx.configuration.setLunarTidalAcceleration(
      LunarTidalAccelerationMode.explicit,
      -23,
    );
    const explicit = ctx.time.scalesFromUtc(date).value.value.deltaTSeconds;
    assert.ok(Math.abs(explicit - baseline) > 1);
    ctx.configuration.registerLunarTidalAcceleration(18403, -23);
    ctx.configuration.setLunarTidalAccelerationModel(18403);
    assert.equal(
      ctx.time.scalesFromUtc(date).value.value.deltaTSeconds,
      explicit,
    );
    ctx.configuration.setLunarTidalAccelerationModel(
      LunarTidalAccelerationModel.de441,
    );
    assert.equal(
      ctx.time.scalesFromUtc(date).value.value.deltaTSeconds,
      baseline,
    );
    ctx.configuration.setObserverLocation({
      longitudeDegrees: 116.3833,
      latitudeDegrees: 39.9167,
      heightMeters: 0,
    });
    const tt = TtJulianDate.fromDouble(2451545.0);
    const houses = ctx.astrology.siderealHousesAtTt(tt, {
      houseSystemId: HouseSystem.meridian,
      ayanamshaId: Ayanamsha.lahiri,
      siderealFlags: SiderealOption.referenceJ2000,
    });
    assert.equal(houses.value.cuspLongitudeRad.length, 12);
    const registration = eph.registerReferenceEpochAyanamshaModel(
      18404,
      tt,
      0.4,
    );
    try {
      assert.equal(ctx.astrology.hasAyanamshaModel(18404), true);
      const offset = ctx.astrology.ayanamshaAtTt(tt, {
        ayanamshaId: 18404,
        positionFlags: [PositionFlag.noNutation],
      });
      assert.ok(Math.abs(offset.value - 0.4) < 1e-6);
    } finally {
      registration.close();
    }
  } finally {
    ctx.close();
    eph.close();
  }
});
