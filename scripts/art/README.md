# The drawing kit

One cast, one style, drawn with code: every helper returns a piece of SVG as text, and you join the pieces.

```js
import { begin, crane, fx, inked, sticker, things, tidy } from './kit.mjs';

begin('my-picture'); // first, for every new picture: keeps the names inside it unique
const art =
  crane({ x: 120, y: 150, mood: 'happy', head: { tilt: -6 }, right: { to: [92, -18], via: [96, 40], hand: 'wave', mirror: true } }) +
  things.mug({ x: 40, y: 200, size: 0.5, mood: 'glad' }) + fx.spark({ x: 220, y: 40 });
const svg = sticker(art);        // 256 x 256: shadow, white paper edge, strong outline
const loop = inked(art);         // the same without paper edge, for moving pictures and emotes: put it in your own <svg>, then tidy(svg)
```

**Characters**, all with `x, y, size, tilt, flip`; 0,0 is the neck (duck and bug: the middle). About 230 high at size 1.
- `crane({ mood, head: { tilt, x, y }, body: bust|small|none, legs: stand|sit|jump|run, left, right, print })`. Moods: `MOODS` in `crane.mjs`; every part can be set alone
  (`eyes, look, brows, beak, crown, fx, wear: ['shades'|'glasses'|'band'|'phones']`). `craneHead()` is the head alone, 0,0 is its middle.
- `bit({ face, antenna, left, right })` faces: `SCREENS`. `duck({ mood })`. `bug({ mood, legs })`. `goat({ mood, medal })`. `hood({ eyes })`.
- Arms: `{ to: [x, y] wrist, via: [x, y] elbow, hand, turn, mirror }`. Crane hands: open, wave, flat, fist, thumb, point, grip, mitt, peace.
  An arm lies in front of everything; `over: 'body'` puts it behind the head, `behind: true` behind the body.
- `things.*` (laptop, server, padlock, mug, clock ...): with `mood` they have a face (`THING_MOODS`), without it they are props. Hats sit on the head at about `y: -48` of its middle.
- `fx.*`: spark, heart, question, exclaim, anger, steam, flame, smoke, zzz, dizzy, confetti, rays, bubble, thought, board ...

**To move single parts**, use `craneParts`, `headParts`, `bitParts`, `duckParts`, `bugParts`, `goatParts`, `hoodParts`: the same options, but you get the named parts in drawing order.
Wrap a part in your own `<g>` and turn it around its joint: head 0,0 (the neck), shoulders -42,32 and 42,32.

**Style**: outline `C.ink`, 5 wide, round; two tones and one light, light from the upper left; colours from `C`. Shaded shape: `solid(d, colour, shading, { shade })`; plain: `shape`; no outline: `flat`; line: `line`, `tube`.
Letters: `words('IT WORKS', { x, y, h })` draws shapes, never `<text>`. A letter is missing? Add it in `letters.py` and run that once.
Tilt heads, let one arm swing, keep the face big. Look at 72 px before you call it finished.
