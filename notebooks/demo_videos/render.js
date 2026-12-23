// Record one demo page as an MP4: open it in headless Chrome, jump to each frame, pipe screenshots to ffmpeg.
//   npm install puppeteer-core            (once, anywhere; or set NODE_PATH to a folder that has it)
//   node render.js 02_a2ui_basics.html 02_a2ui_basics.mp4
// Needs Chrome (set CHROME if it lives somewhere else) and ffmpeg on the PATH.
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const puppeteer = require("puppeteer-core");

const [page_, out, fps = "30"] = process.argv.slice(2);
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--hide-scrollbars"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  page.on("pageerror", (e) => console.error("page error:", e.message));
  await page.goto(pathToFileURL(path.resolve(page_)).href + "?render");
  await page.waitForFunction("window.DURATION");
  await page.evaluate(() => document.fonts.ready);
  const frames = Math.round((await page.evaluate("window.DURATION")) * Number(fps));

  const ffmpeg = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", fps, "-c:v", "mjpeg",
    "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium", "-movflags", "+faststart", out],
    { stdio: ["pipe", "inherit", "inherit"] });

  for (let i = 0; i < frames; i++) {
    await page.evaluate((t) => window.__seek(t), i / Number(fps));
    const shot = await page.screenshot({ type: "jpeg", quality: 92 });
    if (!ffmpeg.stdin.write(shot)) await once(ffmpeg.stdin, "drain");
    if (i % 150 === 0) console.log(`frame ${i}/${frames}`);
  }
  ffmpeg.stdin.end();
  await once(ffmpeg, "close");
  await browser.close();
  console.log("wrote", out);
})();
