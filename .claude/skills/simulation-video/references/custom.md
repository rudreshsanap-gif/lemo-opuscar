# Custom items

Use this when nothing in `items.md` fits: a machine, a planet with rings, a wave tank, a yo-yo. Start from `examples/custom-crank.js`; it shows every part in about 20 lines, for both formats.

An item is a plain object. Only the first group is required.

| Field | Meaning |
|---|---|
| `y: t => px` | height of the light on screen at t seconds; goes down on screen. Keep it inside 300 to 820, and use most of that range, since it is also the pitch |
| `ox: px` or `t => px` | where the light is sideways, usually 1450 to 1750 |
| `title`, `given`, `answer`, `at`, `run` | words and times |
| `draw(K)` | draws the object |
| `marks(K)` | measures and labels on the graph |
| `pen: 1290` | x of the pen; keep it left of the object |
| `axis: [560]` | thin horizontal lines, normally the resting height |
| `grid: [[seconds, 'label'], …]` | vertical marks; default one per second, `null` for none |
| `v` or `dist: t => px` | speed of the paper; default fills the width in one run |
| `y2: t => px` | a second, pale graph |
| `stop` | seconds after which the motion is over and the tone ends, if earlier than `run` |
| `under(K)` | drawn on the paper below the graph |
| `penIsObject: true` | the light itself writes the graph (the rolling wheel) |

`y` and `ox` must be smooth over the whole run and give a sensible value a little before 0 and after `run`, because the light glides from and to them. Start from rest: `gentle(t)` from `motions.js` is a clock that begins softly and is half a second behind after the first second.

## K, the drawing kit

`K.s` seconds into the motion, `K.x`, `K.y` the light, `K.color` its colour, `K.INK` the pale line colour, `K.pen`.

- `K.path(points, colour, width, alpha)`; the colour `'height'` gives the blue-to-orange gradient
- `K.ring(x, y, r, colour, width, alpha)`, `K.dot(x, y, r, colour, alpha)`, `K.fill(points, colour, alpha)`
- `K.spring(x, top, bottom, coils, radius)`, `K.wall(x, y, side)`
- `K.label(text, x, y, size, { center, moving })` words beside the object
- `K.bracket(t0, t1, y, 'label')` measures a stretch of the graph, once it is complete; keep y at 302 or more so its label stays clear of the second given line
- `K.moment(t, 'label')` a vertical line at one moment
- `K.note(text, x, y, alpha, size)` words on the paper; `K.X(t)` gives the x of time t on the paper, `K.show(t)` a 0-to-1 fade after t
- `K.paper(() => …)` draws on the paper rather than on the object layer
- `K.canvas()` the raw 2D context, for anything else

Keep the object in thin pale lines and give the height colour only to the part that carries the light, so the eye knows what to follow.

## Physics

Write the real equation in SI units and real time, then a scale in pixels per metre. With a formula, use it and prove it with `solve()`; without one, use `solve()` and prove it with a kept quantity (energy) or half the step size. `crossing(h, t0, t1, rising)` finds the exact moment something passes zero, for periods and events.

## In 9:16

`import { V } from './kit/timeline.js'`: `V` is true when the film is made with `--vertical`. The two directions then swap roles, since the paper flows down:

- `ox: t => px` is the moving part that gives pitch and colour. Keep it inside 186 to 894 (the middle is 540) and use most of that width. `y` may be a number or a function; the object has room from about 540 to 1160.
- `pen` is the y of the pen, 1235 if left out; the paper runs from there to 1870. `axis: [540]` are vertical lines, `K.X(t)` gives the y of time t.
- `K.bracket(t0, t1, …, 'label')` and `K.moment(t, 'label')` both draw one line across the paper at that time, with the label at its left end; their other numbers are ignored. `K.note` starts at x instead of being centred on it.
- `y2` is the sideways place of the second graph. `K.low(y)` fades your own marks near the bottom, as the kit does with its own.

The simplest way is one function that places a point: upright in 16:9, lying on its side in 9:16, as `place` does in the crank example. Turn only things that may lie on their side: a spring on a table is still true, a ball falling sideways is not.

Once the stills look right, set `vertical: true` on the item, which tells `check` that you looked.
