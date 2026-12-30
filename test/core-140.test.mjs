import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import {
  ChineseCalendarConfig,
  RouteRule,
  HamburgPlanet,
  UtcDateTime,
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

test("UTC leap labels and optional Hamburg TKC1", async () => {
  const eph = await Ephemeris.initialize({ loadBuiltinEop: false });
  try {
    eph.loadEphemerisBytes(
      await readFile(new URL("./hamburg-neely.tkc1", import.meta.url)),
      { filename: "hamburg-neely.tkc1" },
    );
    const ctx = eph.createContext();
    try {
      const t = ctx.time;
      for (const label of [
        new UtcDateTime(57753, 86399999999999),
        new UtcDateTime(57753, 86400123456789),
        new UtcDateTime(57753, 86400999999999),
        new UtcDateTime(57754, 0),
      ]) {
        assert.deepEqual(
          UtcDateTime.fromCalendar(label.calendarParts()),
          label,
        );
        assert.deepEqual(
          t.taiToUtcDateTime(t.utcDateTimeToTai(label).value).value,
          label,
        );
        assert.deepEqual(
          t.ttToUtcDateTime(t.utcDateTimeToTt(label).value).value,
          label,
        );
      }
      assert.throws(
        () => t.utcDateTimeToTt(new UtcDateTime(57754, 86400e9)),
        RangeError,
      );
      ctx.configuration.setGeocentricObserver(10, 10);
      for (const id of Object.values(HamburgPlanet).filter(
        (x) => typeof x === "number",
      )) {
        const { values } = ctx.position.atTt(
          id,
          TtJulianDate.fromDouble(2451545),
          { flags: [PositionFlag.truePosition, PositionFlag.speed] },
        ).value;
        assert.equal(values.length, 6);
        assert.ok(values.every(Number.isFinite));
        if (id === HamburgPlanet.cupido)
          assert.ok(Math.abs(values[0] - 243.0830464050985) < 1e-8);
      }
    } finally {
      ctx.close();
    }
  } finally {
    eph.close();
  }
});

test("1.6.0 fixed-offset calendar cutoff and lunar month round trips", async () => {
  const eph = await Ephemeris.initialize({ loadBuiltinEop: false });
  const ctx = eph.createContext();
  try {
    ctx.configuration.setRouteRule(RouteRule.semiAnalytic);
    const solar = { year: 2933, month: 5, day: 15 };
    for (const [options, expected] of [
      [{}, [4, 1]],
      [{ utcBoundaryEndJd: 2792453 }, [3, 30]],
      [{ utcBoundaryEndJd: Infinity }, [3, 30]],
      [{ utcBoundaryEndJd: 2792177 }, [4, 1]],
    ]) {
      const cal = ctx.createChineseCalendar(
        ChineseCalendarConfig.localAstronomicalUtcOffset(480, options),
      );
      try {
        const lunar = cal.fromSolar(solar).value;
        assert.deepEqual([lunar.month, lunar.day], expected);
        assert.deepEqual(cal.fromLunar(lunar).value, solar);
      } finally {
        cal.close();
      }
    }
    for (const utcBoundaryEndJd of [NaN, -Infinity]) {
      assert.throws(
        () => ctx.createChineseCalendar({ utcBoundaryEndJd }),
        /utcBoundaryEndJd/,
      );
    }
  } finally {
    ctx.close();
    eph.close();
  }
});

test("future Delta-T prediction", async () => {
  const eph = await Ephemeris.initialize({ loadBuiltinEop: false });
  const ctx = eph.createContext();
  try {
    for (const [year, expected] of [
      [2000, 63.8285276],
      [2027, 69.3090088],
      [2100, 95.94877435888071],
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
