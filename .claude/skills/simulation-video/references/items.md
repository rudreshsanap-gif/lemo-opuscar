# Items: options for each kind

Every kind accepts these, and anything you pass wins over what the kit fills in:

| Option | Meaning |
|---|---|
| `title`, `given: []`, `answer` | the words: title, up to two small lines, the answer line |
| `at` | seconds into the item when the answer appears (default: after the first lap or cycle) |
| `run` | seconds of motion, 8 to 16 |
| `proof`, `source` | see "True answers" in SKILL.md |

## shape(what, options)

`what`: a ready name (`node kit/sim.mjs shapes`), `'polygon'` with `n: 7`, a function `u => [x, y]` for u from 0 to 1 that ends where it began, or a list of corner points. y points up. Size doesn't matter, it is fitted.

- `args: [5]` goes to the ready curves: `rose` (petals; an odd number), `ellipse` (a, b), `lissajous` (p, q), `superellipse` (n).
- `item.size.length` and `item.size.area` are measured in the curve's own units, which makes proofs easy: a circle has radius 1, a polygon has corners at distance 1, `reuleaux` has width 1, `astroid` and `cardioid` have a = 1. For curves that cross themselves (`infinity`, `rose`, `lissajous`) the area is not meaningful.
- `lap: 4.6` seconds once around, `laps: 2`, `clockwise: true`, `start: 'top'` or `'right'`, `lapLabel`.
- Smooth curves sing, polygons make straight ramps, and horizontal edges hold one note. Order them so the tunes differ.

Sure facts: circle π × width; Reuleaux π × width too; astroid 6a long; cardioid (r = 1 − sin θ) 8 long; deltoid 16 long; ellipse has no simple perimeter formula; a hexagon's side equals its radius.

## country(code, options)

- The light follows the largest part; islands and enclaves are drawn dim. `near: .2` is how far away (in sizes of the main part) islands still show; raise it for island nations such as Fiji (`.8`).
- `item.geo.km2` is the area measured from the outline with all islands; `item.geo.mainKm2` only the traced part. Compare it with the published area: 1 to 2% off is normal at this map scale, much more means different territory is being counted (France with or without its overseas regions, for example), so say which.
- Very ragged coasts (Norway, Canada, Chile) sound calmer with `lap: 6`. Small countries come out simple, because the map is 1:50 million.
- Other viewpoints: `node kit/sim.mjs mapview <country> <viewpoint>`, e.g. `mapview IND ind`. Natural Earth offers about 30 viewpoints; the file is about 13 MB and is downloaded once.
- Good answers: area, rank, number of neighbours, a surprising comparison ("Chile is 4,300 km long"). Look each one up.
- Titles may be in any script. If a glyph is missing, put a .ttf or .otf that has it into `kit/fonts/`; it is picked up by itself.

## symbol(character, options)

Traces the outer edge of the character in STIX Two Math; other edges (the holes of ∞, the second bar of =) are dim. `part: 1` follows another edge. `font: 'path.ttf'` for another typeface or script. Wide, flat characters (= − ~) barely move up and down and make a dull tune; `check` tells you.

History claims about symbols are often repeated wrongly. Florian Cajori's *A History of Mathematical Notations* is the standard reference.

## orbit(planet or { name, au, e, days }, options)

Seen from above, with the true shape and the true speed changes (Kepler). The closest point is at the top, so a stretched orbit gives sharp high notes and long low ones.

