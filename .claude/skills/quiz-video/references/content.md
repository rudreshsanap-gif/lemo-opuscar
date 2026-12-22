# content.json, field by field

Contents: the smallest file · whole film · every question · each kind · intro and outro · voice · looks · timing

## The smallest file

```json
{ "title": "Guess the Capital", "kind": "text", "questions": [ { "question": "France", "answer": "Paris" }, { "question": "Japan", "answer": "Tokyo" }, { "question": "Kenya", "answer": "Nairobi" } ] }
```

Paths to pictures, music, voice and fonts are relative to `content.json`. Emojis work inside any text.

## Whole film

| Field | Values | Default |
|---|---|---|
| `title`, `subtitle` | the plate at the top, up to about 20 and 30 characters | title is required |
| `kind` | the kind of every question that doesn't name its own | `text` |
| `questions` | 3 to 12 | required |
| `theme` | `violet`, `ocean`, `jungle`, `sunset`, `midnight`, `candy`, `school`, or an object (see Looks) | `violet` |
| `pattern` | background icons: `general`, `travel`, `movies`, `music`, `sports`, `food`, `animals`, `science`, `school`, `tech`, `history`, `nature`, or any emojis, e.g. `"🎃🦇🕸️"` | `general` |
| `mascot` | the marker on the countdown bar: `buddy` (a face), `globe`, or any emoji | `buddy` |
| `music` | `quiz` (bouncy, tense), `arcade` (fast, chiptune), `chill` (slow, soft), `none`, or a music file | `quiz` |
| `pace` | `fast`, `normal`, `slow`, or a number that multiplies thinking time | `normal` |
| `handle` | a page name, small at the bottom; only when asked for | none |
| `layout` | `list` or `stage` | by kind |
| `labels` | `{ "easy", "medium", "hard", "bonus", "true", "false" }` to change the words on the level tabs and buttons | English |
| `levels` | `false` hides the easy/medium/hard labels | shown |
| `finale` | `false` drops the held silence and confetti on the last question | on |
| `pool` | `letters` only: `"countries"`, or a list of all words the answer could be. A mask that fits two of them is refused | none |
| `font` | a `.ttf`, `.otf` or `.woff2` file, or a Fontsource name such as `"bangers"` | Outfit |

## Every question

`answer` (required), and optionally:

- `level`: `easy`, `medium`, `hard`. By default the first part is easy and the last two are hard. The colours heat up when the level rises.
- `name`: how the answer is written when it lands, if that should differ (a shorter form for the list).
- `icon`: the small picture beside the answer in the list: an emoji, `"flag:fr"`, or a file. Default: a tick, or something from the question itself.
- `hint`: a sticker partway through, a few words, e.g. `"Not Mauritius!"`. Best on one or two hard questions.
- `fact`: one short line under the answer, stage layout only. It lengthens the video by the time it takes to read.
- `say`, `sayAnswer`: what the voice says, if it should differ from the text.
- `beats`: fixes the length of the question in music beats. Leave it out: length comes from reading time, level and pace.

## Each kind

**letters**: `answer`, and `mask` with `_` for each hidden letter, same length, spaces kept: `{ "answer": "New Zealand", "mask": "N_W Z__L__D" }`. Without `mask` one is made for the level; with a `pool` it is made to fit one word only.

**scramble**: `answer`; optional `scrambled` with the same letters, spaces in the same places. Check that the letters don't also make another word.

**emoji**: `emoji` (1 to 6 of them; `+ - =` may stand between) and `answer`.

**flag**: `flag` with the two-letter country code, and `answer`. `gb-eng`, `gb-sct`, `gb-wls` work too.

**text**: `question`, `answer`. In a list keep the question under about 35 characters; on the stage up to about 90.

**choice**: `question`, `options` (2 to 4), `answer` equal to one of them, word for word. Optional `emoji`, `flag` or `image` above the question. Keep options under about 22 characters and spread the right answers over A, B, C and D.

**truefalse**: `question` (a statement) and `answer` `true` or `false`. A `fact` that says why is nearly always worth it.

**picture**: `image` (a file), `emoji` or `flag`, and `answer`. `effect`:
- `shadow`: a dark shape that lights up. Needs an emoji or a cut-out PNG with a transparent background.
- `zoom`: starts very close and opens up. `focus` `[x, y]` from 0 to 1 is where, `zoom` how close (5).
- `pixel`: big blocks that get finer. `tiles`: a grid that falls away. `none`: shown plainly.

**oddone**: `emoji` (the crowd) and `odd` (another emoji, or `"flip"` / `"turn"` for the same one mirrored / upside down). Optional `question`, `grid` `[columns, rows]` (3 to 8), `at` `[column, row]`. The answer writes itself; give `answer` to word it yourself.

**clues**: `clues` (2 to 4 lines, hardest first) and `answer`; optional `question` such as `"Who am I?"`.

## Intro and outro

- `intro.hook`: the big line in the first second, e.g. `"Only 1% get 10/10"`. Default `Get all 10?`. Don't claim a statistic as fact that isn't one.
- `intro.word`, `intro.mask`: for `letters` lists, shows the puzzle's idea instead of the hook: `{ "word": "COUNTRIES", "mask": "C_UNTR_ES" }`.
- `outro.title`: two short lines, default `["How many", "did you get?"]`. `outro.cta`: the comment bubble, up to about 24 characters.
- `outro.bonus`: one more question, never answered in the video: `letters`, `scramble`, `emoji`, `flag` or `text`, with its `answer` for you.

## Voice

`python3 scripts/voice.py content.json` writes `voice/intro.mp3`, `q1.mp3`, `a1.mp3` … `outro.mp3`; then set `"voice": true`. It speaks the question and the answer (for letters, emojis and flags only the answer). `"voice": { "name": "en-US-AvaNeural", "rate": "+10%", "dir": "voice" }` picks another voice; `voice.py --list en` lists them (`en-IN`, `en-GB` … for an accent). Only changed lines are spoken again. Recordings with the same names (`.wav`, `.mp3`, `.m4a`) replace any clip, and missing clips are simply silent.

## Looks

A custom theme is an object. `base` names the theme it starts from:

```json
"theme": { "base": "midnight", "plate": "#E11D48", "word": "#FFE14D", "right": "#6BFF9E", "buddy": "#38BDF8", "ground": [["#1E3A8A", "#0B1026", "#312E81"], ["#4C1D95", "#160B2E", "#9D174D"], ["#7F1D1D", "#1C0A0A", "#EA580C"]] }
```

`ground` is centre, edge and corner glow for easy, medium and hard; keep all of it dark enough for white text. Colours are six-digit hex. `outline`: 1 is thin, 0 is none, 2 is bold.

## Timing

Each video runs on a beat (`bpm`: 140, `arcade` 150, `chill` 104) and every reveal lands on it. For a music file, set `bpm` to the song's tempo so the hits fall on its beat, and use only music the person has the rights to. `key` (semitones) shifts the built-in music; by default each title gets its own key.
