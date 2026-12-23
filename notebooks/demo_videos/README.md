# Demo videos: the notebooks, animated

Short silent videos (1920×1080) to play in class before or after each notebook. Each one follows its notebook
cell by cell, on a white screen: the agent on the left, the app on the right, the JSON messages flying between them.

| Video | Shows | Length |
|---|---|---|
| `01_agui_basics.mp4` | AG-UI: events as small JSON objects, SSE, `RunAgentInput`, a real run event by event, state, threads | 1:47 |
| `02_a2ui_basics.mp4` | A2UI: catalog → surface → parts → `@path` → data model → one-value update → replace by id → two-way binding → action → safety | 1:56 |
| `03_weather_app.mp4` | The weather app: FastAPI starts, the page POSTs, Gemini calls the tool, the card travels as JSON in a `STATE_DELTA`, the page draws it, a click goes back, the card updates | 1:31 |

## The files

| File | What it is |
|---|---|
| `NN_*.html` | the video itself, as an animated web page: open it in a browser to watch it live (click to replay) |
| `engine.js`, `engine.css` | the shared timeline helpers and the look (show, hide, packets, flying chips, the mouse pointer) |
| `render.js` | records a page as an MP4: headless Chrome steps through every frame, ffmpeg encodes it |

## Change a video

Edit the `.html` (each scene is a block with its start and end time in seconds), check it in the browser, then
record it again:

```bash
cd notebooks/demo_videos
npm install puppeteer-core          # once
node render.js 02_a2ui_basics.html 02_a2ui_basics.mp4
```

`render.js` needs Google Chrome (set `CHROME=/path/to/chrome` if it isn't in the default Windows place) and
`ffmpeg` on the PATH. A video takes a few minutes to record (30 frames a second).