- `others: ['earth', 'venus']` draws more planets dim, on the same clock. They share the frame, so the main orbit gets smaller; put the planet farthest out as the main item, or leave `others` out. Named planets start where they really were on the day the main one passed its closest point (first time after 2000), and their orbits are turned the right way; bodies you describe yourself start at arbitrary places. In 9:16 their names are written under their orbits (`names: false` hides them).
- `sweep: 8` colours equal-time slices (Kepler's second law: they have equal areas).
- `lap: 4.6`, `laps: 2`, `centre: 'Sun'`. For moons: `orbit({ name: 'The Moon', au: 1, e: .0549, days: 27.32 }, { centre: 'Earth', source: '…' })`; with `days` given, `au` only sets the shape's scale and then needs its own source.
- The kit writes the clock on screen ("1 second here = 19.1 days"). If you replace `given`, keep that line, because distances and times are otherwise misleading. The first second starts gently, and the scale holds after it.
- Planet sizes are not to scale; never claim they are.

Pluto is included, though it is a dwarf planet. `item.toScreen([x, y])` turns a place in the orbit's plane (in au, Sun at 0, closest point up) into pixels, for extra marks; `examples/solar-system-vertical.js` marks the years in which Pluto is closer than Neptune with it.

Planet orbits are JPL's mean elements; lengths of the year are checked against measured values.

Real orbits are close to circles, so their tunes are nearly the same smooth wave. For a solar system film use one or two of them (Mercury and Mars are the most stretched planets, comets far more) and let `seenFrom` carry the rest.

## seenFrom(planet, from, options)

The path of one planet as seen from another, from their real positions: `seenFrom('venus', 'earth', { years: 8, start: 2000 })`. `run: 14`. Rings mark the closest meetings; `item.closest` lists them as years, handy for proofs. Write your own `answer`.

| Pair | Good length | What it draws |
|---|---|---|
| venus from earth | 8 years | five loops, a five-petal flower that almost closes |
| mars from earth | 16 years | seven uneven loops, some much closer than others |
| mercury from earth | 7 years | 22 tight loops |
| jupiter from earth | 12 years | a ring of 11 small curls |

Positions are JPL's mean elements with all orbits laid flat in one plane. Compared with real transits and oppositions between 2003 and 2018 they are within 1 degree, which is plenty for a drawing but not for predicting the sky.

## fn(f, options)

`from`, `to`, `yMin`, `yMax`, `ticks: [[x, 'label'], …]`, `labels: [[y, 'label'], …]`, `run: 10`. The x marks move with the paper, a scale stands on the right. Values beyond `yMin`/`yMax` are held at the edge, so set them for functions that run off to infinity. A function that jumps (tan x) makes the light jump and `check` complains: show one branch. For data, pass a function that interpolates your table, and give the table's `source`. `item.tAt(x)` gives the time at which x is reached, useful for `at` or `marks`.

## track(t => [x, y], options)

Any path over time, y up, any unit; the frame is fitted. `run`, `ghost: .22` (the whole path, dim; 0 hides it), `tail: 2` (seconds of bright trail), `frame: [x0, x1, y0, y1]`, `mark: [[x, y, 'label'], …]`.

For equations of motion without a formula: `const s = solve(([x, y, z]) => [dx, dy, dz], [x0, y0, z0], seconds)`, then `track(t => { const [x, , z] = s(t); return [x, z]; }, …)`. Works for Lorenz, planets with several bodies, predator and prey, projectiles with drag.

## motion(name, options)

| Name | Options (defaults) | Answer it writes |
|---|---|---|
| `spring` | `m: 1, k: 9` | the time of one bounce |
| `pendulum` | `L: 2, angle: 90` | the true period at this angle, and how much longer than the textbook one. Under about 40° the height hardly changes, so in 16:9 the tune is flat; in 9:16 small angles sound fine |
| `ball` | `h: 2, e: .8`, in 9:16 also `slope: 30` | when endless bounces are over |
| `wheel` | `T: 2.2` | a cycloid arch is 8r |
| `resonance` | `a: .02, w: 4.5` | how much each swing grows |
| `coupled` | `m: .5, k: 18, c: 3.25` | when all the motion has crossed over |
| `fourier` | `wave: 'square'` or `'saw'`, `N: [1, 2, 4, 8]` | the 9% overshoot |
| `doublePendulum` | `L: .8, start: [143, 138], diff: .01` | when two almost equal starts part ways |

With `--vertical` the spring lies on a table, the ball becomes a puck sliding down a tilted table (`slope` in degrees, no friction) and the wheel a coin rolling along a ruler, each with its own words and proof.

Units are SI and time is real. To slow one down, change `L`, `m`, `k` or `h`.
