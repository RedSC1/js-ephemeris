# Taiyin 1.4.0 integration

The JavaScript bridge targets Taiyin C++ 1.4.0. Build a development WASM module
with `npm run build:wasm -- /path/to/taiyin-ephemeris`. The reproducible package
build uses the verified immutable public commit and archive SHA-256 in
`wasm-build.json`. The pinned revision is the published `v1.4.0` tag.

```ts
ctx.configuration.setDeltaTModel(DeltaTModel.estimatedDe441, EphemerisFamily.de441);
ctx.configuration.setLunarTidalAccelerationModel(LunarTidalAccelerationModel.de441);
const houses = ctx.astrology.siderealHousesAtTt(tt, {
  houseSystemId: HouseSystem.meridian,
  siderealFlags: SiderealOption.referenceJ2000,
});
```

Geometric house placement is now available in UT1, TT and explicit ecliptic
geometry. The Koch approximation is opt-in and reports `ResultFlag.kochApprox`.
Custom reference-epoch ayanamshas can be registered without a JS callback via
`eph.registerReferenceEpochAyanamshaModel(id, tt, offsetRadians)`. For local
eclipses, `EclipseOption.localPreciseVisibility` requests full horizon search.
