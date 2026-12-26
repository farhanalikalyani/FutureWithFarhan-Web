// Run after "expo export -p web":  node scripts/finish-web-build.mjs [dist]
// Makes the browser fetch the app before the fonts. Text shows in a system font
// until the fonts arrive, so a slow phone shows the page sooner. The site also
// works without this step, only slower on a first visit.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2] || "dist";
let done = 0;
for (const name of readdirSync(dir, { recursive: true })) {
  if (!String(name).endsWith(".html")) continue;
  const file = join(dir, String(name));
  const html = readFileSync(file, "utf8");
  if (html.includes('as="script"')) continue; // already done
  const app = html.match(/<script src="([^"]+\/_expo\/static\/js\/web\/index-[0-9a-f]+\.js)"/);
  if (!app) continue;
  const next = html
    .replace(/(<link rel="preload" href="[^"]+" as="font" crossorigin=")(" ?\/>)/g, '$1" fetchpriority="low$2')
    .replace(/<meta name="viewport"/, `<link rel="preload" href="${app[1]}" as="script" fetchpriority="high"/><meta name="viewport"`);
  writeFileSync(file, next);
  done += 1;
}
if (!done) { console.error("No pages changed in " + dir); process.exit(1); }
console.log(`App first, fonts second: ${done} pages`);
