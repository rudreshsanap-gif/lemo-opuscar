---
name: simulation-video
description: Make finished "glowing line on black" simulation videos (MP4 with sound) where a light traces something, its height draws a graph and becomes the pitch you hear. Covers any topic - math shapes, country borders and maps, math symbols and letters, the solar system and orbits, functions and equations, spirals and chaos, pendulums, springs, waves and other physics, or any custom machine. Use this skill whenever the user asks for a simulation video, a math or physics animation for YouTube, "shapes you can hear", "the sound of" a country, planet, symbol or equation, a satisfying line-tracing video, a video like their earlier motion/shape videos, or gives a list of shapes, countries, planets or formulas to animate, wide (16:9) or vertical (9:16, Shorts, Reels, TikTok), even if they do not say "simulation" or name this skill. Prefer it over general animation or Manim skills for this kind of video.
---

# Simulation video

One light runs along something real: the edge of a shape, a border, an orbit, a swinging mass. A pen at the same height draws a graph that flows left, and the height is also the pitch. Because picture, colour and sound all come from one function (`y(t)`), the viewer hears exactly what they see. The kit in `kit/` does the drawing, sound, timing, checks and rendering; you choose the topics, find true facts and write a short `film.js`.

Needs Node 18+, ffmpeg 5.1+ and npm access once per film folder. No browser, no Python, no image generator.

## Make a film

1. **Choose the items.** If the user gave a list, use it. If they gave only a theme ("planets", "African countries"), pick 5 to 8 yourself, going from familiar to surprising, and start. Ask only when you truly can't tell what the film is about. 5 items run about 65 s, 8 about 105 s.
2. **Start a folder** in the user's working folder: `node <this skill>/kit/sim.mjs new <folder>`. It copies the kit there, so each film can be changed without touching the skill.
3. **Find the facts.** Each item ends on one answer line that is worth waiting for. Look it up or compute it, then attach it (see "True answers").
4. **Write `film.js`** (next section). Read `references/items.md` for the options of each kind; read `references/custom.md` only when no ready kind fits.
5. **`node kit/sim.mjs check`**: proofs, missing sources, reading time, overlapping words, jumps of the light. Fix every `BAD`; read every `look`.
6. **`node kit/sim.mjs stills`**, then look at `out/sheet.jpg` yourself. The check can't see that a shape is upside down, a symbol unrecognisable or a graph boring. `stills 12.5 30` gives full-size frames (also good as a thumbnail).
7. **`node kit/sim.mjs render`** (1920x1080 at 60 fps; `--vertical` for 1080x1920; `--4k` for 4K takes 3 to 4 times longer). A one-minute film took about two and a half minutes on 4 cores, so run it in the background if commands time out. `preview` is half size and quicker.
8. **`node kit/sim.mjs test out/<film>.mp4`** follows the light and measures the pitch in the finished file. It catches what the earlier check can't, so run it on the file you deliver.
9. **Send the MP4**, with the list of answers and where each fact came from. Say what was checked, and that you can't hear the sound yourself.

## film.js

```js
import { shape, country, symbol } from './kit/outlines.js';
import { orbit, seenFrom, fn, track, motion } from './kit/motions.js';

const italy = country('ITA');
export default {
  title: 'Six lines you can hear',      // also the file name
  gap: 3,                                // seconds between items
  items: [
    shape('reuleaux', { title: 'Reuleaux triangle', given: ['not a circle, but the same', 'width in every direction'],
      answer: 'Once around is π × its width', proof: [['perimeter for width 1', shape('reuleaux').size.length, Math.PI, 1e-4]] }),
    country('ITA', { title: 'The border of Italy', answer: 'Italy covers about 302,000 km²',
      source: 'Istat, territorial area 302,071 km2', proof: [['area measured from this outline', italy.geo.km2, 302071, .01]] }),
    symbol('π', { title: 'The symbol π', answer: 'First used for 3.14159… in 1706', source: 'William Jones, Synopsis Palmariorum Matheseos, 1706' }),
    orbit('mercury', { sweep: 8 }),      // title, given, answer and proof are filled in
    seenFrom('venus', 'earth', { years: 8, answer: 'Eight years draw five loops', source: 'JPL mean elements' }),
    fn(x => x ? Math.sin(x) / x : 1, { from: -20, to: 20, title: 'sin x ÷ x', given: ['0 ÷ 0 in the middle'], answer: 'Yet at 0 it closes in on exactly 1' }),
    motion('pendulum', { L: 2, angle: 90 }),
  ],
};
```

