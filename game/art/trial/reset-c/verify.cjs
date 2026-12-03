/**
 * Reset C files in the repo are the pack's files, unchanged: checks each against the pack's own checksums.sha256.
 * Runtime copies live in public/art/trial/reset-c (plates and character atlases), sources here.
 *
 *   node art/trial/reset-c/verify.cjs
 */
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const here = __dirname, pub = path.join(here, "../../../public/art/trial/reset-c");
const where = (f) => {
  if (/^arena\/arena-\dx\.png$/.test(f)) return path.join(pub, path.basename(f));
  if (/^characters\/(hero|diep)-b\.(png|json)$/.test(f)) return path.join(pub, path.basename(f));
  return path.join(here, f);
};
let ok = 0, bad = 0, absent = 0;
for (const line of fs.readFileSync(path.join(here, "checksums.sha256"), "utf8").trim().split("\n")) {
  const [sum, f] = line.split(/\s+/), p = where(f);
  if (!fs.existsSync(p)) { absent++; continue; } // left in the pack: previews, split plates, reference images
  const got = crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
  if (got === sum) ok++; else { bad++; console.log(`DIFFERS ${f} (${path.relative(process.cwd(), p)})`); }
}
console.log(`${ok} files match the pack, ${bad} differ, ${absent} left in the pack`);
process.exit(bad ? 1 : 0);
