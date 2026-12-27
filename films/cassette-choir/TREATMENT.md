# Cassette Choir: treatment

Vertical 1080x1920, 60 fps, 36 s, loops. Music and sound effects, no voice, no page name on screen. English lettering only on the machine and the cassette.

## Look (from the user's five references; grammar only)

Learn: one flat background colour; one big object in isometric view; thin even outlines (2.6 px at 1080 wide); two or three flat tones per object, taken from the background's own hue; one hard shadow; small round characters who own the one contrasting colour; squash and stretch on almost every move; one simple idea per film; the picture locked to the music.
Don't take: the hamsters, the bunny, the dolphin, the objects, the music, any shot.

Ours: white and blue ghost flames in purple capes on a chunky cassette recorder. Every button turns the whole world a new flat colour (pink PLAY, yellow FAST-FORWARD, teal STOP, orange REWIND, pale lilac PAUSE, red for trouble) and hangs its own giant symbol in the sky.

## Three structures

1. **One take, one button at a time.** The choir is on the tape. Each key that is stamped on changes the tape, so it changes the choir.
2. **The recording session.** The choir makes the tape, take after take, each spoiled by one singer. The last take is the good one.
3. **Side A, side B.** The same song twice: neat on side A, wild on side B, with the cassette flip as the turn.

**Chosen: 1.** Every gag reads with the sound off, the machine explains the rules by itself, and it holds in one frame. Pulling the tape out and winding it back with a pencil gives it a real turn.

## Logline and arc

Skip, the smallest job in the choir, works the buttons. Showing off, Skip blows out a friend's flame, panics, and breaks the tape. Skip winds the friends back by hand, and the friend whose flame went out lifts Skip up to sing the last note.

Set-up: what each button does. Turn: the silence, and Bo's flame going out. Ending: the top note on Bo's flame, the tape runs out, everyone falls asleep, and Skip falls back in from the top (first frame again).

## The native move: the choir is the tape

One curve, p(t), is the position on the tape (`engine/timeline.js`). The choir's pose, the size of their flames and the music are all read at p(t): at 2x they are high, thin and tall; as STOP is pushed down slowly they sink low, wide and sleepy; on REWIND they run backwards; on PAUSE they are truly frozen. Skip lives in normal time.

## Cast

Ghost flames (`engine/spirit.js`, kind `wisp`). The flame is the voice: it rises on a note, drops when they sleep, and can be blown out.

| Ghost | Part | Reads by |
|---|---|---|
| Skip | the button ghost | alone on the keys, never still |
| Pip | soprano | the smallest, first on the wire |
| Moss | alto | smiling eyes when singing |
| Dewey | tenor | black sunglasses |
| Bo | bass | the biggest, sleepy eyelids |

Rounds 1 to 3 of the cast (frogs; birds, buns, penguins; animals and monsters) were turned down. The user sent two pictures of flame-headed caped characters as a guide and chose "Ghost flames" from round 4. The pictures guided the ingredients only (flame head, glowing eyes, cape, belt); shapes, faces, colours and details are our own.

## Shots and beats (120 BPM, one bar = 2 s)

| Time | What happens | Camera | Why |
|---|---|---|---|
| 0-1.5 | The choir sleeps. Skip drops in and stamps on PLAY; the flames wake | wide, still, jolt | the whole toy at once |
| 1.5-6 | Voices join one by one: Pip, Moss, Dewey, Bo | close, gliding down the handle, one stop per voice | meet each singer |
| 6-8 | Everyone together | pull back to wide | the full sound gets the full picture |
| 8-11 | FAST-FORWARD: tall, thin, chipmunk voices | wide, shaking on the beat | speed |
| 11-14 | Skip leans on STOP and it sinks slowly; the choir melts | slow push with a growing tilt | the world runs down |
| 14-16 | REWIND: flames and capes blown sideways | whip back to wide | a slap after the slow |
| 16-17 | PAUSE on the loudest chord. Silence. Skip looks at us | dead still | first silence |
| 17-19.6 | Skip floats over, pokes Bo twice, blows. Bo's flame goes out | push in to the two of them | the joke, then the "uh-oh" |
| 19.6-21 | Panic on the keys | whip pan down, close on the keys | too fast to fix |
| 21-23.6 | The tape bursts out and ties everyone up. Silence, four blinks | snap back, wider than the start | second silence |
| 23.6-26 | A pencil. Skip winds the tape back, faster and faster | push to the reel, then ease back | careful work in close-up |
| 26-30 | PLAY: Bo relights, last chorus, colours change on the beat | wide, bouncing | payoff |
| 30-34 | Skip lands on Bo's flame and is lifted for the top note | rises with Skip (signature shot) | the small one ends up on top |
| 34-36 | CLACK, the tape ends. Flames drop one by one. Skip hangs, falls, bounces off Bo and out of frame. Snoring | drops back to the first frame | loop |

## Score and sound

A minor, Am F C E7, turning to A major on the last note. Each voice is one synthesised ghost singer (woo, oo, doo, wah, bom); finger snaps, then kick, clap, shaker, bass and electric piano; organ, bells and doubled voices in the last chorus. The song is rendered once as a "tape" and then played back through p(t), so the speed-up, the slow-down and the reverse are real.

| Section | Bed | Main sounds | Music |
|---|---|---|---|
| 0-2 | quiet room | falling whistle, key stomp, flames catching, four little wake-up yips | finger snaps |
| 2-8 | motor hum, tape hiss | hop | one voice per second, then the band |
| 8-16 | motor hum | key stomps, tape whirr, giggle, straining and creaks | tape at 2x, sinking, backwards |
| 16-20 | nothing | "hm?", float, two boops, breath in, blow, flame snuffed, "uh-oh" | silence |
| 20-23.6 | nothing | stomps, burst, flapping tape, wraps, snap, four blinks | cut off |
| 23.6-26 | nothing | pencil ting, ratchet speeding up, tape slurp, cassette click, leap | none |
| 26-34 | motor hum | flame roar, boing | the last chorus |
| 34-36 | quiet room | clack, four puffs, drop, boing, slide up, snore | none |

## Checks for the look

Characters readable at phone size; the only blue on screen is the ghosts; thin outlines at one weight; nothing important in the top 220 px or the bottom 340 px, where the app puts its buttons.