| The user wants | Use |
|---|---|
| a math shape, polygon, heart, star, any closed curve | `shape(name)` or `shape(u => [x, y])`, u from 0 to 1 |
| a country border | `country('ITA')`; `node kit/sim.mjs find <name>` gives the code |
| a math symbol, letter or digit | `symbol('∑')` |
| a planet, moon or comet going round | `orbit('mars')` or `orbit({ name, au, e })` |
| the solar system | mix `orbit` with `seenFrom('venus', 'earth', { years: 8 })`, the looping path one planet draws in another's sky; eight plain orbits in a row all sound alike |
| a function or data over x | `fn(x => …, { from, to })` |
| a spiral, attractor, trajectory, any open path | `track(t => [x, y])` |
| a physics motion | `motion(name)`: spring, pendulum, ball, wheel, resonance, coupled, fourier, doublePendulum |
| anything else that moves | a custom item: `{ y: t => …, draw(K) {…} }` |

`node kit/sim.mjs shapes` lists every ready name. `examples/` holds four films that work as they are: `six-kinds.js`, `eight-motions.js`, `custom-crank.js` and `solar-system.js` (best in 9:16).

## Vertical (9:16)

Every film can be made in both formats from the same `film.js`. Add `--vertical` to a command and it works in 1080x1920 instead of 1920x1080:

```
node kit/sim.mjs check --vertical
node kit/sim.mjs stills --vertical        # out/sheet-vertical.jpg
node kit/sim.mjs render --vertical        # out/<film>-vertical.mp4
```

Use it for Shorts, Reels, TikTok, "9:16", "vertical" or "for phone". When the user wants both, render both and test both files; when they name no format, make 16:9 for a normal YouTube video and 9:16 for a Short, and say which you made. `check` and look at the stills in each format you deliver, because the layouts differ.

In 9:16 the words stand on top, the object below them, and the paper flows down. The light hangs straight above its pen, so **left to right** is the pitch and the colour, with right high, like a piano. Words stay clear of the parts of the screen that phone apps usually cover with buttons.

- Every ready kind works in both. Some physics motions turn, so that their real motion goes sideways: the spring lies on a smooth table, the bouncing ball becomes a puck on a tilted table (its own time, since only part of gravity pulls), the wheel a coin rolling along a ruler. The kit writes the matching title, numbers and proof, so if you write your own words for `spring`, `ball` or `wheel`, check that they fit both.
- What matters in 9:16 is how wide a thing is, not how tall. A tall, narrow outline such as Chile gives a flat tune; `check` says so.
- Custom items: `import { V } from './kit/timeline.js'` is true in 9:16; see `references/custom.md`.

`test` sees from the file itself which format it is.

## What this style is, and why

The user worked these out over several rounds. They are the kit's defaults; keep them unless asked.

- **One item at a time.** Only one light, one object, one tune. Mixing them made it impossible to follow.
- **About 10 s per item and a 3 s gap.** Faster versions were sent back twice as "too fast". To slow something down, change the real thing (a longer pendulum, more seconds per lap), never the playback, so the numbers on screen stay true.
- **No cuts.** The light glides from the old object to the new one and never goes out. The kit does this; don't add hard cuts, flashes or title cards.
- **One clean hollow tone**, dry and steady at −16 LUFS. A buzzy sound with echo was rejected. Don't add music or effects unless asked.
- **Few words.** A title of up to about 25 characters, up to two short given lines, one answer line. The answer appears after the first full lap or cycle, when the viewer has seen it happen, and stays long enough to read.
- **Colour means height**: blue high, orange low, everywhere. Don't use those colours for decoration.

## True answers

The user asked for correct answers above all, and viewers will check. So every number on screen needs one of two things, and `check` fails without it:

- **`proof: [[what, got, expected, tolerance]]`** when it can be computed. Get the two values in two different ways (measure the drawn curve against the formula, solve the motion step by step against the closed form). A value compared with itself proves nothing.
- **`source: '…'`** when it comes from the world: areas, dates, distances. Look it up now rather than trusting memory; prefer the primary source (a statistics office, NASA or JPL, the original paper).

Choose wording the evidence supports ("about 302,000 km²", "first used in 1706") and say what the number is a number of: a yo-yo doesn't "fall 19 times slower", it *speeds up* 19 times more slowly. Avoid the length of a coast or border: it changes with the scale of the map, so any single number is wrong.

**Maps.** The bundled borders are Natural Earth's, drawn as controlled on the ground. For a country with disputed borders, tell the user before rendering, because some countries regulate how their borders are shown. India, for example, makes it an offence to publish a map of India that differs from the Survey of India's. `node kit/sim.mjs mapview IND ind` fetches the borders as that government draws them (then `country('IND', { view: 'ind' })`); it is close to the official map, but not certified.

## Making it the user's own

Thin glowing lines, black backgrounds and height as pitch are a genre anyone may work in. Copying one channel is different: it risks a copyright claim and buries the user's own channel. When they show a reference video, take the genre and the quality, and keep the rest original: their own topic order, titles, wording, thumbnails and sound. This kit's layouts (object on the right with the paper flowing left; in 9:16 words, object, paper flowing down) are already its own; don't rebuild another channel's layout. Never reuse its footage, audio, logo or name. This is practical care, not legal advice.

All bundled material may be used in monetised videos: Natural Earth is public domain, the fonts are under the SIL Open Font License, and the sound is generated.
