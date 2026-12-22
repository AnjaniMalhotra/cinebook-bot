# Beyond the Chat Box: AG-UI & A2UI (presentation)

An interactive, 23-slide presentation that explains AG-UI and A2UI. It covers what each protocol is, how they
differ, a side-by-side demo (plain chat vs + AG-UI vs + AG-UI + A2UI), and the architecture step by step. It ends
with the CineBook booking assistant as the worked example.

**▶ Live: https://anjanimalhotra.github.io/cinebook-bot/presentation/**

Three static files, no build step: `index.html`, `style.css`, `deck.js`.

## Open it locally

```bash
cd presentation
python3 -m http.server 8090   # open http://127.0.0.1:8090
```

| Key | Does |
|---|---|
| `→` `←` (or Space, PageUp/PageDown) | next / previous slide |
| `O` | all slides |
| `T` | light / dark theme |
| `F` | full screen |

## Host it on GitHub Pages

This repository already serves it from the `main` branch at https://anjanimalhotra.github.io/cinebook-bot/presentation/.
Every push to `main` updates it within a minute or two. To host your own copy (a fork):

1. **Settings → Pages → Build and deployment**: Source *Deploy from a branch*, Branch `main`, folder `/ (root)`.
2. After a minute it's live at `https://<your-user>.github.io/<repo-name>/presentation/`.

## Edit it

- Slide text lives in `index.html`, one `<section class="slide">` per slide.
- Colours and themes are CSS variables at the top of `style.css` (`--ag` is AG-UI, `--a2` is A2UI).
- The demos, the architecture walkthroughs and the navigation are in `deck.js`.
