# js-ephemeris — JavaScript / TypeScript

[中文说明](https://github.com/RedSC1/js-ephemeris/blob/main/README.zh-CN.md)

**js-ephemeris** is an astronomical ephemeris library for JavaScript and
TypeScript, running in browsers and Node.js through the
[Taiyin C++ core](https://github.com/RedSC1/taiyin-ephemeris) compiled to WebAssembly.

- Sun, Moon, planetary and fixed-star positions, observed coordinates, and astronomical event searches.
- Solar and lunar eclipses, time-scale conversions, and local solar time.
- Chinese lunar calendars, solar terms, four pillars, BaZi and Ziwei calculations.
- TypeScript declarations, caller-owned contexts, and external ephemeris data loading.

The calculations share the core used by the Python and Dart bindings. Browser
and Node.js applications use the same API.

See [CHANGELOG](https://github.com/RedSC1/js-ephemeris/blob/main/CHANGELOG.md) and the [interface inventory](https://github.com/RedSC1/js-ephemeris/blob/main/docs/api-inventory.md)
for the release scope.

## Installation

All three packages are available on npm. Install the matching versions together:

```sh
npm install js-ephemeris@1.6.0
```

For a local build, use `npm install /path/to/js-ephemeris-1.6.0.tgz`.
Consumers do not need a C++ compiler or Emscripten. Node.js 22+ and modern
ESM/WebAssembly-capable browsers are the intended targets.

## Three independent npm packages

| Package        | Scope                                                                |
| -------------- | -------------------------------------------------------------------- |
| `js-ephemeris` | Positions, eclipses, time scales, Chinese calendars and four pillars |
| `js-bazi`      | BaZi, Qi-Yun, Da-Yun, reverse lookup and Shen Sha                    |
| `js-ziwei`     | Ziwei charts, flows, reverse lookup and custom rules                 |

Astronomy and calendar applications need only the core. Install and import the optional packages when needed:

```sh
npm install js-ephemeris@1.6.0 js-bazi@1.6.0 js-ziwei@1.6.0
```

Importing `js-bazi` adds `ctx.bazi()` and `eph.createBaziShenShaCatalog()`;
importing `js-ziwei` adds `ctx.ziwei()` and `eph.createZiweiDataCatalog()`.
Each extension has a core peer dependency and reuses the same runtime, context and Wasm instance.
No second Wasm is shipped or instantiated. Default Ziwei tables remain embedded in the shared Wasm.
Each factory call still creates an independent extension context, not an implicit singleton.
If you only need extension types, also use `import "js-bazi"` or `import "js-ziwei"`
to enable its runtime methods; TypeScript-only imports are erased.
The packages share one repository and a synchronized version number, but are published separately.

## Build locally

Install Node.js 22+ and activate Emscripten **6.0.12**. Build an installable
tarball from the pinned, hash-verified public core and test it in clean consumers:

```sh
npm ci
npm run pack:local
npm run test:package
```

The build supports `web,worker,node`. The three `.tgz` files are written under `build/packages/`;
generated binaries and build directories are ignored, not committed. No npm
publication occurs. See [packaging and installation tests](https://github.com/RedSC1/js-ephemeris/blob/main/docs/packaging.md)
for offline archives, browser setup, deployment and verification scope.
For C++ development, `npm run build:wasm -- /path/to/core` followed by
`npm run build` still builds against an explicit local checkout.

## Quick start

```js
import { Ephemeris, Body, Ut1JulianDate } from "js-ephemeris";

const eph = await Ephemeris.initialize();
const ctx = eph.createContext();
const ut1 = Ut1JulianDate.fromDouble(2460310.5);

const { value: mars, flags } = ctx.position.atUt1(Body.marsBarycenter, ut1);
console.log(mars.coordinates, flags.mask);
console.log(ctx.eclipses.nextSolarAtUt1(ut1).value);
console.log(
  ctx.chineseCalendar.fromSolar({ year: 2024, month: 2, day: 10 }).value,
);
```

Initialization is asynchronous; calculations are synchronous. Close `ctx`/`eph` when finished, preferably in `finally`. Closing a runtime closes its child contexts and charts. Returned numeric records own their data and remain usable after closure.

The default runtime includes the core's semi-analytic fallback, built-in EOP resources, and default Ziwei rule tables. **DE442/DE441 OPM2 files and star catalogs are not bundled or downloaded automatically.** `Body.marsBarycenter` is the system barycenter; `Body.mars` is the physical planet center and can require satellite/COB data.

## Browser use and data

Serve this repository over HTTP and run `npm run example:browser` for the local integration page. In an application, deploy the generated loader and `.wasm` together:

```js
const eph = await Ephemeris.initialize({
  wasmModuleUri: new URL("/assets/taiyin_web.mjs", location.href),
});
const response = await fetch("/data/sun.opm2");
if (!response.ok) throw new Error(`HTTP ${response.status}`);
eph.loadEphemerisBytes(new Uint8Array(await response.arrayBuffer()), {
  filename: "sun.opm2",
});
```

Load the complete required target/center chain, not just the Sun. Normal core routing chooses among registered sources. The byte loader also supports BSP/SPK, TKC1, and TKE1. EOP, TLL1, TSC1 and TSF1 have dedicated loaders. No public pointer or manual Wasm memory management is required. See [data loading](https://github.com/RedSC1/js-ephemeris/blob/main/docs/data-loading.md).

The loader URL is **executable code** and must be trusted. It is not a data URL. Bundlers and Workers can pass an Emscripten `moduleFactory`; see [architecture](https://github.com/RedSC1/js-ephemeris/blob/main/docs/architecture.md). Browser deployments need a CSP that permits the loader and WebAssembly compilation.

## Time, calendars, and charts

`Date` input represents a UTC **instant**; local civil input uses `AstroDateTime` plus the selected calendar's fixed offset. Creating a typed Julian date labels coordinates; it never silently converts time scales.

```js
import { AstroDateTime, ChineseCalendarConfig } from "js-ephemeris";
import { BaziGender } from "js-bazi";
import { ZiweiGender } from "js-ziwei";

const ctx = eph.createContext({
  chineseCalendarConfig: ChineseCalendarConfig.localAstronomicalUtcOffset(420),
});
const local = new AstroDateTime(2003, 3, 13, 14, 15);
console.log(ctx.chineseCalendar.fourPillarsLocal(local).value);

const bazi = ctx.bazi();
console.log(bazi.calculateLocal(local, { gender: BaziGender.male }).value);

const ziwei = ctx.ziwei();
const chart = ziwei.createChartLocal(local, { gender: ZiweiGender.male }).value;
console.log(chart.summary);
```

UTC/EOP conversion is strict by default. `atUt1()` itself does not require EOP. To explicitly permit out-of-range estimates:

```js
ctx.time.setAllowUtcOutOfRangeEstimate(true);
const { value, flags } = ctx.time.scalesFromUtc(
  new Date("2024-04-08T18:00:00Z"),
);
console.log(value.value.ut1, value.diagnostic, flags.mask);
```

Calendar structure, the clock offset, and a chart's mean/apparent solar-clock policy are distinct. Fixed offsets are not IANA time zones: resolve DST and ambiguous local times in the application. See [API guide and coverage](https://github.com/RedSC1/js-ephemeris/blob/main/docs/api.md).

BaZi supports relations, Xiao-Yun, Renyuan-Siling and custom Shen Sha catalogs; Ziwei has shared/reloadable TOML catalogs, immutable JSON option modules, UTC/UT1 flow navigation and reverse lookup, and local/instant/solar/lunar entry points. Solar chart clocks do not replace the physical instant used for solar-term boundaries. Use the separate gender enums: BaZi male is `1`, while Ziwei male is `0`.

Astronomy services include observed alt/az, rise/set/transit, stellar apparent/observed positions, general event searches, orbital elements/phenomena, heliacal visibility, occultations, house/sidereal/lunar-point extensions, source priorities/metadata and custom target/ayanamsha/house callbacks. These use the C++ core algorithms. See the [astronomy guide](https://github.com/RedSC1/js-ephemeris/blob/main/docs/astronomy.md) and [interface inventory](https://github.com/RedSC1/js-ephemeris/blob/main/docs/api-inventory.md) for coverage and native restrictions.

## Results, errors, and concurrency

- Computational operations return `{ value, flags }`, following Dart's named result rather than Python's tuple syntax. Configuration/metadata methods can return plain values or `void`.
- Fatal C++ statuses throw typed `EphemerisError` subclasses with `status`, `statusName`, `resultFlags` and available diagnostics. Missing eclipse contact times are `null`.
- `ctx.lastDiagnostic` is a convenience for operations exposing an ephemeris diagnostic, not a substitute for the current call's return flags/errors. Time-scale results carry their own diagnostic.
- High-bit eclipse options use `bigint`, e.g. `EclipseOption.includeContacts`; never use JavaScript's 32-bit `1 << 33`.
- One Wasm instance is synchronous and single-threaded. `Promise.all()` does not make CPU calculations parallel. Use independent runtimes in Workers for parallel work; do not share live contexts/charts across workers.

## Tests

```sh
npm test
npm run test:links -- --online
npm run test:types
npm run test:integration
npm run test:astronomy
npm run test:package
npm run test:package -- --browsers chromium,firefox,webkit --vite
# Optional: compare real OPM2 loading with more native calendar oracle rows.
TAIYIN_TEST_DATA_ROOT=/path/to/de442-full npm run test:integration
npm run example:browser
```

Node and a real browser have exercised position/state/batch, strict and estimated time conversions, leap seconds, three calendar modes, BaZi/custom predicates, Ziwei solar clocks/flows/casting/catalog reload, ownership guards, and **all 39 eclipse bridge operations**. See [verification notes](https://github.com/RedSC1/js-ephemeris/blob/main/docs/verification.md) for scope and limitations. Native agreement tests verify wrapper consistency, not independent astronomical accuracy.

The compatibility workflow compiles Wasm once, then reuses the verified assets
for Node 22/24 on Linux/macOS/Windows and browser-engine/Vite tests. It contains
no publish step. WebKit testing is not the same as testing Apple's installed
Safari application; results and remaining gaps are recorded in the verification
notes. See [Vite deployment](https://github.com/RedSC1/js-ephemeris/blob/main/docs/packaging.md#vite-applications) for asset setup.

## License

Original Wasm binding code is MPL-2.0. The shared Taiyin core and its third-party
components retain their applicable notices. See [LICENSE](https://github.com/RedSC1/js-ephemeris/blob/main/LICENSE),
[NOTICE](https://github.com/RedSC1/js-ephemeris/blob/main/NOTICE), and the [core project](https://github.com/RedSC1/taiyin-ephemeris).

## Chinese calendar day boundary

For a fixed offset, `utcBoundaryEndJd` is a UTC Julian date. The first local
midnight at or after it starts UT1-based days, with the same offset. Omit it
for the core default or use `Infinity` to keep UTC. Custom ΔT does not move the
cutoff. Pre-1972 dates and mean-solar meridians still use UT1. This does not
change general time conversions. Rebuild the WebAssembly module with the 1.6.0 package scripts for explicit cutoffs.

```js
const config = ChineseCalendarConfig.localAstronomicalUtcOffset(480, {
  utcBoundaryEndJd: 2792453,
});
```

## Leap seconds and Hamburg hypothetical planets

`UtcDateTime(57753, 86400500000000)` denotes 2016-12-31 23:59:60.5 UTC
(MJD and nanoseconds of day). Convert to TT with `ctx.time.utcDateTimeToTt(label).value` and back with
`ctx.time.ttToUtcDateTime(tt).value`. TAI has matching methods. Physical conversions validate against
the leap table starting in 1972; they do not estimate leap labels via UT1.

Download the optional [eight-orbit catalog](https://github.com/RedSC1/taiyin-ephemeris/tree/v1.6.0/extras/hamburg-neely) and call
`runtime.loadEphemerisBytes(bytes, { filename: "hamburg-neely.tkc1" })` before creating a context.
Use `HamburgPlanet.cupido` and the other preset IDs. Only the catalog is
needed for heliocentric geometric positions. For geocentric apparent
positions also load a JPL DE BSP covering Sun and Earth and retain AUTO routing.


## Earlier releases

The pure-JavaScript 0.0.x implementation remains in the
[repository history](https://github.com/RedSC1/js-ephemeris/tree/7093d13cfefa9a4634169ca0e845ab1e3ba9cdbe)
under its original Apache-2.0 license. Its API differs from the current Wasm
binding; existing applications need to adapt their calls when upgrading.
