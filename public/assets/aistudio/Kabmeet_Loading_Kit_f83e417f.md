Kabmeet design kit

# Loading that says we are still here

Seven loaders drawn from the live-session world: a broadcast beacon, a thread that reaches the room, signal bars, a lens. They use the IndabaX and KAB AI colors and change what they say as the wait gets longer.

## Try it on a bad network

Pick a connection and press Run. Watch what appears, and when. On a fast load, nothing flashes at all.

0.0 s

Press Run to open the Discover page on the chosen connection.

- Beacon
- Slow notice
- Data saver offer

LIVE**Intro to machine learning with Python**IndabaX community · 128 watching

LIVE**Git workshop for beginners**KAB AI · 54 watching

16:00**Cloud basics with AWS**AWS Cloud Club · starts today

## The seven loaders

Each one belongs to a single moment, so people learn what it means without reading.

Whole page or route

### Beacon

A live broadcast sending its signal. Green rings go out, a small yellow dot circles once per few seconds. The main Kabmeet loader.

Entering a session

### Thread

A yellow dot travels from you to the room and the room lights up when it arrives. It shows direction, so a slow join still feels like progress.

Clicking a button

### Pill pulse

Click the button. It turns deep green, a ping beats beside the label, and a scan line crosses the bottom edge. The button blocks double clicks while it works.

Strong

Weak

Reconnecting

Inside rooms and streams

### Signal bars

Sits in the room header. The bars climb while Kabmeet reconnects, and the word under them says what is happening, so color is never the only clue.

HomeDiscoverCommunities

Moving between pages

### Top thread

A thin green bar with a yellow head under the header, like the amber line on the KAB AI site. The old page stays visible, so nothing goes blank.

Discover and community cards

### Green shimmer

A placeholder with the exact shape of a session card and a soft green sweep. Used for lists, where the layout is known in advance.

Sending to chat

Chat and stickers

### Hop dots

Three dots hop inside a message bubble. A small, quiet loader for the busiest part of a live session, so it never covers the video.

Starting your camera

Camera, mic and screen share

### Lens

A ring sweeps around an opening iris. It appears while the browser asks for the camera or the screen, which can take a few seconds.

## When each one appears

Loading feedback follows the length of the wait. Response-time research from Nielsen Norman Group puts the limits at about 0.1 s, 1 s and 10 s, and Kabmeet's thresholds below are built on that.

| Wait | What the person sees | Words on screen |
| --- | --- | --- |
| Under 0.4 s | Nothing. The result is the feedback. | None |
| 0.4 to 3 s | The right loader for the moment (Beacon, Thread, Pill pulse, Shimmer) | None |
| 3 to 8 s | Same loader plus a plain notice | "Your connection is slow. Still trying." |
| 8 to 20 s | An offer to save data, while loading continues | "Switch to audio only to use less data." |
| Over 20 s | Stops. Shows a retry button and keeps what was already on the page. | "We could not reach Kabmeet. Check your connection and try again." |
| Offline | A banner with the Signal bars, never a grey screen | "You are offline. Chat messages will send when you are back." |

Signal Green, rings and fills Indaba Deep Green, busy button Sun Yellow, the moving dot Amber Gold, weak signal Night Forest, stage

Chrome and Edge can report connection quality through the Network Information API, but Firefox and Safari do not, so Kabmeet measures its own wait times and treats that API only as an extra hint.

## Paste-in code

Give both snippets to Copilot, or add the prompt at the bottom to your master prompt.

### Beacon, CSS and SVG

```
<svg class="beacon" viewBox="0 0 120 120" role="img" aria-label="Loading">
  <circle class="ring" cx="60" cy="60" r="50"/>
  <circle class="ring" cx="60" cy="60" r="50"/>
  <circle class="ring" cx="60" cy="60" r="50"/>
  <circle class="core" cx="60" cy="60" r="9"/>
  <g class="orbit"><circle class="sun" cx="60" cy="16" r="4.5"/></g>
</svg>

.beacon .ring{fill:none;stroke:var(--signal-green);stroke-width:3;
  transform-box:view-box;transform-origin:60px 60px;
  animation:ring 2.4s ease-out infinite;opacity:0}
.beacon .ring:nth-of-type(2){animation-delay:.8s}
.beacon .ring:nth-of-type(3){animation-delay:1.6s}
.beacon .core{fill:var(--signal-green)}
.beacon .sun{fill:var(--sun-yellow)}
.beacon .orbit{transform-box:view-box;transform-origin:60px 60px;animation:spin 3.2s linear infinite}
@keyframes ring{0%{transform:scale(.25);opacity:.95}100%{transform:scale(1);opacity:0}}
@keyframes spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important}}
```

### Stage hook for slow waits

```
// 0 = nothing, 1 = loader, 2 = slow notice, 3 = offer audio only, 4 = timeout
export function useLoadingStage(isLoading: boolean) {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    if (!isLoading) { setStage(0); return; }
    const timers = [400, 3000, 8000, 20000].map((ms, i) =>
      setTimeout(() => setStage(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, [isLoading]);
  return stage;
}
```

### Prompt to add to the Copilot master prompt

```
LOADING AND SLOW NETWORKS
Build a small loading kit in apps/web/src/components/ui/loaders using the Kabmeet tokens only (no hard-coded hex). Create seven components: Beacon (page and route loads), Thread (entering a session), PillPulse (button busy state), SignalBars (strong, weak, reconnecting, with a text label), TopThread (thin bar under the header on route change), CardShimmer (skeleton with the exact shape of a session card), HopDots (chat sending), and Lens (camera or screen-share starting). Each must be an inline SVG or pure CSS, respect prefers-reduced-motion, and have an aria-label or role="status".
Add a useLoadingStage(isLoading) hook: show nothing for the first 400 ms, then the loader, at 3 s add the line "Your connection is slow. Still trying.", at 8 s offer "Switch to audio only to use less data" which turns on Data saver mode, and at 20 s stop and show a Try again button while keeping the content already on the page. When offline, show a banner with SignalBars and the line "You are offline. Chat messages will send when you are back." Never rely on color alone; always pair it with a word or an icon. Measure real wait times yourself, and use navigator.connection only as an optional hint because Firefox and Safari do not support it. Button busy states must block double clicks. Chat and stickers must keep working when video is slow.
```