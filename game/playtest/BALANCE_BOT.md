# Balance bot — Chapter I bosses by class

The log of the M4 balance bot's runs (`playtest/balance.cjs`). The bot is a scripted player that fights each Chapter I boss with each class many times. Its results compare classes with each other, and a build with the last one. It is not a human: **absolute difficulty comes from the human playtests** ([HUMAN_PLAYTESTS.md](HUMAN_PLAYTESTS.md)).

## How it plays

- **Arena:** each boss's test arena (`?quick=1&stage=ch1-boss-docDang`, `-mocGiac`, `-hung`), with Diệp beside him, 2 herbs and 2 antidotes. Rễ Giữ only against Hùng, as in the story: it is absorbed from Mộc Giác in I-5.
- **What it sees:** what a player sees. The boss's tell and which move it is, roots rising, shots in the air, poison mist.
- **How it reacts:** each class's own defence, after a reaction delay and with timing error on each press:
  - Kiếm Khách parries parryable blows and dodges the rest; it ripostes after a parry and uses Phá Thế into a long windup.
  - Ảnh Vệ perfect-dodges every blow and cuts through with Ảnh Kích.
  - Ngự Linh wards every blow; it casts Mộc Linh against armour, Phong Linh against spores and nets, and Trả Nợ into a long opening.
  - Cơ Sư sets traps where the boss will strike or walk, shoots from range, and fires Nỏ Ba into a long opening.
  - A chained follow-up (Hùng's string) is expected, so it gets only a short reaction.
- **Profiles:**

  | Profile | Reaction to a tell | Timing error (sd) | Heals under |
  |---|---|---|---|
  | `steady` | 300 ± 60 ms | 45 ms | 45 HP |
  | `skilled` | 210 ± 40 ms | 25 ms | 40 HP |

- **One run is one attempt:** the first death ends it. It reports:
  - win rate and median fight time (wins);
  - boss HP left (losses);
  - damage taken and herbs used;
  - the class's perfect defences landed.

**Read with care.** It never misreads a tell, and it reads Hùng's feint as well as anything else. Its win rates run high, especially on Hùng. Six runs per pairing means one run is about 17 points: treat a single-run swing as noise.

```
GAME_URL=http://localhost:4173/ node playtest/balance.cjs [--profile steady|skilled] [--runs 6] [--workers 4]
    [--classes kiem,anh,linh,co] [--bosses docDang,mocGiac,hung] [--out results.json]
```

Run one sweep at a time. Two at once put eight browsers on the machine, and the load throws off the bot's timing.

## What it found (2026-12-01)

Before tuning, its first sweeps on v0.8 turned up three bugs. They distorted every result, so they were fixed first:

- **A swing landed again every frame when Diệp's overlapped it.**
  - **Bug:** an enemy remembered only the last swing that hit it.
  - **Effect:** one staff swing and one thrust each landed about 15 times on Độc Đằng.
  - **Fix:** enemies now remember their last 12 swings. Hotfixed live (PR #6), in the game since v0.7.
- **Hùng had only his net against a hero who kept his distance.**
  - **Effect:** at 160–200 px no other move reached, so Cơ Sư beat him in about 12 s, untouched.
  - **Fix:** his net now chains into a rush and cut. A netted hero is untouchable until the net lets go, so the rush only brings him close (v0.8.1).
  - **Ruled out:** bolt knockback, the first guess. Weakening it alone changed nothing for Hùng.
- **Cơ Sư's bolts matched a melee string's damage per second, from safe range, all fight long.**
  - **Fix:** bolts are now 7 damage every 0.42 s (were 9 every 0.36 s). A bolt pushes a fifth as hard as a blade, Nỏ Ba bolts half as hard (v0.8.1).
  - **Effect:** traps and Nỏ Ba are now where the class's damage comes from.

## v0.8.1 (2026-12-01)

Six runs per pairing. Each cell: win rate, then median time of the wins.

| | Độc Đằng steady | Độc Đằng skilled | Mộc Giác steady | Mộc Giác skilled | Hùng steady | Hùng skilled |
|---|---|---|---|---|---|---|
| Kiếm Khách | 100%, 21 s | 100%, 23 s | 100%, 31 s | 100%, 32 s | 100%, 19 s | 100%, 14 s |
| Ảnh Vệ | 100%, 29 s | 100%, 29 s | 50%, 31 s | 83%, 30 s | 100%, 12 s | 100%, 12 s |
| Ngự Linh | 100%, 33 s | 100%, 27 s | 100%, 53 s | 100%, 68 s | 100%, 20 s | 100%, 20 s |
| Cơ Sư | **17%**, 36 s | 67%, 32 s | 50%, 46 s | 100%, 48 s | 100%, 14 s | 100%, 15 s |

**Weakest pairing: Cơ Sư against Độc Đằng.**
- **Damage taken:** about 170 at steady skill.
- **Losses:** close, with a quarter of the vine's HP left.
- **Cause:** the vines cut a bolt to 2 damage. A trap under the low sweep was the class's way in, but it opened the vine only as long as a parried lash (1.9 s).

## v0.8.2 (2026-12-01)

**Change:** a Cơ Sư trap that catches Độc Đằng's low sweep keeps it open for **3 s**. A boss can have its own trap stun (`clampedStunMs`, which defaults to its parry stun); a parried lash is still 1.9 s.

**Measured first, Cơ Sư against Độc Đằng only, 12 runs each:** 50% steady, 83% skilled.

**Full sweep, 2026-12-02.** Six runs per pairing; v0.8.1 win rates in brackets.

| | Độc Đằng steady | Độc Đằng skilled | Mộc Giác steady | Mộc Giác skilled | Hùng steady | Hùng skilled |
|---|---|---|---|---|---|---|
| Kiếm Khách | 100%, 20 s (100) | 100%, 22 s (100) | 100%, 31 s (100) | 83%, 30 s (100) | 100%, 19 s (100) | 100%, 15 s (100) |
| Ảnh Vệ | 100%, 30 s (100) | 100%, 25 s (100) | 67%, 29 s (50) | 100%, 30 s (83) | 100%, 13 s (100) | 100%, 12 s (100) |
| Ngự Linh | 100%, 29 s (100) | 100%, 32 s (100) | 100%, 55 s (100) | 100%, 61 s (100) | 100%, 22 s (100) | 100%, 22 s (100) |
| Cơ Sư | **67%**, 41 s (17) | 67%, 47 s (67) | 67%, 44 s (50) | 100%, 49 s (100) | 100%, 14 s (100) | 100%, 15 s (100) |

**Cơ Sư against Độc Đằng, with the 12-run check:**

| | Wins | Rate |
|---|---|---|
| Steady | 10 of 18 | about 56% |
| Skilled | 14 of 18 | about 78% |

It is still that class's hardest fight, with the most damage taken (about 120).

The other cells differ from v0.8.1 by at most one run in six. That is noise: v0.8.2 changed only the trap stun on Độc Đằng.

**The classes on v0.8.2:**

| Class | How it plays | Hard fight |
|---|---|---|
| Kiếm Khách | The most forgiving: a 12-frame parry and a free Riposte | None for the bot |
| Ngự Linh | The safest, warding up to 20 blows a fight | None; it is the slowest against Mộc Giác (55–61 s) |
| Ảnh Vệ | The most timing-dependent | Mộc Giác (67% steady) |
| Cơ Sư | Makes Hùng trivial: he walks into its traps 3–4 times a fight | Độc Đằng and Mộc Giác (67% steady) |

Every class wins its hardest fight about two times in three at steady skill.

**Open questions for the human playtests:**
- Is Hùng too easy against Cơ Sư? Avoiding traps he has seen could become a counter, as the feint is against parries.
- Is Ngự Linh against Mộc Giác too slow to be fun?
- What are the real death counts by class? The guide asks testers which class they played.
