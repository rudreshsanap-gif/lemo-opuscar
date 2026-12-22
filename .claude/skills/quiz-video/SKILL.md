---
name: quiz-video
description: Make a finished vertical quiz video (1080x1920 MP4 with music, sound effects and a countdown) for Instagram Reels, YouTube Shorts or TikTok, on any topic, in English. Ten question types that can be mixed - missing letters, unscramble the word, guess from emojis, guess the flag, multiple choice A/B/C/D, true or false, guess the picture or shadow, find the odd one out, riddles and "who am I" clues, and plain questions such as maths, GK and capitals. Use this skill whenever someone wants a quiz video, quiz reel, trivia short, brain teaser, riddle, guessing game or "can you get 10/10" style clip, asks for "another quiz" or "part 2", names a topic and wants it as a quiz for social media, or shares a screenshot of such a reel and wants one like it, even if they never say the word skill or only say "make a guess the movie video". Not for quizzes people fill in on a page, a form or paper.
---

# Quiz video

You write the questions in one `content.json`; the engine does the timing, animation, music, effects and checks. A 45-second video renders in about half a minute, offline, with no browser.

Below, `$SKILL` is this folder. Work in a project folder of your own, one per quiz (in the lemo-opuscar repository that is `films/<name>/`): never write into `$SKILL`, which may be read-only and is replaced on updates.

## Steps

1. **Brief.** Topic and question type are usually enough. Fill the gaps with the defaults below and say in a line what you chose. Ask only if the topic itself is missing, and then ask everything in one message.
2. **Write `content.json`.** Start from the nearest file in `$SKILL/examples/`, and read `references/content.md` for every field. For topics, difficulty, emoji puzzles and look-alike pairs read `references/writing-questions.md`.
3. **Check every answer.** The engine checks form (letters, options, reading time, fit), not truth. A wrong answer in a quiz video is what people comment on, so verify each fact you aren't certain of with a search if you have one, and swap any question that has two defensible answers, or an answer that changes over time (records, office holders, populations), for one that doesn't.
4. **Look before you render.**
   ```bash
   node $SKILL/scripts/quiz.mjs preview content.json     # checks everything, writes preview.jpg: each question before and after its answer
   ```
   Fix every `✗` and `!` line, then open `preview.jpg` and look at each frame: is the text comfortable to read, does the picture or emoji give the answer away, is anything covered? `--at 12.5,13` gives a larger look at exact seconds.
5. **Render.**
   ```bash
   node $SKILL/scripts/quiz.mjs render content.json --out guess-the-capital.mp4
   ```
   It also writes a cover picture (`…-cover.jpg`) and checks the finished file; if its last line says `LOOK AT THIS`, fix that and render again.
6. **Deliver** the MP4 and the cover. Say what's in it (how many questions, how long), name any answer you couldn't verify, and mention that you can't hear the sound, so they should play it once. Keep `content.json`: a change or a next episode is a small edit.

The first run installs one drawing library from npm (and ffmpeg, if the machine has none) into `~/.cache/quiz-video`. Needs Node 18 or newer.

## Pick the question type

| They want | `kind` | Layout |
|---|---|---|
| Guess the country, animal, brand of fruit… by missing letters | `letters` | list |
| Jumbled letters | `scramble` | list |
| Guess the movie, song, food, phrase from emojis | `emoji` | list |
| Guess the flag | `flag` | list |
| Maths, capitals, "what comes next", short GK | `text` | list |
| GK or school quiz with options | `choice` | stage |
| Myth or fact | `truefalse` | stage |
| Guess the shadow, zoomed-in photo, hidden picture | `picture` | stage |
| Find the different emoji | `oddone` | stage |
| Riddles, who am I, guess the person or place from clues | `clues` | stage |

*list*: the prompt sits on top and answers fill a numbered list, which suits 8 to 10 quick items. *stage*: one question fills the screen, which suits 5 to 7 longer ones. The layout is chosen for you. Kinds can be mixed in one video by giving questions their own `kind`; that uses the stage.

## Defaults

- 10 questions in a list, 6 on the stage; easy first, the last one hardest. This lands at 40 to 55 seconds, and short feeds reward watching to the end, so go past 60 only when asked.
- English only: title, questions, answers, labels, closing lines and voice, even when the request is written in another language or the topic is local. Use another language only when the person names it for that video (the engine can: `labels`, `intro.hook` and `outro` then need translating too, and fonts for other scripts are fetched by themselves).
- No voice, just music and effects, like most of these reels. With a voice: `python3 $SKILL/scripts/voice.py content.json`, then `"voice": true`, then preview again, because questions grow to fit the speech. It uses Microsoft Edge's online voices; the person's own recordings under the same file names are better for a channel that earns money.
- Theme and background icons that fit the topic, and a different `theme` from their last video unless it's a series, which should look the same each time.
- Thin outlines. `outline` can thicken them, but heavy strokes were tried and looked clumsy.
- No @name, credit or watermark on screen. The `handle` field is there only for when someone asks for their page name in the video; leave it out otherwise, never invent one, and don't offer it.
- A `bonus` question that is never answered on screen is a good reason to comment. Offer it for `letters`, `scramble`, `emoji`, `flag` and `text`, and tell the person its answer.

## Things to steer away from

- Film stills, company logos, album art, characters and photos of real people belong to someone. Make the puzzle from emojis, letters or clues instead; when the person supplies such pictures themselves, use them and mention the risk once.
- A question a viewer can't finish reading. If the check asks for more time, shorten the question before adding seconds.
- Editing the engine for one video. Nearly everything is a field in `content.json`; if a request truly needs new drawing code, copy the skill's `engine/` and `scripts/` into the project folder and change the copy.
