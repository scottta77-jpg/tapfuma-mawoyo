import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE_PATH = path.resolve(__dirname, "og-template.html");
const OUTPUT_PATH = path.resolve(__dirname, "..", "public", "assets", "og-preview.png");

function resolveHeadlessBrowserBinary() {
  try {
    const defaultExec = puppeteer.executablePath();
    if (typeof defaultExec === "string" && defaultExec && fs.existsSync(defaultExec)) {
      return defaultExec;
    }
  } catch {
    // Fall back to local Puppeteer cache discovery below.
  }

  const cacheRoot = path.join(os.homedir(), ".cache", "puppeteer", "chrome");
  if (fs.existsSync(cacheRoot)) {
    const versions = fs.readdirSync(cacheRoot).sort().reverse();
    for (const ver of versions) {
      const candidate = path.join(
        cacheRoot,
        ver,
        "chrome-mac-arm64",
        "Google Chrome for Testing.app",
        "Contents",
        "MacOS",
        "Google Chrome for Testing"
      );
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

async function generateOgPreview() {
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });

  const executablePath = resolveHeadlessBrowserBinary();
  const browser = await puppeteer.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--allow-file-access-from-files"],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({
      width: 1200,
      height: 630,
      deviceScaleFactor: 2,
    });

    await page.goto(pathToFileURL(TEMPLATE_PATH).href, {
      waitUntil: "networkidle0",
    });

    await page.evaluate(async () => {
      const imgs = [...document.querySelectorAll("img")];
      await Promise.all(
        imgs.map(async (img) => {
          if (!img.complete) {
            await new Promise((resolve, reject) => {
              img.addEventListener("load", resolve, { once: true });
              img.addEventListener("error", reject, { once: true });
            });
          }
          if (img.decode) await img.decode().catch(() => {});
        })
      );
    });

    await page.screenshot({
      path: OUTPUT_PATH,
      type: "png",
      clip: { x: 0, y: 0, width: 1200, height: 630 },
    });

    const stats = fs.statSync(OUTPUT_PATH);
    console.log(`Generated ${OUTPUT_PATH} (${(stats.size / 1024).toFixed(1)} KB)`);
  } finally {
    await browser.close();
  }
}

generateOgPreview().catch((err) => {
  console.error(err);
  process.exit(1);
});
