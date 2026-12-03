/**
 * The environment E1 files in the repo are the pack's files, unchanged: checks each against the pack's checksums.
 * The runtime plate lives in public/art/trial/environment-e1, everything else in art/trial/environment-e1/pack.
 *
 *   node art/trial/environment-e1/verify.cjs
 */
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const pack = path.join(__dirname, "pack"), pub = path.join(__dirname, "../../../public/art/trial/environment-e1");
const where = (f) => (f.startsWith("runtime/") ? path.join(pub, path.basename(f)) : path.join(pack, f));
let ok = 0, bad = 0, absent = 0;
for (const line of fs.readFileSync(path.join(pack, "checksums.sha256"), "utf8").trim().split("\n")) {
  const [sum, f] = line.trim().split(/\s+/), p = where(f.replace(/^\.\//, ""));
  if (!fs.existsSync(p)) { absent++; console.log(`ABSENT ${f}`); continue; }
  const got = crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
  if (got === sum) ok++; else { bad++; console.log(`DIFFERS ${f}`); }
}
console.log(`${ok} files match the pack, ${bad} differ, ${absent} absent`);
process.exit(bad || absent ? 1 : 0);
