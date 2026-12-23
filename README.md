# haykeminyan.is-a.dev

Ayk Eminyan's career as a rotating underground town. Scrolling climbs a spiral
stair, one level per job. The top is still under construction and gains one step
every week, counted from 1 January 2026.

It is a static site with no build step. GitHub Pages deploys `main`.

    python3 -m http.server 8000

## Where things are

| Path | What it holds |
| --- | --- |
| `index.html` | All text: one `<section>` per level |
| `silo/main.js` | Scroll, camera, lights, climber, crane |
| `silo/shaft.js` | Town, stair, bridges, people, dust, daylight |
| `silo/stations.js` | The animated stage on each level |
| `silo/kit.js` | Dimensions, geometry builder, shared material |
| `silo/sound.js` | Synthesised hum and clanks |
| `vendor/three.bundle.js` | three.js 0.188.0 (MIT) |

## Adding a level

Add a section in `index.html`, a stage in `builders` and a lamp colour in
`STATION_COLORS` (`stations.js`), an air colour in `AIR` (`main.js`), then raise
`TOP` in `kit.js`. The step count starts from the date in `main.js`.

## Rebuilding three.js

    npm i three@0.188.0 esbuild
    npx esbuild vendor/entry.js --bundle --minify --format=esm --outfile=vendor/three.bundle.js
