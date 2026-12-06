// Generates hero.json, diep.json, mocgiac.json from the real code modules (bundled: codemods.mjs) + the runtime probe.
// Usage: node gen.mjs <runtime.json> <outdir> <gitSha> <codemods.mjs>
import fs from "fs";
const [, , runtimePath, outDir, sha, codemods] = process.argv;
const M = await import(new URL(codemods, "file://" + process.cwd() + "/").href);

const R = JSON.parse(fs.readFileSync(runtimePath, "utf8"));
const { PC, diepClips, T, MOC_GIAC, SPAR_DIEP, DIEP } = M;
const KITS = ["prologue", "kiem", "anh", "linh", "co"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-/;
const sum = (fr) => fr.reduce((s, f) => s + f.ms, 0);
const clipOut = (c, extra = {}) => ({
  name: c.name, loop: !!c.loop, priority: c.priority, totalMs: sum(c.frames),
  frames: c.frames.map((f) => ({ key: f.key, ms: f.ms, ...(f.tag ? { tag: f.tag } : {}), ...(f.event ? { event: f.event } : {}) })),
  ...extra,
});
const derivedFrom = (files) => ({
  gitCommit: sha, branch: "art/claude-production-pipeline",
  note: "game/ source identical to e061704 (5461191 touched docs only)",
  files: files.map((f) => `game/src/${f}`),
  runtime: { build: "cd game && npm run build && npx vite preview --port 4190 --strictPort", url: "http://localhost:4190/?quick=1&stage=ch1-boss-mocGiac&zoom=1&kit=<kit>", renderer: R.kiem.renderer === 2 ? "WEBGL" : String(R.kiem.renderer), phaser: "4.2.1" },
  generatedOn: "2026-12-03",
});

/* ================================================================ HERO */
// Which PC clips each kit can reach (player.ts: update/present/receive/startAttack; clips.ts lightClip)
const ALL = ["idle", "blink", "run", "runStart", "skid", "stop", "takeoff", "rise", "apex", "fall", "land", "charge", "heavy", "dodge", "heal", "hurt", "death"];
const GUARD = ["guard", "parry", "block", "unguard"];
const REACH = {
  prologue: [...ALL, ...GUARD, "air", "light1", "light2", "light3"],
  kiem: [...ALL, ...GUARD, "air", "light1", "light2", "light3", "riposte", "phaThe"],
  anh: [...ALL, ...GUARD, "air", "anh1", "anh2", "anh3", "anhKich"],
  linh: [...ALL, ...GUARD, "air", "linh1", "linh2", "linh3", "phong", "summon"],
  co: [...ALL, "shoot", "setTrap"],
};
const heroClips = {};
for (const [k, v] of Object.entries(PC)) {
  if (Array.isArray(v)) v.forEach((c) => (heroClips[c.name] = c)); else heroClips[v.name] = v;
}
const PCKEY = { light1: "light[0]", light2: "light[1]", light3: "light[2]", anh1: "lightAnh[0]", anh2: "lightAnh[1]", anh3: "lightAnh[2]", linh1: "lightLinh[0]", linh2: "lightLinh[1]", linh3: "lightLinh[2]" };
const TRIGGER = {
  idle: "state move, grounded, no input (loop)", blink: "idle every 2.5-5.5 s", run: "grounded move; timeScale = clamp(speed/96, 0.45, 1.25)",
  runStart: "first frame of moving from idle/blink/stop/land", skid: "input against velocity > 50 px/s (plays flipped by velocity, not facing)",
  stop: "release after run", takeoff: "< 80 ms after jump", rise: "vy < -110", apex: "-110 <= vy < 110", fall: "vy >= 110", land: "130 ms after a landing faster than 160 px/s",
  light1: "J grounded (prologue/kiem string)", light2: "queued J", light3: "queued J (overhead)", anh1: "J grounded (anh)", anh2: "queued J", anh3: "queued J",
  linh1: "J grounded (linh)", linh2: "queued J", linh3: "queued J", air: "J airborne, once per jump (not co)", charge: "K held (loop)", heavy: "K released (levels 0-2; linh Tra No uses the same clip; co stock bash)",
  riposte: "J within 650 ms of a parry (kiem classKit)", phaThe: "K from held guard with 2 The (kiem)", anhKich: "J during dodge with 1 Anh (anh)",
  phong: "J from held ward (linh)", summon: "K from held ward (linh); state lasts LINH.mocCast=260 ms", shoot: "J (co): one bolt; replayed per Nỏ Ba bolt", setTrap: "I (co): kneel and set a trap",
  dodge: "L / dodge", guard: "I (parry window opens)", parry: "successful parry / ward / blocked-hit brace", block: "I held past the parry window (loop)", unguard: "I released from block",
  heal: "Q herb/antidote", hurt: "hit taken; also the net snare (state 'snared')", death: "hp 0",
};
const heroKeys = {};
for (const [cn, c] of Object.entries(heroClips))
  c.frames.forEach((f, i) => {
    (heroKeys[f.key] ??= { clips: [] }).clips.push({ clip: cn, index: i, ms: f.ms, ...(f.tag ? { tag: f.tag } : {}), ...(f.event ? { event: f.event } : {}) });
  });
const pKeys = Object.keys(R.kiem.info).filter((k) => k.startsWith("p_") && !k.endsWith("_ol")).sort();
const missingInClips = pKeys.filter((k) => !heroKeys[k]);
const clipKeysNotRegistered = Object.keys(heroKeys).filter((k) => !pKeys.includes(k));
for (const k of pKeys) {
  const e = heroKeys[k] ?? { clips: [] };
  const hs = KITS.map((kit) => R[kit].info[k].sha256);
  e.usedByKits = KITS.filter((kit) => e.clips.some((c) => REACH[kit].includes(c.clip)));
  e.weaponVarying = new Set(hs).size > 1;
  e.distinctGeneratedDrawings = new Set(hs).size;
  e.generated = Object.fromEntries(KITS.map((kit) => [kit, { sha256: R[kit].info[k].sha256, bbox: R[kit].info[k].bbox, opaquePx: R[kit].info[k].opaque }]));
  heroKeys[k] = e;
}
// attack geometry: Player.currentHit (player.ts). Body 10x44 at (31,28) in the cell: left 31, right 41, top 28, feet 72.
const BODY = { x: 31, y: 28, w: 10, h: 44 };
const melee = (def, kit, kind = "ground") => {
  const k = T.KITS[kit];
  const noDelta = kind === "blink" || kind === "phong";
  const reach = def.reach + (noDelta ? 0 : k.reachDelta);
  let rect;
  if (kind === "blink") rect = [BODY.x - 30, BODY.y + 8, reach, Math.max(def.height, BODY.h - 10)];
  else if (kind === "air") rect = [BODY.x + BODY.w, BODY.y + 8, reach, BODY.h + 4];
  else if (kind === "phong") rect = [BODY.x + BODY.w, BODY.y - 4, reach, BODY.h + 4];
  else rect = [BODY.x + BODY.w, BODY.y + 8, reach, Math.max(def.height, BODY.h - 10)];
  return {
    startupMs: def.startup, activeMs: def.active, recoveryMs: def.recovery, totalMs: def.startup + def.active + def.recovery,
    damage: def.damage, stamina: def.stamina, guardBreak: def.guardBreak, lunge: def.lunge, ...(def.poise != null ? { poise: def.poise } : {}),
    baseReach: def.reach, reachDelta: noDelta ? 0 : k.reachDelta, effectiveReach: reach, defHeight: def.height,
    hitRectCellFacingRight: rect,
    hitRectFeetRelative: { fromBodyFront: kind === "blink" ? "x from body.left-30, along the dash path" : 0, width: reach, topAboveFeet: 72 - rect[1], bottomAboveFeet: 72 - (rect[1] + rect[3]) },
  };
};
const attacksFor = (kit) => {
  const a = {};
  const str = kit === "anh" ? T.LIGHT_ANH : kit === "linh" ? T.LIGHT_LINH : T.LIGHT;
  if (kit !== "co") { str.forEach((d) => (a[d.name] = { clip: d.name, ...melee(d, kit) })); a.air = { clip: "air", ...melee(T.AIR_SLASH, kit, "air") }; }
  a.heavy = { clip: "heavy", ...melee(T.HEAVY.def, kit), damageByLevel: T.HEAVY.damage, staminaByLevel: T.HEAVY.stamina, chargeLevelMs: T.HEAVY.levelTimes };
  if (kit === "kiem") { a.riposte = { clip: "riposte", ...melee(T.RIPOSTE, kit) }; a.phaThe = { clip: "phaThe", ...melee(T.PHA_THE, kit) }; }
  if (kit === "anh") a.blink = { clip: "anhKich", ...melee(T.ANH.blink, kit, "blink"), dashSpeed: T.ANH.blinkSpeed };
  if (kit === "linh") a.phong = { clip: "phong", ...melee(T.LINH.phong, kit, "phong"), fx: "gust0/gust1 spawned at cell (66,50) facing right, tweened to +110 px" };
  for (const v of Object.values(a)) {
    const c = heroClips[v.clip];
    v.activeFrames = c.frames.filter((f) => f.tag === "active").map((f) => f.key);
    v.clipFramesTagged = c.frames.map((f) => `${f.key}:${f.ms}${f.tag ? ":" + f.tag : ""}`);
  }
  return a;
};
const kitBlock = {};
for (const kit of KITS) {
  const k = T.KITS[kit];
  kitBlock[kit] = {
    weapon: k.weapon, generatedBladeLengthPx: { knife: 15, sword: 24, twin: 13, staff: 26, crossbow: 12 }[k.weapon],
    parryWindowMs: k.parryWindow, perfectDodgeMs: k.perfectDodge, reachDelta: k.reachDelta, classKit: k.classKit,
    clips: REACH[kit], keysUsed: pKeys.filter((key) => heroKeys[key].usedByKits.includes(kit)),
    attacks: attacksFor(kit),
    ...(kit === "co" ? { ranged: { boltSpawnCellFacingRight: [54, 46], boltSpawnCode: "Stage 'fire': (p.x + f*18, p.y - 30)", trapSpawn: "p.x + f*16 on groundY", bolt: T.CO.bolt, noBa: T.CO.noBa } } : {}),
    runtime: { namedTextures: R[kit].keysAll.filter((x) => !UUID.test(x)).length, allTextures: R[kit].total, heroFrames: pKeys.length, heroOutlines: pKeys.length },
  };
  kitBlock[kit].keysUsedCount = kitBlock[kit].keysUsed.length;
}
const hero = {
  schema: "cuuvuc.art-contract/v1", character: "hero", keyPrefix: "p_",
  derivedFrom: derivedFrom(["art.ts (protagonist, heroPoses, registerHero, rebuildHero, setWeapon)", "clips.ts (PC, lightClip)", "player.ts", "tuning.ts", "outline.ts", "scenes/Boot.ts", "scenes/Stage.ts (setKit/rebuildHero/syncOutline/fire/phongLinh)", "core/artTrial.ts (trialFrame)"]),
  cell: [72, 76],
  anchor: {
    feetRow: 72, centreX: 36,
    meaning: "lowest sole row of the standing figure is y=72; body centred on x=36 (body columns 31..40). Generated frames add their own 1 px coloured outline (Px.outline, neighbour shade x0.42) so opaque bounds reach y=73.",
    worldMapping: "cell row y is drawn at world row (groundY - 72 + y): sprite.y = groundY + 4 (measured 308 with groundY 304); row 72 lands on world row groundY.",
    measured: { idle0OpaqueBBox: R.kiem.info.p_idle0.bbox, standingFigureRows: "hair top y=26 .. sole y=72 = 47 px (49 incl. outline rows 25 and 73)" },
  },
  placement: {
    origin: [0.5, 1], displayOrigin: [36, 76], depth: 10,
    body: { size: [10, 44], offset: [31, 28], cellRect: [31, 28, 41, 72], code: "player.ts: body.setSize(10, 44).setOffset(31, 28)" },
    runtimeSample: R.kiem.player,
  },
  facing: {
    drawn: "right", runtime: "setFlipX(facing < 0); skid flips by velocity (plays still facing the old direction)",
    bodySymmetric: true, note: "body x 31..41 is centred on the cell, so flipping keeps the hurtbox aligned",
  },
  outlineTextures: {
    keys: "<key>_ol for every p_* key (69)", builtBy: ["scenes/Boot.ts buildOutlines(this, 'p_')", "scenes/Stage.ts create: if (rebuildHero(...)) buildOutlines(this, 'p_')"],
    rgba: [8, 10, 14, 235], rule: "4-neighbour ring outside the frame's opaque pixels (alpha > 0)",
    display: "separate Image at depth 9.5 (under the hero at 10), origin (0.5,1), synced each frame by Stage.syncOutline (texture key + '_ol', position, flipX, alpha)",
    authoring: "derived automatically from the frame: do not author _ol keys. An authored frame that keeps a 1 px coloured outline gets this dark ring outside it as well. Opaque pixels must reach no closer than 1 px to the cell edge or the ring is cut.",
  },
  weapons: {
    mechanism: "art.ts setWeapon(w) + rebuildHero(scene, KIT.weapon): every *generated* p_* frame is removed (with its _ol) and redrawn for the kit's weapon. Keys that existed before generation (authored atlas frames, Boot.split) are NOT in generatedHero and are never redrawn.",
    weaponVaryingKeys: pKeys.filter((k) => heroKeys[k].weaponVarying).length,
    weaponInvariantKeys: pKeys.filter((k) => !heroKeys[k].weaponVarying),
    note: "All 69 keys differ per weapon at runtime (pixel SHA-256 over 5 kits): every pose shows the weapon in hand or stowed (sheath/sling/back). p_death3 has 4 distinct drawings: sword and staff blades both run off the 72 px cell and clip identically.",
    productionPathLimitation: "ADR-0011 manifest atlases have no weapon filter: an authored p_* frame replaces that key for ALL five kits. Only the trial path (trial.json frames[key].weapons + trialFrame) is weapon-aware. Shipping per-kit hero art through the production manifest needs a runtime change (lead decision).",
  },
  kits: kitBlock,
  clips: Object.fromEntries(Object.entries(heroClips).map(([n, c]) => [n, clipOut(c, { pcPath: `PC.${PCKEY[n] ?? n}`, trigger: TRIGGER[n], kits: KITS.filter((kit) => REACH[kit].includes(n)) })])),
  keys: heroKeys,
  attackGeometryRules: {
    source: "player.ts currentHit(): the rect exists only while anim.tag === 'active' and the state is in ATTACKING",
    ground: "x = body.right (cell 41) facing right / body.x - reach facing left; y = body.y + 8 (cell 36); w = reach + KIT.reachDelta; h = max(def.height, body.h - 10 = 34). Every def.height is <= 28, so h is always 34 (cell rows 36..69).",
    air: "y = body.y + 8, h = body.h + 4 = 48 (cell rows 36..83: 11 px below the feet)",
    phong: "y = body.y - 4, h = 48 (rows 24..71), w = 110, no reachDelta",
    blink: "x = body.x - 30 facing right (b.right - reach + 30 facing left), w = 70, no reachDelta",
    fx: { slash: "Stage 'swing' event: fx.slash at (p.x + f*4, p.y - 32) = cell (40,44)", afterimage: "dodge/blink 'ghost' events reuse the current p_* texture tinted 0x62d3c3" },
  },
  generatedClipping: Object.fromEntries(KITS.map((kit) => [kit, pKeys.filter((k) => { const b = R[kit].info[k].bbox; return b && (b[0] === 0 || b[1] === 0 || b[2] === 71 || b[3] === 75); })])),
  counts: {
    keys: pKeys.length, outlineKeys: pKeys.length, clips: Object.keys(heroClips).length, keysInNoClip: missingInClips, clipKeysNotGenerated: clipKeysNotRegistered,
    keysPerKit: Object.fromEntries(KITS.map((k) => [k, kitBlock[k].keysUsedCount])), clipsPerKit: Object.fromEntries(KITS.map((k) => [k, REACH[k].length])),
    keysSharedByAllKits: pKeys.filter((k) => heroKeys[k].usedByKits.length === 5),
    keysExclusiveToOneKit: Object.fromEntries(KITS.map((kit) => [kit, pKeys.filter((k) => heroKeys[k].usedByKits.length === 1 && heroKeys[k].usedByKits[0] === kit)])),
    drawingsIfEveryKitAuthoredSeparately: KITS.reduce((s, k) => s + kitBlock[k].keysUsedCount, 0),
  },
};

/* ================================================================ DIỆP */
const dc = diepClips({ thrust: [DIEP.thrust.windup, DIEP.thrust.active, DIEP.thrust.recovery], sweep: [DIEP.sweep.windup, DIEP.sweep.active, DIEP.sweep.recovery] });
const dKeys = Object.keys(R.kiem.info).filter((k) => k.startsWith("d_") && !k.endsWith("_ol")).sort();
const dk = {};
for (const [n, c] of Object.entries(dc)) c.frames.forEach((f, i) => (dk[f.key] ??= { allyClips: [], sparFoe: [] }).allyClips.push({ clip: n, index: i, ms: f.ms, ...(f.tag ? { tag: f.tag } : {}), ...(f.event ? { event: f.event } : {}) }));
const sparUse = (key, use) => (dk[key] ??= { allyClips: [], sparFoe: [] }).sparFoe.push(use);
SPAR_DIEP.frames.idle.forEach((k, i) => sparUse(k, { clip: "idle", index: i, ms: 320 }));
SPAR_DIEP.frames.walk.forEach((k, i) => sparUse(k, { clip: "walk", index: i, ms: 130, ...(i === 0 ? { event: "step" } : {}) }));
sparUse(SPAR_DIEP.frames.hurt, { clip: "hurt", ms: 140 }); sparUse(SPAR_DIEP.frames.stun, { clip: "stun", ms: `held ${SPAR_DIEP.stunMs} (parried ${SPAR_DIEP.parriedStunMs})` });
sparUse(SPAR_DIEP.frames.hurt, { clip: "down", index: 0, ms: 140 }); sparUse(SPAR_DIEP.frames.down, { clip: "down", index: 1, ms: 99999, event: "thud" });
for (const m of SPAR_DIEP.moves) { sparUse(m.frames.tell, { move: m.id, phase: "tell", ms: m.tell }); sparUse(m.frames.active, { move: m.id, phase: "active", ms: m.active }); sparUse(m.frames.recovery, { move: m.id, phase: "recovery", ms: m.recovery }); }
for (const k of dKeys) { dk[k].generated = { sha256: R.kiem.info[k].sha256, bbox: R.kiem.info[k].bbox, opaquePx: R.kiem.info[k].opaque }; dk[k].kitInvariant = KITS.every((kit) => R[kit].info[k].sha256 === R.kiem.info[k].sha256); }
const DB = { x: 43, y: 30, w: 10, h: 46 };
const diep = {
  schema: "cuuvuc.art-contract/v1", character: "diep", keyPrefix: "d_",
  derivedFrom: derivedFrom(["artDiep.ts (diep, diepPoses, registerDiepTextures)", "clips.ts (diepClips)", "ally.ts", "data/ally.ts (DIEP)", "data/foes.ts (SPAR_DIEP)", "foe.ts (Fighter)", "enemies.ts (Enemy)", "outline.ts", "scenes/Boot.ts"]),
  cell: [96, 80],
  anchor: {
    feetRow: 76, centreX: 48,
    meaning: "lowest sole row y=76; body columns 43..52 centred on x=48. Generated frames add a 1 px coloured outline (to y=77).",
    worldMapping: "ally: sprite.y = groundY + 4 (measured 308), row 76 on world groundY",
    measured: { idle0OpaqueBBox: R.kiem.info.d_idle0.bbox, standingFigureRows: "hair top y=28 .. sole y=76 = 49 px (51 incl. outline rows 27 and 77)", spear: "~56 px shaft+head (L=56 in artDiep.ts); upright idle spear reaches y=7" },
  },
  placement: {
    ally: { origin: [0.5, 1], displayOrigin: [48, 80], depth: 9.6, body: { size: [10, 46], offset: [43, 30], cellRect: [43, 30, 53, 76], code: "ally.ts: this.b.setSize(10, 46).setOffset(43, 30)" }, runtimeSample: R.kiem.ally },
    sparFoe: { origin: [0.5, 1], depth: 8, body: { size: SPAR_DIEP.body.slice(0, 2), offset: SPAR_DIEP.body.slice(2) }, note: "Fighter (I-2 training): same body; spawned at sprite.y = groundY, physics settles the body onto the ground" },
  },
  facing: { drawn: "right", runtime: "setFlipX(facing < 0) (ally and Fighter)", bodySymmetric: true },
  outlineTextures: {
    keys: "<key>_ol for every d_* key (18)", builtBy: "scenes/Boot.ts buildOutlines(this, 'd_', [10, 14, 12, 220])", rgba: [10, 14, 12, 220],
    display: "NONE at present: no code draws a d_*_ol texture (only the hero's outline image exists, Stage.syncOutline). Built at boot, unused.",
    authoring: "derived automatically; do not author _ol keys",
  },
  clips: Object.fromEntries(Object.entries(dc).map(([n, c]) => [n, clipOut(c)])),
  sparFoeClips: {
    idle: { loop: true, frames: SPAR_DIEP.frames.idle.map((k) => ({ key: k, ms: 320 })) }, walk: { loop: true, frames: SPAR_DIEP.frames.walk.map((k, i) => ({ key: k, ms: 130, ...(i === 0 ? { event: "step" } : {}) })) },
    hurt: { frames: [{ key: SPAR_DIEP.frames.hurt, ms: 140 }] }, stun: { frames: [{ key: SPAR_DIEP.frames.stun, ms: "held" }] }, down: { frames: [{ key: SPAR_DIEP.frames.hurt, ms: 140 }, { key: SPAR_DIEP.frames.down, ms: 99999, event: "thud" }] },
    moves: SPAR_DIEP.moves.map((m) => ({ id: m.id, tellMs: m.tell, activeMs: m.active, recoveryMs: m.recovery, frames: m.frames, box: m.box, parryable: m.parryable, damage: m.damage, cue: m.cue,
      hitRectCellFacingRight: [DB.x + DB.w + m.box[0], 80 - m.box[2] - m.box[3], m.box[1], m.box[3]] })),
    boxNote: "Fighter.hits: rect y = sprite.y - yFeet - h; sprite.y is the CELL BOTTOM (row 80), 4 px below the feet row 76, so these boxes sit 4 px lower relative to her feet than the numbers read",
  },
  keys: dk,
  attackGeometry: {
    source: "ally.ts currentHit(): only in thrust/sweep while anim.tag === 'active'; x = body.right facing right / body.x - reach facing left; y = body.y + 12; h = body.h - 14 = 32",
    thrust: { ...DIEP.thrust, activeFrames: ["d_thrustA"], hitRectCellFacingRight: [DB.x + DB.w, DB.y + 12, DIEP.thrust.reach, DB.h - 14] },
    sweep: { ...DIEP.sweep, activeFrames: ["d_sweepA"], hitRectCellFacingRight: [DB.x + DB.w, DB.y + 12, DIEP.sweep.reach, DB.h - 14] },
  },
  generatedClipping: dKeys.filter((k) => { const b = R.kiem.info[k].bbox; return b && (b[0] === 0 || b[1] === 0 || b[2] === 95 || b[3] === 79); }),
  counts: { keys: dKeys.length, outlineKeys: dKeys.length, allyClips: Object.keys(dc).length, keysInNoAllyClip: dKeys.filter((k) => !dk[k].allyClips.length), kitInvariant: dKeys.every((k) => dk[k].kitInvariant) },
};

/* ================================================================ MỘC GIÁC */
const mgKeys = Object.keys(R.kiem.info).filter((k) => k.startsWith("mg_")).sort();
const mk = {};
const use = (key, u) => (mk[key] ??= { uses: [] }).uses.push(u);
const F = MOC_GIAC.frames;
F.idle.forEach((k, i) => use(k, { clip: "idle", index: i, ms: 320, loop: true, states: ["dormant", "idle"] }));
F.walk.forEach((k, i) => use(k, { clip: "walk", index: i, ms: 130, loop: true, ...(i === 0 ? { event: "step" } : {}), states: ["idle (closing to keepDist)", "leave"] }));
use(F.hurt, { clip: "hurt", ms: 140, states: ["hit while idle/recover"] });
use(F.stun, { clip: "stun/stagger (held pose)", ms: { stun: MOC_GIAC.stunMs, parried: MOC_GIAC.parriedStunMs, clampedDefault: MOC_GIAC.parriedStunMs, stagger: MOC_GIAC.staggerMs } });
use(F.hurt, { clip: "down", index: 0, ms: 140 }); use(F.down, { clip: "down", index: 1, ms: 99999, event: "thud", states: ["down (defeat)"] });
for (const [ph, b] of Object.entries(MOC_GIAC.phaseBeat)) use(b.frame, { clip: "beat (held pose)", ms: b.ms, phase: Number(ph), note: "recognition: head lowered to his chest; faces the hero" });
const ps = MOC_GIAC.phaseSpeed;
for (const m of MOC_GIAC.moves) {
  for (const p of ["tell", "active", "recovery"]) {
    const base = m[p];
    const scaled = p === "active" ? null : Object.fromEntries(ps.map((k, i) => [`phase${i + 1}`, Math.round(base * k)]));
    use(m.frames[p], { move: m.id, phase: p, ms: base, ...(scaled ? { msByBossPhase: scaled } : {}), minPhase: m.minPhase ?? 1, ...(m.chainOnly ? { chainOnly: true } : {}) });
  }
}
for (const k of mgKeys) { mk[k] ??= { uses: [] }; mk[k].generated = { sha256: R.kiem.info[k].sha256, bbox: R.kiem.info[k].bbox, opaquePx: R.kiem.info[k].opaque }; }
const MB = { x: MOC_GIAC.body[2], y: MOC_GIAC.body[3], w: MOC_GIAC.body[0], h: MOC_GIAC.body[1] };
const moveOut = (m) => {
  const o = { id: m.id, range: m.range, weight: m.weight, minPhase: m.minPhase ?? 1, ...(m.chainOnly ? { chainOnly: true } : {}), ...(m.chain ? { chain: m.chain } : {}),
    tellMs: m.tell, activeMs: m.active, recoveryMs: m.recovery,
    tellMsByBossPhase: ps.map((k) => Math.round(m.tell * k)), recoveryMsByBossPhase: ps.map((k) => Math.round(m.recovery * k)),
    frames: m.frames, damage: m.damage, knockback: m.knockback, parryable: m.parryable, cue: m.cue ?? null,
    ...(m.motion ? { motion: m.motion } : {}), ...(m.roots ? { roots: m.roots } : {}), ...(m.burst ? { burst: true } : {}) };
  if (m.box) {
    const [ox, w, yf, h] = m.box;
    o.box = m.box;
    o.hitRectCellFacingRight = [MB.x + MB.w + ox, 270 - yf - h, w, h];
    o.hitRectCellFacingLeftDisplayed = [MB.x - ox - w, 270 - yf - h, w, h];
    o.hitRectFacingLeftInSourceColumns = [400 - (MB.x - ox), 270 - yf - h, w, h];
  }
  return o;
};
const mocgiac = {
  schema: "cuuvuc.art-contract/v1", character: "mocGiac", keyPrefix: "mg_",
  derivedFrom: derivedFrom(["artFoes.ts (mocGiac, registerFoeTextures)", "data/foes.ts (MOC_GIAC)", "foe.ts (Fighter)", "enemies.ts (Enemy)", "data/difficulty.ts", "data/stages/ch1-bosses.ts", "core/artTrial.ts (boss trial: requireAll, mirror)"]),
  cell: [400, 270],
  anchor: {
    feetRow: 269,
    meaning: "the cell's bottom edge is the ground: generated hooves paint rows up to 268 and their 1 px coloured outline is row 269. Body (hurtbox) bottom = 170 + 100 = 270 = cell height.",
    worldMapping: "sprite.y = groundY (measured 304); cell row 269 is world row groundY - 1",
    measured: { idle0OpaqueBBox: R.kiem.info.mg_idle0.bbox, unionBBox: [83, 0, 384, 269], note: "upright poses touch y=0: the generated antler crowns are clipped by the top of the cell" },
  },
  placement: {
    origin: [0.5, 1], displayOrigin: [200, 270], depth: 8,
    body: { size: [MB.w, MB.h], offset: [MB.x, MB.y], cellRect: [MB.x, MB.y, MB.x + MB.w, MB.y + MB.h], code: "data/foes.ts MOC_GIAC.body [w,h,ox,oy] = " + JSON.stringify(MOC_GIAC.body) },
    bodyCentreX: MB.x + MB.w / 2, cellCentreX: 200,
    runtimeSample: R.kiem.boss,
    arena: { stage: "ch1-boss-mocGiac", spawnX: 780, groundY: 304 },
  },
  facing: {
    drawn: "right", runtime: "Enemy.finish: setFlipX(facing < 0); boss starts facing -1 (left, toward the hero)",
    bodySymmetric: false,
    flipNote: "Arcade body offset is NOT mirrored by flipX (measured: flipX true, body.x = sprite.x - 200 + 107). The hurtbox (cell x 107..257, centre 182) is 18 px left of the cell centre, so when flipped (the usual fight facing) it covers displayed columns 107..257 = SOURCE columns 143..292 (the head/neck side), not the barrel's source columns 107..256. Existing gameplay; art must not change it.",
    trialMirror: "core/artTrial.ts: a trial manifest with mirror:true flips left-facing source once at load (Batch D, D2)",
  },
  outlineTextures: { keys: "none (no buildOutlines('mg_')); generated frames carry their own 1 px coloured outline only", display: "n/a" },
  difficulty: { telegraphMultiplier: { story: 1.15, standard: 1, hard: 1 }, rule: "tell duration = tell(m.tell * phaseSpeed) where tell(ms) = ms * difficulty.telegraph; active is unscaled; recovery = m.recovery * phaseSpeed" },
  phases: { phaseAt: MOC_GIAC.phaseAt, phaseSpeed: MOC_GIAC.phaseSpeed, phaseBeat: MOC_GIAC.phaseBeat, wakeHoldMs: MOC_GIAC.wakeHoldMs, hp: MOC_GIAC.hp, poiseMax: MOC_GIAC.poiseMax, kbResist: MOC_GIAC.kbResist, punishHeal: MOC_GIAC.punishHeal },
  clips: {
    idle: { loop: true, frames: F.idle.map((k) => ({ key: k, ms: 320 })) }, walk: { loop: true, frames: F.walk.map((k, i) => ({ key: k, ms: 130, ...(i === 0 ? { event: "step" } : {}) })) },
    hurt: { frames: [{ key: F.hurt, ms: 140 }] }, stun: { frames: [{ key: F.stun, ms: "held" }] }, down: { frames: [{ key: F.hurt, ms: 140 }, { key: F.down, ms: 99999, event: "thud" }] },
    heldPoses: "move tell/active/recovery, stun/stagger and the phase-3 beat each hold ONE drawing (Fighter.pose: a one-frame clip 'hold:<key>')",
  },
  moves: MOC_GIAC.moves.map(moveOut),
  keys: mk,
  trialRule: "A boss candidate is installed all-or-nothing (trial.json requireAll: true): all 16 mg_* keys or the generated boss stays.",
  counts: { keys: mgKeys.length, outlineKeys: 0, moves: MOC_GIAC.moves.length, keysInNoUse: mgKeys.filter((k) => !mk[k].uses.length), distinctDrawingsReferencedByMoves: [...new Set(MOC_GIAC.moves.flatMap((m) => Object.values(m.frames)))].sort() },
};

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(`${outDir}/hero.json`, JSON.stringify(hero, null, 1) + "\n");
fs.writeFileSync(`${outDir}/diep.json`, JSON.stringify(diep, null, 1) + "\n");
fs.writeFileSync(`${outDir}/mocgiac.json`, JSON.stringify(mocgiac, null, 1) + "\n");
console.log(JSON.stringify({ hero: hero.counts, kitsUsed: Object.fromEntries(KITS.map((k) => [k, kitBlock[k].keysUsedCount])), diep: diep.counts, mocgiac: mocgiac.counts, clipping: hero.generatedClipping, dclip: diep.generatedClipping }, null, 1));
