# Severe Warning — backlog

**This is the living work board.** Named in `AGENTS.md` as the first required
read. Not to be confused with `Docs/QA_BACKLOG.md`, which is the QA defect
register — numbered defects with acceptance criteria. If the question is "what
should I build next", it is answered here. If it is "this specific thing is
broken and here is how we will know it is fixed", it is answered there.

The living list. **This file is the source of truth**, not a chat message and not
a published board. It lives in the repo so it survives container rewinds, agent
handoffs and the gap between sessions, and so AG can read it without being told
what is in it.

Rules for keeping it alive:

- Update it **in the same commit** as the work it describes. A backlog updated
  later is a backlog that is already wrong.
- Move things to **Landed** rather than deleting them. The record of why
  something was done is worth more than a short file.
- **Parked** is not a graveyard. Anything there must say exactly where the work
  lives, so picking it back up is a lookup and not an excavation.
- Numbers in here are measured, not estimated. If a figure cannot be measured
  right now, say so instead of guessing.

State at last update: Lincoln County is rebuilt and back in source, and growth,
money, the radar and the other two storms have been redone (2026-12-27).
The storms have real sounds and the last two old menu screens are gone (2026-12-27).
Seven more counties are drawn the way Lincoln is; two of the Metro three have the old art (2026-12-28).
The fairground rides run, with cows on them, and there is a band organ (2026-12-27).
Skyline Plaza is a city, everything comes apart into its own pieces, and a county lasts the
whole clock (2026-12-28).
The rest of this paragraph is from September.
128 models, 2,246,432 bytes of the 4 MB budget (**54%** —
the cap was re-derived from measurement on 2026-08-28; see Landed).
Displace-before-adding was lifted on 2026-08-29; see Standing rules.
127 archive tags. `qa` is the default branch; `AGENTS.md` lists the branches and
says which one is the current game.

---

## Right now — Lincoln County (December 2026)

The director has been rebuilding Lincoln since late December, played as a page on
his phone. What is queued:

- [ ] **He plays the game built from `claude/lincoln-into-source`.** Everything
  below waits on that.
- [ ] **Move `qa` up to it.** A fast-forward: the branch starts at the tip of `qa`.
  Pushing to `qa` also builds a signed APK and runs the full round, so do it once.
- [ ] **Publish the play page from source.** `.github/workflows/qa-pages-playtest.yml`
  on `main` still copies hand-packed pages from `playtest/lincoln-ef5`. It also
  rebuilds and re-tests an August game each time, and one of those old tests is a
  coin flip: it waits 150 ms for a screen that refreshes every 180 ms. It stopped
  two publishes on 2026-12-26.
- [ ] **Put a "moved" note on `main`.** Its `AGENTS.md` sends readers to a branch
  that no longer exists.
- [x] **The new HUD.** He said yes on 2026-12-28. See Landed.
- [x] **Grand Central and Broadcast Heights**, the last two in the old art. Both have a
  plan, a sky, landmarks and buildings of their own, and nothing in either throws a
  plain board. Not yet played on a phone. Grand Central is the heaviest county there
  is, at 555,000 triangles in its busiest view against a limit of 560,000: take
  something out before putting anything in.
- [x] **Buildings torn to shreds.** He said yes on 2026-12-28. No building comes off in blocks or fades away any
  more; see "Torn to shreds" in `Docs/COUNTY_ART_KIT.md`. Not yet played on a phone: Grand Central is the one to
  watch, with up to 8,000 more triangles while wreckage is in the air.
- [ ] **`qa-counties` fails about one run in ten at Bayou Bend**, "the contractors gave up".
  Counted 2 of 26 before the new HUD and 3 of 27 with it, so it is a coin flip and not
  a regression. Where they build is random; the check waits five seconds for one more.
- [ ] **`qa:v510` fails, and did before this.** It wants fences from the dressing the
  art kit replaced in Lincoln (`productionDressingStats.fences` is 0). Decide what it
  should ask for now.

Worth asking him about, not started:

- Lincoln's 45,000 target is still easy: random driving scores 45,000 to 60,000 and earns
  two stars. The third star also needs all three goals, which is what holds, and
  the landmarks take half as long again to bring down as they did.
- The Moo-Lah looks dress the tornado only.
- Saves keep what was banked and bought at the old, much faster rate. There is no way
  to start the shop over short of clearing the browser.
- At EF-5 the plain gray storm nearly disappears into the last minute's haze. The
  bought looks do not.

## The finish line — v5.2.0 "Hand It To Someone"

> Written in September. Items 1 and 2 are done. Item 4 would tag a September
> commit, without Lincoln: ask the director before tagging anything.

Declared 2026-09-04. See `Docs/DECISIONS.md` D-012 for why.

**This milestone is five items. It is not a quality bar and it cannot be raised.**
A quality bar has no bottom — "does the menu have the right vibe" can always take
another pass, which is exactly how twenty-one days of real progress ended with no
place to write *fin*. A list can be emptied. This one is deliberately short and
probably slightly wrong, and a slightly wrong list that gets finished beats a
perfect standard that never does.

- [x] **1. Real launcher icon and splash.** Done 2026-09-04. Both were the stock
  Capacitor logo — a blue X on white — so the drawer icon and the first two
  seconds of the app belonged to the tooling. Now a gold wedge funnel with two
  debris arcs on the game's own storm navy, over the red EAS rule the warning
  banner already uses; the splash carries the same mark over SEVERE WEATHER /
  KSWX-7 STORM DESK on a flat field that survives any stretch or crop. The art is
  **source, not binaries**: `tools/brand/brand-art.mjs` holds the shapes and
  `npm run brand:render` rasterizes all 26 densities through Chromium, so it can
  be changed by editing a path rather than by finding whoever has the original
  file. The adaptive background colour moved off `#FFFFFF`, and the two leftover
  stock Capacitor vectors are deleted. `npm run verify:art` reads the actual
  pixels — sizes from the PNG header, and the foreground's painted extent against
  Android's 66% crop circle. The first draft reached 65.4% of the radius and
  would have lost its edges on a tighter launcher; it is 58.8% now.

- [x] **2. Gate the other six counties into progression.** Done 2026-09-04, and
  it was not only a missing gate. Coastal and Metro declared `targetPoints` where
  Heartland declares `scoreTarget`, a key nothing in the gameplay path read, so
  on those six counties: the "Beat the County Score Target" objective **threw a
  TypeError** when its detail line rendered; two and three stars were
  unreachable, because both thresholds compared against `undefined` (a measured
  200,000-point run with 3/3 objectives on Port Delta awarded **one** star); and
  every writer — the unlock, the NEXT STOP button, the outcome line — was
  hardcoded to Heartland, so clearing the last Coastal county announced "NEXT:
  STATE FAIR UNLOCKED" and NEXT STOP walked off the end of the Coastal list back
  onto its first stop. All three regions now gate, unlock, advance and complete
  on their own list, per-region unlock state persists beside the untouched
  Heartland save, and the star total counts all ten counties instead of four.
  The same Heartland-only assumption was encoded in two more places found only
  when the signed-APK build went red: `verify-qa-package.mjs` asserted the old
  guard against the **packaged** bundle, and `verify-full-diligence-audit.mjs`
  opened Heartland alone before walking all ten stops, so four of them failed
  once the gate existed. Both now assert and unlock per region.
  **Decided 2026-09-04: regions stay unlocked.** The director's call — each
  region's first county is open from the start and the chain runs inside a
  region, not between them. Do not relitigate this by adding a region gate.

- [ ] **3. One logged device run on current code.** **Prepared 2026-09-04 — the
  code side is done and it is waiting on the device.** A fill-in entry sits at the
  end of `Docs/DEVICE_TEST_LOG.md`: which APK, ten things that have never been on
  a device across the 139 commits since the last run, and the four areas unproven
  since then. `Docs/DEVICE_TEST_LOG.md` was
  last written 2026-08-26. The economy, funnel integrity and rope-out, the
  loadout, the menu rework and the landscape lock have never been through a
  logged device run. Screenshots are not the log.

- [ ] **4. Tag the release on `qa`.** Re-scoped 2026-09-04 on evidence: `main`
  and `qa` have **no common ancestor**. Different root commits, an empty
  `git merge-base`, 370 commits on `qa` that `main` lacks and **134 on `main`
  that `qa` lacks** — they are unrelated histories, not a branch behind its
  trunk. So "merge to main" was one of three things, none of them the cheap
  ceremony the item assumed: an `--allow-unrelated-histories` merge in which
  essentially every file conflicts; force-replacing `main` and destroying 134
  commits; or recognising that `AGENTS.md` already calls **`qa` the default
  branch**, which makes `main` a vestige of an older lineage. Taking the third
  reading: the release marker is a tag on `qa`, and `main` is left alone until
  someone decides deliberately what to do with it. **Do not merge or force-push
  `main` without the director saying so explicitly** — it is destructive and
  outward-facing.

  **ACTION FOR THE DIRECTOR — the tag cannot be pushed from a session.** The
  annotated tag was written and is correct, but `git push origin v5.2.0` returns
  **HTTP 403 on `git-receive-pack`**. This is not the agent proxy
  (`recentRelayFailures: []`) and not an expired credential — proved by control:
  pushing a new BRANCH from the same session in the same minute succeeds, while
  creating a tag and deleting a ref both 403. The session credential is scoped to
  creating and updating `refs/heads/*` only. Run this from a checkout with your
  own credentials:

      git fetch origin qa
      git tag -a v5.2.0 66b2454 -F Docs/RELEASE_v5.2.0.txt
      git push origin v5.2.0

  `Docs/RELEASE_v5.2.0.txt` is the annotation, kept in the repo rather than in a
  session so a container rewind cannot take it. It is verified to work as a `-F`
  source. Or, without a terminal: GitHub **Releases -> Draft a new release ->
  Choose a tag -> `v5.2.0` -> Create new tag on publish**, target `66b2454`.

  `66b2454` is deliberate: it is the commit carrying a complete four-workflow
  green record, and everything after it on `qa` is documentation and playtest
  evidence, so the tagged tree is code-identical to the branch tip.

  Also: diagnosing the above left a stray branch `tag-push-probe-tmp` on the
  remote. Deleting a ref is refused from here for the same reason, so please
  delete it in the GitHub UI — it holds nothing.

- [ ] **5. Nothing else.** This is an item, not a footnote. See below.

**Explicitly not in this milestone:** the Play Store. No release key exists —
`android/app/build.gradle:93` signs the `release` build type with the QA keystore
— and there is no listing, privacy policy, or data-safety declaration. Whether to
publish is a separate decision for after v5.2 ships, and it is entirely allowed to
be answered "no".

## NOT IN v5.2 — the valve

**Everything found that is not one of the five above goes here, by default.**
Including anything an agent finds mid-task, and especially anything that looks
like a quick fix while we are already in the file. Not "we'll see", not "while
we're here" — here, by default. Promotion out of this list is a deliberate act by
the director, not a default.

This list exists because the drift was never caused by new ideas. Roughly a third
of the substantive commits between 2026-08-22 and 2026-09-04 were repairs to the
*checking apparatus* rather than to the game: the visual gate screenshotting the
wrong canvas, the gate reporting its own crash as a picture change, the
stray-model guard blinded by a case-insensitive compare, the evidence push racing
itself, the stale-checkout guard that could not fire, three asset scripts that had
never run. 37 of the 55 files in `scripts/` are verification rigs; there are 10
workflows. The machine that checks the game now generates more work than the game
does, and every finding went straight into the current push because there was
nowhere else to put it. This is that place.

- **The HUD sibling-selector fragility.** The run's HUD, EAS banner and joystick
  are hidden at the menu by `#mainMenu:not(.hidden) ~ #hud` and friends, which
  depends on those three staying siblings after `#mainMenu` in the document. Move
  the markup and the HUD reappears over the menu with no error anywhere. A `body`
  class toggled at run start would be sturdier. Nothing is currently broken.

- **`scripts/qa-modernization-phase6-ui.mjs` cannot run anywhere.** It hardcodes
  `C:\Program Files\Google\Chrome\Application\chrome.exe`. Its static sibling
  `verify:phase6` passes and is what anyone has actually been reading. Fix or
  delete — after v5.2.

- **`bindClick('btnStartMenu', ...)` binds an id that is not in the DOM.** The
  real button is `btnTvPower`. A dead line, same phantom-id class as the payout
  bug, harmless today.

- **The EF score gates do not bind for a strong player.** Answered on 2026-12-27:
  see Landed. The rule about samples still stands. Do not touch the ladder on fewer than three or four landscape
  full-round samples: two consecutive runs at the same viewport scored 29,815
  (peak EF-4) and 41,547 (peak EF-5), a ~40% swing from driver variance alone.

- **`Docs/BUILD_LEDGER.md` is a month stale** (last written 2026-08-04) while
  `AGENTS.md` requires every meaningful QA result be recorded there. **17 of 20
  entries in `Docs/QA_BACKLOG.md`** still read pending, open, or planned, and
  several are certainly fixed. Real debt, genuinely not worth a day of v5.2.

- **AG: `town-car` has no `-wreck` partner.** Would let the extra variety back
  into the dealership lots. Cheap, not needed to finish.

- **Debris-off-models.** Idea only.

## Next up — AG (assets)

Nothing queued. ASSET-001 is verified closed (see Landed).

The payload is no longer the blocker it was, and **displace-before-adding is
lifted** (director, 2026-08-29 — see Standing rules). The library is 128 models
/ 2,246,432 bytes of `.glb` measured today, 54% of the 4 MB cap, leaving about
1.86 MB of headroom — roughly 110 more models at the current 17.5 KB average.
A batch may now open by adding. What replaces the rule is the cap itself: a batch
that would carry the payload past 4,194,304 bytes still has to name what it
retires, and the measurement goes in the batch request.

## Next up — Code & Modernization

From a director's pass played on a 915x412 phone viewport. Ordered by cost to
the player, not by ease of fixing. Each one says what was actually measured, so
the next person does not have to re-derive it.

From the design and playability review of 2026-08-29 (published as an air check;
findings and evidence are in the Landed entries below). **The director took the
whole queue, items 1-8, and all of it is done.**

**Superseded by the finish line above (2026-09-04).** What that pass left behind
was five loose ends, none of them load-bearing; all five now live under
**NOT IN v5.2**, which is where they belong until the milestone ships. The only
code work queued is items 1, 2 and 4 of the finish line.

## Decisions open

- **ACTION FOR THE DIRECTOR: paste `scripts/sync-checkout.sh` into the
  environment's setup script.** This is the only fix for the reverting checkout,
  and it cannot be done from inside a session.

  Root cause, proved rather than guessed: remote containers are provisioned from
  a cached image, and this project's image carries a checkout pinned at
  **8188a45 (2026-08-21)**. The SessionStart guard meant to catch staleness was
  added afterwards in `961fa35`, so —

      $ git cat-file -e 8188a45:.claude/hooks/session-start.sh
      fatal: path '.claude/hooks/session-start.sh' exists on disk,
             but not in '8188a45'

  — every re-provision restores a tree in which the guard **does not exist**. It
  is deleted by the exact event it exists to catch and has never once fired on a
  stale checkout. Anything else kept in the repo (AGENTS.md, a build-time check)
  fails identically and for the same reason: at 8188a45 it is the 8188a45
  version, or absent.

  It has bitten twice in one session. The second time the container reverted
  mid-conversation and an edit landed on a **228-commit-old** copy of the very
  file being changed; the resulting failure read as a real finding until the
  error message was read properly. Everything survived only because it had been
  pushed.

  **Correction to an earlier version of this entry:** it said the environment's
  setup script "runs on every provision". It does not, and that mattered. The
  docs are explicit — a setup script "runs the first time you start a session in
  an environment", the filesystem is then snapshotted, and later sessions "skip
  the setup script step"; it runs again only when the script or the allowed hosts
  change, or when the cache expires "after roughly seven days". That caching IS
  the bug: the snapshot carries the repository directory, which is why two
  sessions eight days apart both came up at exactly 8188a45.

  So the fix takes **two layers**, and neither works alone:

  1. **The environment setup script** (`scripts/sync-checkout.sh`, pasted into
     the **Setup script** field). Changing it forces the stale snapshot to be
     rebuilt, and guarantees the new snapshot's checkout is recent enough to
     contain `.claude/` at all. Alone it re-pins weekly and drifts again.
  2. **The SessionStart hook**, which runs on every start and resume and calls
     the same script. Alone it cannot bootstrap into a snapshot that predates it;
     once layer 1 has put it there, it keeps every session current.

  `scripts/sync-checkout.sh` fast-forwards a clean checkout and refuses to touch
  one that is dirty or ahead, so it can never destroy unpushed work. Both paths
  are verified: it fast-forwarded a worktree four commits behind, and refused
  this one while a new file was uncommitted.

  Where the field is: the cloud environment selector in the composer, hover the
  environment, click its settings gear, and use the **Setup script** box. Note
  the constraints — the script must exit zero or the session fails to start, and
  finish inside ~5 minutes. This one does both.

  **This fix is untested.** It is reasoned from documented cache behaviour that
  has not been observed in this environment, and the docs also contain a sentence
  ("cloud sessions start from a fresh clone of your repository") that the reflog
  here contradicts. `Docs/CONTAINER_CHECKOUT_EVIDENCE.md` separates what is
  verified from what is inferred and gives the exact command to run at the start
  of the next session to settle whether it worked.

  Environment: **Severe Weather Warning** (`env_01JPML8FqjauwA3tTMBHongV`).
  Docs: https://code.claude.com/docs/en/claude-code-on-the-web

  Worth doing at the same time: refresh the environment so its cached image
  stops being pinned three weeks back. That alone would let the in-repo hook
  work, but it decays again with the next image, which is why the setup script
  is the real answer.

  **Until it is set, the standing rule stands:** push early rather than batching,
  and check `git status -sb` against origin before trusting any tree.

- **A second push within ~40 minutes silently voids the first one's visual
  comparison.** `qa-autoplay-full-round.yml` sets `cancel-in-progress: true`, and
  the visual gate is the longest step in the job. Run #159 reached the gate on
  the sheath commit, ran it for 11 minutes, and was cancelled when a docs commit
  pushed behind it. Re-running does not recover it: the workflow checks out
  `ref: qa`, the branch tip, not the SHA that triggered it — so a run's
  `head_sha` does not tell you what was actually tested, and a re-run measures
  today's tip. Either the gate stops being cancellable, or pushing inside its
  window has to be treated as a decision to skip it.

- ~~The model budget is at 97%.~~ ~~**Settled: displace before adding.**~~
  **Superseded 2026-08-29: the rule is lifted** — see Standing rules. Kept here
  for the reasoning. 128 models, 1.93 MB against a ~2 MB cap (measured:
  `du -sb assets/models` = 2,026,182 bytes). The director's call was that the cap
  holds — a new model must retire an existing one — because at 97% every
  addition was an eviction whether or not anyone named it. Re-deriving the cap
  from measurement moved it to 4 MB, which put the library at 54% and removed
  the premise the rule rested on.
  Known slack, both already parked and unplaced, so retiring them costs nothing
  on screen: `fire-hydrant` / `fire-hydrant-wreck` (308 tris an instance, renders
  5–8 px tall) and `hart-barn` / `hart-barn-wreck` (the hero barn is deliberately
  not model-backed — see Standing rules). Measure before promising the space.

- **`claude/pull-repo-cw2mn8` — audited 2026-08-28, nothing to salvage.**
  Two earlier claims about it in this file were wrong and are corrected here.
  It is **not** "140 unmerged commits": `qa` and that branch have **no common
  ancestor at all** — `git merge-base` returns nothing. `qa` is 80 commits rooted
  at "Verify exact Phase 4 legacy parity"; the branch is 140 rooted at
  "Initialize Severe Weather Unity production starter" (2026-07-23). Two
  unrelated histories in one repository, so "140 ahead" is just the branch's
  entire life.
  Only **6 files** exist there and not on `qa`, and none are wanted: four
  `apply-v4xx-source-patch.mjs` patch-chain scripts (exactly what `qa`
  deliberately flattened — reviving them undoes that), and two Pages workflows
  superseded by `qa`'s own, one triggering on a branch that no longer exists.
  Its two plausible gameplay fixes: the wind-rumble one patches
  `updateWindRumble`, which does not exist in `qa` (the audio system was rewritten
  around the sprite manifest). The seven-defect commit was tested rather than
  trusted, each with a control proving live state advances before checking frozen
  state — pause freezing timer/score/storm, abilities blocked while paused,
  `quitToMainMenu` clearing the run, `damageTarget` guarding on `runActive` — all
  **already fixed in `qa`**.
  **Verdict: do not cherry-pick. Leave it as archaeology.** Confirmed by the
  director, 2026-08-29 — the branch stays where it is. Its real value was as
  a pointer: reading its defect list sent someone looking at post-run scoring and
  found a live bug by a different mechanism (below).

- **ANSWERED, and now a tuning decision: the EF score gates do not bind at all
  for a good player.** Measured from the director's device run on Lincoln County
  (target 45,000), 2026-09-02:

      t=65s   score  40,913   EF-4   district 2   inflow 100%
      t=130s  score 116,043   EF-5   district 3   inflow 100%
      final   score 137,963   S+     3 stars      peak combo 3.5x

  The district breakdown gives the two boundary scores directly: **23,646 at the
  district-1 exit (60s) and 105,920 at the district-2 exit (120s)** — 53% and
  235% of the county target.
  The gates sit at 40% (EF-4) and 75% (EF-5) of target, so **both upper gates
  were already cleared before their districts opened.** The ceilings did every
  bit of the work; the score never bound once. That is the same failure the
  ladder rewrite was written against, and it is now measured rather than
  suspected.
  **Why the fractions are wrong:** the county target is what a *passing* run
  looks like — 60% of it advances you — while a strong run finishes at 3.1x it.
  Gates expressed as fractions of target are therefore fractions of the wrong
  number.
  **Built on 2026-12-27, as points of damage and not as fractions; see Landed.** What
  was proposed here: multiply the ladder by roughly
  2.5-3: `ef1 0.06, ef2 0.18, ef3 0.55, ef4 1.2, ef5 2.2`. Against this same run
  that puts EF-3 near 60s, EF-4 near 85s and EF-5 near 125s — a climb spread
  across the whole round instead of two rungs handed over at district boundaries.
  Against the autoplay driver (21,312 final) it peaks around EF-2, which is the
  point: the rating would finally distinguish a good run from a poor one. The
  trade is that EF-5 becomes rare, and whether that is right is a director's call.

- **Debris pulled off the models instead of authored wrecks?** Director's idea,
  2026-08-29, alongside "the waste models are very good." Today the funnel's
  orbiting debris is one shared `BoxGeometry(0.7, 0.28, 1.15)` in flat brown,
  instanced 10-34 depending on quality tier — the same brown chip whether the
  storm just ate a barn or a tractor. Taking the debris from what was actually
  destroyed would tie the two together.
  The cost to weigh before anyone starts: debris is one draw call today because
  it is one geometry. Every distinct debris shape adds an InstancedMesh, so this
  is a question of how many *families* (timber, sheet metal, masonry, glass), not
  one of per-model chips. It also need not cost payload — the wreck models are
  already loaded, so a family can be cut from geometry that is resident anyway.
  Needs a decision on family count before it is worth scheduling.

- **Nothing watches CI.** Two of the three workflows were red for at least ten
  consecutive commits and nobody noticed, because the only workflow anyone reads
  the badge for is Validate project, which stayed green throughout. Either the
  red workflows need to gate merges, or someone has to own reading them.

---

- Interactive In-Game MOO-LAH & Funnel Skin Storefront ("Udder Value Outfitters"):
  - Added in-game storefront modal (`#swShopModal`) with responsive arcade/newspaper UI, tabs for Storm Upgrades and Funnel Skins, and MOO-LAH balance tracking.
  - Connected live 3D storm funnel skin styling (`applyFunnelSkinMaterials`) to update Three.js vapor ribbons and suction ring colors in real time.
  - Added shop entry buttons to the Morning Edition Main Menu and Evening Edition Results broadsheets.
  - Implemented modular architecture in `src/ui/shop/` (`shop-contracts.ts`, `shop-system.ts`, `shop-system.test.ts`) integrated into `UISubsystem`.
  - Inlined `[SW:SOURCE:sw-ui-002-shop.js]` in `MechanicsLab/SevereWeather_Warning.html` with marker `SW_UI_002_SHOP_MODAL_V1`.
  - Added automated verification `scripts/verify-shop-system.mjs` (10/10 checks pass).

- Revived MOO-LAH Economy, Storm Upgrades & Cosmetic Funnel Skins:
  - Revived persistent storm currency (MOO-LAH) and Storm Triangle ability upgrades (`pull`, `gust`, `gridZap`) with local-first persistent storage.
  - Added cosmetic funnel skins registry (`default-classic`, `midnight-neon`, `crimson-fury`, `golden-harvest`, `emerald-tempest`).
  - Added skin purchasing and equipping with balance validation and unit testing under `src/gameplay/economy/` (`moolah-system.ts`, `moolah-system.test.ts`).
  - Inlined `[SW:SOURCE:sw-rpg-001-moolah-storm-triangle.js]` in `MechanicsLab/SevereWeather_Warning.html` with marker `SW_RPG_001_MOOLAH_STORM_TRIANGLE_V1`.
  - Added automated verification `scripts/verify-moolah-economy.mjs` (8/8 checks pass).

- County Fair & Industrial Landmark Animations:
  - Added continuous Ferris wheel mechanical rotation (`speed: 0.22`) with counter-rotating gondolas and festive lighting in District 3.
  - Added carousel rotation (`speed: 0.45`) with vertical sinusoidal galloping horse oscillation.
  - Added active rising industrial smoke plume particle systems to the 32m twin smelting chimneys on the Foundry in District 2.
  - Added pulsating thermal crucible glow to the Foundry interior.
  - Created type contracts and implementation under `src/world/animations/` (`landmark-animation-system.ts`, `landmark-animation.test.ts`).
  - Inlined `[SW:SOURCE:sw-anim-001-landmark-animations.js]` into `MechanicsLab/SevereWeather_Warning.html` with marker `SW_ANIM_001_LANDMARK_ANIMATIONS_V1`.
  - Added automated verification `scripts/verify-landmark-animations.mjs` (9/9 checks pass).

- Canonical Source HTML Renaming:
  - Renamed primary gameplay source file to `MechanicsLab/SevereWeather_Warning.html`.
  - Updated all build pipelines (`scripts/build-web.mjs`), inlined region extraction (`scripts/lib/inlined-regions.mjs`), verification test suites, and documentation.

---

## Parked — do not lose, not being worked

- **`fire-hydrant`, `fire-hydrant-wreck`.** Authored, welded, deliberately not
  placed. They render 5–8 pixels tall at the game's own cameras while costing
  308 triangles an instance, more than a street lamp at 252 or a signal at 300.
  Worth reviving only if the camera ever moves closer.

- **`hart-barn`, `hart-barn-wreck`.** The hero Hart Farm barn's likeness, and
  the hero barn does not want a model — see Standing rules. Keep as reference
  or retire; do not wire.

---

## Standing rules — settled, do not relitigate

- **The game is landscape. There is no portrait layout and there will not be
  one.** Director's call, 2026-09-04: "I'd rather keep the game landscape
  locked. it's easier to play and I think it'll be easier." The twin-stick
  layout wants the thumbs wide apart, the HUD is a broadcast lower-third, and
  the world is framed for a wide picture — three things portrait cannot have at
  once. Android enforces it (`android:screenOrientation="sensorLandscape"`).
  The browser cannot be made to: `screen.orientation.lock` is fullscreen-only
  where it exists and absent on iOS Safari, so the web build goes fullscreen on
  the player's own gesture — which is what makes the lock succeed rather than
  merely be asked for — and where that is refused it raises the KSWX-7 stand-by
  card (`[SW:UI:ORIENTATION_LOCK]`) and suspends the run through the same door as
  a backgrounded tab. **Every harness viewport must be landscape.** The full-round
  playtest ran at 430x932 for months, which is an orientation the shipping app
  cannot be in — it was measuring a layout no player will ever see.
  `npm run verify:orientation` holds all three halves of this and fails the
  build rather than trusting anyone to remember.

- **First law: nothing that moves is ever harmed.** Enforced at `damageTarget`,
  which is the single chokepoint every hazard reaches a target through.
  The dealership draws the line precisely: **a car with a driver is a protected
  actor; a car parked on a lot is inventory.** Town cars drive, so the storm
  cannot touch them. Lot cars do not, so it can. **Amended 2026-12-31 (D-016):**
  a machine nobody is in can be wrecked while it moves. Trains, balloons, cable
  cars and the rest of `[SW:GAMEPLAY:ROLLING]` are props, and everyone aboard is
  out by umbrella before the first piece comes off. Chaser vans, the news
  helicopter and anything alive stay untouchable.

- **The hero Hart Farm barn is not model-backed, deliberately.** Its collapse
  detaches `roofLeft`, `frontWall`, the ridge and both doors **by name** across
  four stages. Point a single-mesh model at it and every stage fires, every
  point is awarded, every gag toast prints, and nothing moves on screen.

- **MOO-LAH is the in-game currency, and the name is reserved.** Nothing else
  in the game may be called MOO-LAH, which is why the discount store is UDDER
  VALUE. It is no longer parked: the economy, the Storm Triangle upgrades, the
  funnel skins and the storefront are all wired and verified
  (`verify-moolah-economy` 11/11, `verify-shop-system` 10/10).

- **FRAMING keeps its toggle.** STORM is the better view and CLASSIC stays
  available; people like different views.

- **Export contract lives in `Docs/GLB_PIPELINE_HANDOFF.md`**, including the
  three rules that cost us a round each to learn: one mesh and one material for
  anything instanced, triangles budgeted against a model's neighbours rather
  than the cap, and near-neutral `COLOR_0` on anything that stands on many lots.

- **The build refuses to ship a model batch that cannot load.** Two guards in
  `scripts/build-web.mjs`, both added because the failure they catch is silent:
  a `.glb` anywhere but `assets/models` fails the build (the Unity-era `Assets/`
  tree differs only by case and is not packaged), and any name passed to
  `instantiateActorModel`/`loadActorModel` that is not packaged fails it too.
  Both are proven against negative controls. If a batch lands and the build goes
  red with either message, that is the guard working, not a broken build.

- **The 4 MB model cap is the constraint; displacement is not.**
  Displace-before-adding was lifted by the director on 2026-08-29. It was set
  when the library was at 97% of a ~2 MB cap that nobody could derive; the cap
  was re-derived from measurement to 4 MB on 2026-08-28
  (`assets/models/README.md`), and at 2,246,432 bytes the library is at 54%.
  A batch may open by adding. The obligation that remains is arithmetic: check
  the payload against 4,194,304 bytes, and if a batch would cross it, name what
  it retires and show the measurement. Measure with `cat assets/models/*.glb |
  wc -c` (2,246,432 today); `du -sb assets/models` is that plus this directory's
  README, which is close enough to quote and worth knowing before two figures
  disagree by 3 KB and someone goes looking for a lost model. Repairs never
  count against the cap. Retiring `fire-hydrant` / `fire-hydrant-wreck` and `hart-barn` /
  `hart-barn-wreck` is still free slack if it is ever needed — all four are
  parked and unplaced — but nothing has to be retired to make room now.

- **Town layout is deterministic on purpose.** Lot jitter, rotation and gaps are
  hashed from each lot's own coordinates, never `Math.random()`. The town is
  rebuilt every run and the visual regression gate compares one build's render
  against another's; random placement would mean it never passes again.

---

## Landed

Newest first. Kept for the reasoning, not the changelog.

- **This just in.** 2026-12-31, asked for by the director: players should hear that there has been an update, with a short clip of it.
  Channel 8 breaks into the start screen once, the first time someone opens the game after an update (`[SW:UI:BULLETIN]`).
  Approved from a preview the same day. Not yet seen on a real phone.

  *One bulletin, however many updates were missed*, because five in a row would be worse than none. The newest story has the clip; up to three
  older ones get a line each under "In other news". A brand-new player gets none. The rule is `src/gameplay/run/station-news.ts`.

  *It never stands in the way.* It covers the glass and not the walnut, so Go live works while it is up. The clip is silent, since no phone
  plays sound before a tap, and a still stands in where the phone will not play it.

  *Weight.* The clip is inside the page and everyone downloads it, bulletin or not: 1.3 MB on top of 12.5. Only the newest story keeps one, and
  the build fails on a clip that no story uses. How to write the next one: `Docs/STATION_NEWS.md`.

- **A best for each UPGRADES setting.** 2026-12-31, asked for by the director. 3 times scores about two and a half times what Off does, and a
  single best did not say how it was made. Every county and every storm now keeps three bests (`bests`), and every county three quickest clears (`clears`).
  The start screen, both papers, the storm cards and the weather map say which setting a best was made on, and follow the switch.
  Rules in `src/gameplay/run/setting-records.ts`, the rest under `[SW:GAMEPLAY:SETTING_RECORDS]`.

  *Nothing saved is lost.* `bestScore` and `swept` are still written, as the best of all three. A best that no setting can account for is from
  before and counts as 3 times, which is how the game was played until that morning. A run made on Off or 1 time in the few hours between
  the setting and this is filed there too, because the game had not written down which it was.

  *Shared on purpose:* stars, open counties and the career total in the finale. A star opens the next county whatever the setting.

- **Whatever goes past can be wrecked.** 2026-12-31. Players asked why they could not pop the hot air balloon or do anything to the
  train. The director asked what else goes by like that, and approved the whole list, and the result from a clip the same day.
  It is under `[SW:GAMEPLAY:ROLLING]`; how it works is in `Docs/COUNTY_ART_KIT.md`, "Things that move".

  *What they do.* Trains (Prairie Junction, Grain Belt, two in Grand Central) come off car by car, fold up on whatever is lying on the line, and
  tank cars set each other off. The big balloon and State Fair's three pop, whizz round until they are empty and land on a roof as a hat. State Fair's
  coaster laps the storm and then goes for the pie tent, and its bumper tractors get out. Skyline Plaza's elevated train is taken round the storm like
  a string of sausages. Broadcast Heights' cable cars zip-line into something. Pelican Key's banner plane goes for a walk on its own banner.
  Grain Belt's combines jam at full speed and harvest buildings into bales. Port Delta's cranes drop pianos.

  *They are props* that happen to move, so all three storms, the powers and the eleven headlines found them without being told.
  One knock has a thing off its rails; a second breaks it up. The first law was amended for it, see D-016.

  *Cheese.* The tanker marked MILK, PROBABLY is full of cheese wheels, which roll off through town. It does not spill. The director had just had the
  milk trail taken out as unsettling, so nothing here pours, sprays or drips white.

  *The elevated train was invisible.* It ran and fell behind the tall buildings on its south side, so the first version was a lot of points for nothing you could
  see. Now, with the storm close, the cars go round it above the rooftops before they drop. Farther off they still run out of track, stop in mid-air and look down.

  *Changing the picture quality left a ghost.* Grand Central has no goods train on LOW, but the storm went on hitting the one it used to have. What is not
  in the scene cannot be hit now.

  *Measured.* `qa-counties` passes on all nine counties in all three storms. Grand Central's busiest view is 461 draws and 525,000 triangles.
  32 whole rounds, every headline at least once, had no errors and nothing stuck, lost or underground. Four bot rounds in each of the eight counties, before
  and after: 113,000 points on average became 123,000, and State Fair gained most, 86,000 to 119,000. Not yet played on a phone. The new sounds are
  made in code; the clip that was approved carried them, taken from the game's own audio.

- **An app on Android, full screen on iPhone.** 2026-12-29, approved by the director and live as `?v=00bc6ef`. Passed on a
  simulated iPhone 17 Pro (iOS 26.5): the game filled 874 by 402 from its icon and arrived with the save. Not yet tried on
  a real iPhone, or installed on a real Android. No iPhone browser lets a page go full screen (WebKit bug 206854, still open), so iPhone players get
  a "Fill the screen" button, on the start screen and the stand-by card, that says how to add the game to the Home Screen.
  Opened from there it has no browser bars. Nobody else sees any of it.

  *The save goes along.* A Home Screen page has storage of its own and starts empty. The card packs the save into the page's
  address and the icon remembers the address. It is read once, only from the Home Screen, never over a newer save, and a
  browser tab throws it away. After that the two saves are separate.

  *Android would not install it* because the page had no web manifest; the director's wife got "This app cannot be
  installed". It has one now (`[SW:UI:INSTALL]`): name, icons, full screen, sideways. iPhone is not shown it, because it would
  open the address written there and lose the save. The app Chrome installs uses the same saves Chrome does.

  *Links in messages.* Messaging apps open links in a browser of their own that cannot add anything, so there the card gives a
  link to copy into Safari.

  *A strip left empty.* iOS 27 can lay a Home Screen page out 59 px short when it is started with the phone already sideways
  (WebKit bugs 336512 and 313800). Turning the phone upright and back cures it, and the button comes back to say so.

  *Five files beside the page.* Everything in `assets/brand` has to be published next to the play page: phones will not take
  a name or an icon from inside it. The iPhone part is under `[SW:UI:IPHONE]`.

- **Upgrades: off, 1 time or 3 times.** 2026-12-31, approved by the director from a clip. Players said the paper stopped them too often, and
  they were right: EF-1, EF-3 and EF-4 all arrive inside the first 40 to 80 seconds. The director asked for a setting. It is the
  UPGRADES switch on the front of the set, kept in `severe_weather_upgrades_v1` (`pickPlan`). 1 time, at EF-5, is the default;
  3 times is how it used to be. `PICK_PLANS` in `storm-picks.ts` says which sizes ask.

  *EF-5 has to be earned.* Bots that play well and use their powers reach it with 21 to 102 seconds left, usually about a minute.
  One that uses them a third as often got there in time in four rounds of six. One that never touches PULL, GUST or ZAP stops at EF-4,
  and one that stands about ropes out long before. So on 1 time a storm that is still smaller with a minute left is asked then
  (`onceBySeconds`), which the director chose over leaving those players without.

  *What it is worth.* On average a bot scored 115,000 on Off, 134,000 on 1 time and 295,000 on 3 times, so each setting keeps its own best
  (see above). Nothing is locked behind it: every county opens at 60% of its target.

- **Rubber County instead of Milk Run.** 2026-12-31. The director found the milk trail unsettling, so it is gone, code and all, and chose this. What the storm
  wrecks comes back as a bubble-gum copy that squashes, bounces six times from one standing thing to the next, and hits whatever is there.
  Three nearby buildings go at once as a sample. Never more than five at once, a new one at most every half second, one draw each.
  Kept for later: Big Ball of Town, Domino Day, Moon County.

  *It aims at the screen.* The first version bounced mostly behind the funnel. `rubberAim` now picks somewhere the player can see, and
  `BOING!` is written where the thing lands, because in the column with the scores it was counted into the chain reaction.
  Trees fill in, upright, when little else is up.

  *The cows bounce too*, three times, unharmed. A caught cow used to ride round for the rest of the storm, so with this picked the storm
  lets one go every second or two (`cowSpit`). Cow 17 sticks her landings.

- **Five more headlines.** 2026-12-28. The director saw the clip and approved publishing. Return to
  Sender, Gas Station Sushi, Trailer Magnet, Combo Meal and Milk Run (since replaced, see above), so there are eleven to be dealt from.

  *Milk Run instead of Double Trouble*, which was Twin Twister from the shop. The director agreed to swap it for something new.
  Caught cows spray milk behind the storm and whoever drives through it spins out. News crews spin too, and drive on.

  *Nobody is in the cars.* The news line says so the moment sushi is picked. The trailers' residents are at bingo.

  *A check that cried wolf.* `qa-counties` failed Bayou Bend about one time in four with "the contractors gave up". They had seven
  rebuilds standing and no plot left near that corner. It now fails only if there was room, or next to nothing was up.

  *Traffic.* There were twenty cars and no more. With sushi picked, one that has gone is followed by another after four
  seconds. The trailers are Prairie Junction's, in every county, and they never count towards a clean sweep.

- **Choose tomorrow's headline.** 2026-12-28, approved by the
  director from a clip. As the storm reaches EF-1, EF-3 and EF-4 the round stops and
  the paper offers three headlines. The one you take holds for the rest of the run. The
  director approved eleven of a list of twelve; these are the first six: Cattle Drive, Caffeinated,
  Insurance Fraud, Glass Funnel, Overtime, Tiny Terror. The other five are above. Hopscotch was turned down.

  *Three sizes and not five*, because EF-2 comes seconds after EF-1, and at EF-5 there is no
  time left to enjoy anything. A bot that wanders about got them at about 11, 40 and 80 seconds.
  Never in the first ten seconds, nor the last twelve.

  *Three are not quite what the list said.* Contractors only turn up after a clean sweep, which most runs never
  see, so Overtime books them on the spot and they bill you for whatever they finish. Every building is
  damaged before it falls, so Insurance Fraud pays only on damage at least two seconds old, and stamps those buildings.
  Tiny Terror hits at 80%, because without that it was worth two and a half of anything else.

  *Cattle Drive and the new cow.* The herd flies in her own poses (`flyPose`), and is the one place a cow is longer than a car,
  about 12 against 5.8: at her own size a wrecking ball is lost among the splinters. Still smaller than in the approved clip.

  *Against the shop.* Nothing is sold twice. Chaser Gearing adds 19% speed and stacks with Caffeinated. **Double
  Trouble is Twin Twister**, which is already in the Udder Value at 2,500, so it was swapped for Milk Run.

  Numbers and odds: `src/gameplay/run/storm-picks.ts`. Everything else: `[SW:GAMEPLAY:STORM_PICKS]`. A check that
  drives the storm itself sets `__SW_NO_PICKS__` first, or it will be stopped and asked to choose.

- **Launched cows fly like superheroes.** 2026-12-28, approved by the director ("Publish them"). His words: "Can we
  ragdoll the cows when they get launched? Not in a grotesque way. Maybe super hero flying pose or something?" and
  "any silly little cow slapstick humor that we can inject in is generally good."

  A cow in the air used to be a statue being spun. Now she flails for about a second, then strikes a pose: most of the
  herd one hoof out like a superhero, some swimming laps, some on their backs in the sun. Cow 17 has a red cape with
  her number on it, and the Cow-Cam is closer and stays 0.85 s after touchdown for the superhero landing. The herd lands
  dizzy, with stars. Flight paths, distances, scores and hay bales are as they were. `[SW:COWS:FLYING]`.

  *On the ground* ("rock both!"): the herd grazes, looks about, flicks tails and strolls. When the storm is close they
  panic and gallop in small circles, at most about 5 units from where they stood, so catching them is no harder: one
  test path in three counties picked up 5, 14 and 15 cows alive against 5, 14 and 14 frozen. Cow 17 does not run; she
  smirks at it. Only the nearest cows on screen get joints (14, 9 or 5 by quality). `[SW:COWS:HERD]`. Random herds no
  longer start inside buildings or in the creek. The Cow 17 of the opening keeps her face and coffee; her patches are
  now clean curves instead of saw teeth (`lcCoatMap`).

  *How.* A flying cow borrows a jointed copy of the same model (`SkinnedMesh`, 11 bones), still one draw for the herd.
  Joints are springs with stops, so nothing bends the wrong way. *Fixed on the way:* cows dropped by the storm kept
  whatever angle they hit the ground at, sometimes upside down, and being picked up was a jump cut to
  the far side of the funnel. The play page check now makes eight cows fly and land on their feet.

  *A new cow.* The director's words on the first two redraws: "like they are from minecraft", then "Alot of it is the cows
  looking cheap." The cows were shapes pushed together in code, and it showed at every seam. She is now one sculpted body
  with a painted sheet: approved by picture on 2026-12-28. `tools/asset-pipeline/sculpt-cow.py` sculpts, thins, unwraps,
  paints and weights her, and writes `assets/art/cow-*.webp` and the block at `[SW:COWS:SHAPE]`. Triangles: 5,232 up close
  (Cow 17 always, in the air), 2,432 for the herd, 500 past 165 paces, 700 sitting down for the rides and trains. The
  fountain and the terminal's winged cow are cast from the same shape. One draw each, as before.

  *Faces.* Panicked when picked up, smug in the pose, dizzy on landing; sunglasses for the sunbathers, goggles for the
  swimmers. They are painted on her own eyeball and muzzle (`cowDecal`), after the director saw patches in front of them:
  "the eyes look like the iris is a sticker trying to come off."

  *Size.* "they are huge! we should probably scale them better to the towns." Cow 17 was longer than a parked car (6.5
  against 5.8) and doubled in the storm. `COW_FIT` now makes the herd 3.3 long and Cow 17 3.8, and in the storm nobody is
  longer than a car. They are drawn further out than they are counted instead, clear of the funnel.

  The Cow-Cam swings round for the touchdown when an oak or a roof would be in the way (`airSwing`).

- **The round looks like the station that is covering it.** 2026-12-28. The menu was a TV station and the results a newspaper, but the
  round between them was dark glass panels with labels of 8 to 9.5px. The director chose a
  blend of two mockups: Channel 8 graphics while you play, the newspaper for a big moment.

  In play: one score bug (size and progress, clock, score), a news line that is only up while
  there is news, a square radar, a combo tag beside the storm, and inflow as a ring round the
  joystick. The clock goes red for the last 30 seconds. Growing a size prints a clipping
  (`[SW:UI:EXTRA]`), which waits its turn if a district's own clipping is up.

  Filming a real round showed up to four lines of text stacked over the news, and score words
  over the joystick. There is one line there now, and the most urgent one gets it.

  Moved: the three goals and the storm switch are on the pause card. Left for the results
  page: footage and Moo-Lah. Everything scales from one unit, `--u`, which follows the height
  of the screen. The pick-one-of-three screen from the mockups waits for the upgrades.

- **A county lasts the whole clock, and there is something after it.** 2026-12-28. The
  director's words, over an evening paper that read "Storm leaves after 2:19, out of things to
  hit": "it's fairly easy to finish destroying the whole map with time left in the clock."

  Measured, he was right by a minute. A bot about as good as he is cleared eight counties in 115
  to 149 seconds, one with three upgrades in 94 to 140, and then the storm starved in an
  empty county until the run ended itself, bonus goals and substations unclaimed.

  Every county now holds the same amount of wrecking, about twice what the smaller ones did
  (`src/gameplay/run/town-strength.ts`), and landmarks take half as long again. A small storm does not notice: the
  extra strength comes in as it grows, all of it at EF-5. The same bots now need 136 to 205 seconds and 118 to 187.
  When eight buildings are left, the scope points at them and the storm can no longer starve on its way there, which
  had been ending four runs in ten early, one of them with a minute to go. Finish the lot and it is a
  **clean sweep**: it pays by the second for the time left, goes on the county's record as a time to beat, and
  then the contractors arrive and start putting things back up, badly, for as long as the clock runs. If the
  storm finished out at the edge of the map they start at the nearest end of town and the scope points at them. Forty runs by
  both bots, in all ten counties: every one of them went to the last second.
  `[SW:GAMEPLAY:TOWN_STRENGTH]`, `[SW:GAMEPLAY:OVERTIME]`.

  *Beginners keep the game they had.* The first version made the town tougher for everybody, and it was the first-timers
  who paid: EF-3 at 84 seconds in Lincoln instead of 60, and a fifth off the score, when "I can't destroy the Ferris
  wheel" was already the first thing everybody said. Seven runs each by a bot that plays like one, live against now:
  Lincoln, EF-3 at 60 seconds and 58, 54,200 points and 54,900, 285 MOO-LAH and 284; Prairie Junction, 56 and 55,
  56,800 and 63,200, 303 and 302. It works by making a small storm's hits count for more, so a check that hits a
  building for a share of its `maxHealth` has to divide by `townHit(target)`.

  *Found on the way and fixed.* A goal that asks for five vehicles can no longer come up when there
  are fewer than five left. The HUD made the browser lay out the whole page a dozen times a frame
  (`[SW:PERF:HUD]`), and the objectives card was rebuilt on every one: together more than half of all the work
  the game did. In a busy minute of Lincoln the game's own time is 1.3 ms a frame where it was 2.9,
  with the new wreckage in it. **No phone has measured that yet.**

- **Things come apart into what they were made of.** 2026-12-28. The director's words: "Some
  of the landmarks or the red dots on the maps still blow up into boxes."

  They did: every landmark and every roadside stop in every county threw two dozen plain cubes,
  and a landmark under attack threw four more on every frame. Now everything built with the kit breaks
  into its own sections of wall and roof, with their windows, doors and signs still on them, framing
  sticking out and wallpaper on the back, and with nothing to draw for it (`[SW:VISUAL:BREAKUP]`; how
  it works is in `Docs/COUNTY_ART_KIT.md`). The tornado carries some of it round for a while. What is left
  of the famous things stays where it lands.

  *The first version was not good enough.* It grouped parts by where they were, so the gas station left four
  neat little boxes with roofs on, and walls came to rest standing on end. The director, before he had seen it:
  "Make sure these still look good. Otherwise they'll stick out like a sore thumb." Every kind of thing that
  can be knocked down, in all eight counties, has been looked at up close since, standing, going and gone, next to its
  neighbours, and the pieces redone until they passed. Lincoln's own shops, houses and barns keep their back windows
  and doors at the first knock, where everything on the far wall used to vanish at once.
  Also his: "I don't want to lose any little bit" of the artwork. Every standing thing in the nine
  counties that were not meant to change is the same shape, colour and place as in the live game, checked by hash
  and by picture.

  On top of that each has something of its own: Last
  Chance Gas goes up in a fireball, Hank's tanks are delivered by air to the nearest three buildings,
  Totally Legal Fireworks has its closing-down sale, water towers burst, silos spill, the
  Junction windmill takes off, and both big wheels come off their legs and roll through town, taking what is in
  the way. Lincoln's water tower had no damage stages at all, and has three.

  *Found on the way and fixed.* The two counties in the old art drop a placeholder ruin and swap it for a wreck
  once that has loaded. The placeholder was never let go of: 760 shapes left on the graphics card for every
  Grand Central that was flattened, and it has been so since the wrecks went in.

  *Measured.* One draw a building, two with a sign, sixteen buildings at most. Lincoln's busiest
  minute peaks at 556 draws and 532,000 triangles where it was 544 and 526,000.

- **Skyline Plaza is a city.** 2026-12-28. The director's words: "We need to fix skyline plaza
  also. I know you mentioned it but I don't want to forget."

  148 things to wreck: glass towers, old stone ones, office blocks, walk-ups over shops, a theatre
  row, a square with a cow balloon tied down in it, a park, a building site eleven years late, and an elevated
  railway through the middle with a train on it. Towers lean toward the storm and spring back. When
  a substation goes, a quarter of the city goes dark with it. A tower comes down top half
  first, in one piece, into the street. Anything between the camera and the storm turns to mesh, so
  the storm is never lost behind a bank. Window cleaners leave by umbrella.

  *How it is built.* `[SW:COUNTY:TALL]` is the tower half and is shared; `[SW:COUNTY:SKYLINE]` is
  the city. Both are in `Docs/COUNTY_ART_KIT.md`.

  *Measured.* From 81 spots, storm on, SHOWCASE: 261 draws and 342,000 triangles in the middle,
  450 and 530,000 at the busiest. Lincoln is 312 and 366,000, and 505 and 546,000. **No phone has run it yet.**

  *Found on the way and fixed.* The menu showed streaks where a painted sky met itself behind the
  camera, in every art county.

- **The rides are being ridden.** 2026-12-27. The director's words: "what do you think
  about moveable objects like the Farris wheel and carousels moving like they're actually
  being used?"

  Cows ride everything there is to ride: 15 in Lincoln, 8 in Prairie Junction, 21 in Grain
  Belt, 105 at the State Fair and 33 in Pelican Key. The rides that only stood there run
  now: the bumper tractors, the kiddie rocket, the mechanical bull, the claw machine and
  both high strikers, and there are cows going down the two slides. Every ride works harder
  the closer the storm is; Lincoln's wheel and carousel used to turn at one speed whatever
  was coming. When a ride is hit they all leave by umbrella, land on their feet, and the
  evening paper counts them. If the storm comes back for one, up she goes again.

  There is a band organ. It is an original waltz, made by `generate-storm-audio.mjs`, and it
  belongs to the nearest ride still up: louder as you come closer, faster and sharper as the
  ride speeds up, and when the ride goes it runs down like something somebody unplugged.
  The storm's own music steps back for it.

  *How it is built.* All of it is in `[SW:RIDES]`, one line a ride; how to add one is in
  `Docs/COUNTY_ART_KIT.md`. One mesh draws every passenger and two more the ones who got off.

  *Measured.* At the State Fair, the worst case, it adds 5 draws and 3,000 to 13,000
  triangles to a view; in Lincoln 3 draws and up to 6,000. The page is 0.35 MB bigger, nearly
  all of it the waltz. **No phone has run it yet.**

  *Found on the way and fixed.* Carousel horses ran backwards. The bumper tractors had a
  solid roof, so nobody had ever seen one from the play camera.

- **Six more counties, drawn the way Lincoln is.** 2026-12-27. The director's words:
  "expand the new artwork to the other counties" and "we had a costal area as well".

  Prairie Junction is a rail town with a windmill and a rodeo. Grain Belt has concrete
  silos, a foundry with its rows of houses, and the harvest expo. State Fair is a midway
  at dusk with every bulb on. Bayou Bend stands on stilts beside a harbor. Pelican Key is
  an island with a boardwalk and a pier. Port Delta has cranes, a tank farm and a container
  ship. Each has its own land, roads, sky, water, about 150 things to wreck with four
  stages of damage each, its own signs, its own buildings in the evening paper, and a new
  photograph in the morning one. The coast is real water: it has shallows and foam, it
  boils under a storm, and boats ride it.

  *How it is built.* One plan object a county, and shared code that does the work:
  `Docs/COUNTY_ART_KIT.md`. `artOn()` now means "drawn with the kit" and `lcActive()` means
  only Lincoln; about 75 places that asked the second question meant the first.

  *Measured.* From 81 spots a county, storm on, SHOWCASE: Lincoln's middle view is 315
  draws and 366,000 triangles and its busiest 505 and 542,000. The new six run 255 to 307
  and 276,000 to 335,000 in the middle, 446 to 475 and 409,000 to 493,000 at the busiest. A
  test player's whole runs score 14% more than in the stock towns and pay 3% more. In all
  six, with all three storms, everything can be wrecked and every bonus goal finished.
  Lincoln and Metro are pixel for pixel what they were. **No phone has run it yet.**

  *Found on the way and fixed.*
  - The scar the storm leaves was drawn for a map 900 wide on one 800 wide, so it drifted
    away from the storm, by 25 units at the edge. In Lincoln too.
  - Replaying a county never gave the old one's memory back: 1,600 shapes a run in a stock
    county, 100 in Lincoln. `[SW:WORLD:TAKE_DOWN]`; five starts in a row are now level.
  - Pelican Key's second bonus goal could not be done. It wanted two substations blacked
    out a minute before there are any. It is two boulevard signs now.
  - "Set off 3 chain reactions" could be lost before it was asked for, by using up the
    county's four too early. They count from the start of the run now.

- **Real sounds, and the two menu screens that were missed.** 2026-12-27. The
  director's words: "at some point we need to add the correct sound files for this", and,
  over a picture of the old storm picker, "yes and we missed this in the menu".

  *The sounds* start from recordings now: a train close by in the desert for the tornado,
  Louisiana rain, hail, a field in Texas in a wind, close thunder, a real siren test, a
  real cow. All CC0, 64 files and under 3 MB, kept in `assets/sounds` with who made each
  one in `sources.json`. `scripts/generate-storm-audio.mjs` cuts and layers them at 32 kHz;
  it was 16. Nothing is fetched during a build any more, which is what had been failing
  builds with HTTP 503. Each storm has its own background (`[SW:AUDIO:STORM_BEDS]`) and
  each of the nine buttons its own sound. Flashes inside a cloud are followed by thunder.
  Landmarks, the wheel and the carousel come down for three seconds, not half of one.

  *What was wrong and is fixed.* Every caption on the ticker turned all other sound down
  by more than half, and there is nearly always a caption up: the game had been playing at
  under half volume. A sound asked for by a name that did not exist played falling rubble,
  so GUST, the tornado warning in the opening and buying something in the shop were all a
  wall coming down; `verify-qa-package` now fails on that. The old thunder, rumble and moo
  sat below 60 Hz, which a phone speaker cannot play. Houses, barns and parked cars were
  all filed as brick. Four cars drove into the parked storm behind the opening, so every
  run began with 241 points and four crashes over the farm. The play page's sound was
  Opus, which iPhones before iOS 18.4 cannot open; it is an MP3 now, and
  `alignStormAudio()` takes out whatever delay the browser adds.

  Levels were set by rendering the game's own mix from the game's own calls and measuring
  it, not by ear: about -19 LUFS in an ordinary minute with the buttons 5 to 13 dB clear
  of the background on a phone speaker. **Nobody but the director has listened to it.**

  *The screens.* Changing storm and choosing a county were the two pages still in the old
  neon. The picker is three posters with what each button does (`[SW:UI:STORM_PICKER]`),
  and each storm says something when it is tapped. The counties are the paper's weather
  page (`[SW:UI:WEATHER_MAP]`): one map of all ten, stars and locks on it, and a shut
  county says what opens it. Both reach the edge of the screen beside the camera hole.

- **Grow, then wreck it. The radar, the money and the other two storms.** 2026-12-27.
  The director's words: "a few play throughs gives you so much money", "everyone says
  the same thing on their first run. Awe, I can destroy the Farris wheel", "I've also
  been told the radar sucks", and "can we make the other storms look more realistic?"

  *Why nobody could take the Ferris wheel.* It was locked to the clock. Rides opened in
  the last minute, landmarks in the second, and nothing on screen said so. Growth was a
  fiction too: weak, average and strong drivers all became an EF-3 at about 65 seconds
  and an EF-5 at about 125. Now size is earned by wrecking things (`EF_LADDER`, points of
  damage), and the big things ask for a size and never for a time (`SIZE_NEEDED`: signs
  an EF-2, rides and landmarks an EF-3). They wear a padlock with the size on it until
  then and a gold arrow after, a meter shows how far the next size is, and the game says
  what has just opened. The last minute still lifts everybody to EF-3, so a bad run gets
  its wheel. Bots in Lincoln: random driving reaches EF-3 in 30 to 75 seconds, driving at
  the nearest building in 30 to 45.

  *The money.* Runs paid 530 to 1,330 against a 6,450 shelf. Pay now comes from damage on
  a falling curve, plus the grade, plus stars the first time only (`run-pay.ts`), and the
  shelf is 13,350. A run pays about 160 to 460, and up to 730 the first time every star
  falls. Two things were paying for nothing: standing still until the clock ran out, and
  the same stars again on every visit.

  *The radar* keeps the storm in the middle, so where a mark sits is the way to push the
  stick. It shows five kinds of thing, has a key, and points off the edge at what is
  further away.

  *The storms* were a flat disc with a cone and a see-through bowl. They are volumes now:
  every pixel walks a ray through a rule for how thick the air is, at half size, for
  about a tenth of the frame (`[SW:STORM:FORMS]`). The supercell is a striped updraft
  under a ragged deck with a hail shaft and cold mist; the derecho is a shelf cloud that
  swings to face its travel. Roofs are read off a picture of the town from above, so a
  house stands in the rain and not behind it. Their six buttons are new.

  Worth knowing: a hit that travels (SWEEP, BURST, BLAST, BOLT) waits on the effects
  clock, `lcFxTick`. That clock used to run in Lincoln only and now runs in every county.
  Bots in four counties are what caught it, so try new storm work outside Lincoln too.

  What was wrong and is fixed. A parked storm did no damage. The pause button in the run was labelled as the collapse button.
  The papers announced a tornado whatever was coming, reported a storm that had
  flattened the county as one that "lost interest", forgot the courthouse on a long run,
  and photographed it as a pile. It is now photographed as it stood, going over.

- **The Moo-Lah shop, both newspapers and the start screen.** 2026-12-26. The
  director's words: "redo the add ins from the moo-lah shop and the rest of the
  presentation items. The starting newspaper and ending ones".

  *The shop* is a showroom with the real storm in it, and anything can be tried on
  before it is bought. All six add-ins and all seven looks now change something you
  can see from the play camera. *The Daily Warning* lands before a run and holds the
  clock until it is put down: 31 editions over the ten counties, plus three that
  remark on how last time went. *The Evening Dispatch* is written from notes the run
  keeps, with a photograph of the biggest thing that came down, taken as it fell. The
  start screen shows the same morning paper folded and the storm as it is dressed.
  The stop card and the pause card match. The play page opens on that start screen;
  its old first screen is at `#look`.

  What was wrong and is fixed. Twin Twister could be bought but not used: it went to
  the bench behind three add-ins nobody owned, with no way to swap. The loadout reset
  every time the game reopened. Twin Twister never damaged anything, because it looped
  over a `buildings` list that does not exist. The neon funnel reward was painted over
  at the start of every run. The shop said PULL lasted 2.2 to 3.4 seconds and GUST hit
  for 180 to 260; the game does 2.5 to 3.8 and 90 to 160, and now says so. The results
  page printed Lincoln's three districts in every county.

  Adding to the papers is a one-line job: `PRESS_MORNING` for mornings,
  `PRESS_LANDMARKS` and `PRESS_LEADS` for evenings. There is no length to count.
  `pressFit` sets each page in the largest type its screen has room for, and cuts the
  story from the bottom if that is still small, so put the joke first.

- **Lincoln County rebuilt, and put back into source.** 2026-12-23 to 26. Played by
  the director as a page on his phone and approved round by round.

  What changed in the game: new art for every building, vehicle, sign, prop and
  tree; Hart Farm; four marked landing pads off the road; a 16-second Moo Brew
  opening filmed in the playable county; new PULL, GUST and ZAP effects; sidewalks
  that stop at the road, painted crosswalks and a railroad. Launching Cow 17 with
  GUST and the three-shop Moo Brew order are new to play. Measured per press: PULL
  about 690 points (unchanged), GUST 115 to 250, ZAP 115 to 370.

  What was wrong and is fixed: rain ran upward, in every county. The news
  helicopter flew up to 178 degrees off its own heading, also in every county. ZAP
  could never chain, because poles stand 80 apart and it reached 78. Most flying
  debris was black. One pickup sat inside a store. The windmill stood in the barn
  wall. Cars blinked out when the storm took them; now they are flung.

  Why it had to be put back: the work was done inside a packed copy of the game,
  so the source stayed three months behind and every tool that read it was wrong.
  The packed page is now built from source by `scripts/build-playtest.mjs`, and the
  result was compared with the live page line by line before the copy was retired.
  The 128 models and all of `src/` turned out to be identical in both.

- **The four menu cosmetics, promoted off the NOT IN list by the director.**
  2026-09-05. All four measured rather than eyeballed, and each had a cause worth
  keeping:

  **The scope's cloud was clipped** because `.tv-card-canvas` had `min-height: 0`
  and collapsed to whatever the type left over — measured at **416x39 inside a
  442x155 card**, a 10.7:1 letterbox with no vertical room. It has a floor now,
  46px, chosen by measurement: at 58 the card's content ran 166px in a 155px box
  and pushed CHANGE STORM FORM out through the bottom.

  **The `SKIN` legend** lost its colon when it was split in two so the skin name
  could carry the skin's own colour, and it was drawn at `h * 0.03` — straight
  through the cloud. It reads `SKIN:` again, and the storm now gets a reserved
  band above it. Moving the text alone just moved the collision to the bottom of
  the picture, which is how the second attempt was caught.

  **The studio channels' sliver** was a measured gap: the channel view sits inside
  the screen's padding and covered the picture area **12px short each side and 5px
  top and bottom**, so the live county kept moving in those strips. A spread-only
  box-shadow paints exactly that margin in the studio's own black.

  **The county slip's empty paper** was ~30px of blank newsprint between the
  TARGET line and the button on a 1365x768 frame, worse the taller the frame.
  `align-items: start` on the grid fixed it and **broke the other card**: the
  classifier's scope is `flex: 1 1 auto` with a percentage max-height, so with no
  stretched row to resolve against it grew to 267px and pushed its own storm name
  and button off the screen. Only the slip shrinks now — `align-self` on the
  county card alone. The regression was caught by looking at the whole menu after
  a fix that measured clean.

- **The campaign got an ending, a reward for its stars, and a dressed finale.**
  Director asked for campaign polish and then took all three, 2026-09-04.

  **Metro was the emptiest region while being the climax.** Its three counties
  were models on an empty apron with no authored ground geometry at all --
  measured at 8 / 9 / 6 scenery objects against Coastal's 40 / 27 / 11, with
  Broadcast Heights the barest world in the game at 150,000 points. Now a street
  grid and plaza, a rail yard with sleepers and containers, and a dish farm with
  guyed masts. A first pass put Rail Terminal on 199 meshes, against a stated
  invariant of that region; `campaignInstancedGroundPart` brought it to 22 / 19 /
  17 -- inside the range the other seven counties occupy -- carrying 89 / 199 /
  73 visible instances. Verified numerically after the framing fought the fog
  three times: nothing buried, nothing floating, everything inside the envelope
  Coastal already uses.

  **The season now ends.** `campaignIsComplete()` is the state that did not
  exist, and the Evening Edition runs a special edition on the tenth county:
  career totals, best grade on record, Cow 17's flights. Grades are ranked, not
  string-compared -- a career of B, B, A reports **B** under a plain maximum and
  A under the ranking.

  **The thirty stars buy three skins that MOO-LAH cannot.** SIREN AMBER at 8,
  DOPPLER VIOLET at 18, WHITEOUT at 30, refused for sale at any price and never
  written into `unlockedSkins`. Gates hold exactly at their boundaries (7 locked
  / 8 owned, 17 / 18, 29 / 30). Testing the reset found a real hole: ownership of
  a star skin can go **backwards**, and the funnel kept wearing WHITEOUT at zero
  stars because activeSkin lives in a different storage key from the campaign
  save. `swRpgActiveSkinKey()` is now the single answer to what is on the funnel.

- **Three things the campaign map was computing and not showing.** Director asked
  for campaign polish, 2026-09-04. Measured rather than guessed: (1) every one of
  the ten counties carries an authored brief, `renderCampaignMap` wrote it on
  every render, and the element had inline `display: none` — none of them had
  ever been read; (2) `#campaignStarTotal` was a phantom id, so the campaign star
  total was computed and written to nothing; (3) the star pills sat **on top of**
  their own county names — measured at 44-63% of every Heartland label covered
  and ~25% on the third Coastal and Metro ones, rendering as "LI[★ 3/3]OUNTY".
  The brief now shows in the map cartouche, the star total is a pill in the map
  header, and the stops sit below their names with **0% overlap at all four
  landscape viewports the project targets** (932x430, 1365x768, 915x412,
  1280x540), every pill inside the map bounds.

  The pill fix cost four wrong attempts and the reason is worth keeping: the
  positions are percentages of a box the SVG is letterboxed inside, so I tried to
  anchor them to the laid-out labels instead. Reading a label's rect forces the
  layout that moves it, and the applied styles and the reported rects then
  disagree in a way that looks exactly like "the change did nothing" — three
  times running. Twice inside that, a top-level `const` declared beside a
  function that `loadCampaignProgress()` reaches during script evaluation threw a
  TDZ error at load; function declarations hoist, so the page half-worked and the
  pills silently fell back to their CSS percentages. **In this file, state a
  load-time path can reach must be `var`.**

- **The landscape lock got the half that makes it work, and a guard.**
  2026-09-04, straight after the lock itself. Two gaps. `screen.orientation.lock`
  rejects with a SecurityError outside fullscreen on Android Chrome and we never
  requested fullscreen, so the web lane was **all gate and no lock** — able to ask
  a player to turn the phone, never to keep it turned. And nothing anywhere
  checked the decision, which is exactly how a portrait harness viewport survived
  for months. Now: fullscreen is requested on the two gestures a player already
  makes (GO LIVE ON AIR, and tapping the stand-by card, which is itself the
  button and says so); the lock is re-asked on the far side of
  `fullscreenchange`, because the attempt made before fullscreen is precisely the
  one that failed; the native shell is skipped, since the manifest already has
  it. `scripts/verify-orientation-lock.mjs` (12 checks, wired into the full-round
  workflow) asserts the manifest string, six code paths, and that **every**
  viewport in `scripts/*.mjs` is wider than it is tall. Proved live: tapping GO
  LIVE ON AIR puts `document.fullscreenElement` on `<html>` and starts the run;
  the card shows `TAP ANYWHERE FOR FULLSCREEN` and going fullscreen works from
  it; with `Element.prototype.requestFullscreen` deleted — standing in for iOS
  Safari — the hint does not appear and tapping is harmless; rotation
  suspend/resume is unchanged (0.00s of clock over 2.5s gated). The verifier was
  proved able to fail three ways — portrait viewport, portrait manifest, lock
  request removed — before it was trusted.

- **Landscape is now the only orientation, and the harness finally tests it.**
  Director's call, 2026-09-04. The Android manifest had said `sensorLandscape`
  all along, so the shipping APK was never in portrait — but nothing else in the
  project knew. The browser build had no lock and no fallback, so a phone held
  upright there got the menu camera's arc pointed at empty cloud and a HUD built
  for a 2.2:1 picture squeezed into 0.46:1. And `scripts/qa-play-full-round.mjs`
  drove every evidence run at **430x932**: the one automated playtest we trust
  was playing the game in an orientation the app cannot be in. Three parts: the
  manifest lock stays and is now written down as a standing rule; the web lane
  asks for `screen.orientation.lock('landscape')` and, when the browser refuses,
  raises a stand-by card and suspends the run rather than dealing a hand nobody
  can play; the full-round harness moved to 932x430. Proved live rather than
  reasoned: the card shows and is the topmost element in portrait, is `display:
  none` in landscape, a mid-run rotation drops `runActive` and freezes
  `runTimeRemaining` at 0.00s over 2.5s, and rotating back resumes at the
  control's rate (3.05s vs 3.48s of clock over ~4s wall — no catch-up). The bot
  and QA lanes are ungated so they are never answering a card instead of the
  game. No visual baseline moved: all three baseline viewports were already
  landscape.

- **The menu stopped being a launcher with a TV border.** Director's read,
  2026-09-03: the first screen did not have the vibe of the rest of the game. It
  was a 2020s dark-mode glass dashboard — cyan on slate navy, blurred panels, a
  geometric webfont — wearing a 1982 cabinet as a picture frame. None of that
  hue, material or type appears anywhere else in the game. The cabinet itself was
  already fully built in the markup; it had been demoted to a border.
  **Palette and type.** Two identical panes of glass became two materials that
  already exist in this world: the county card is a wire dispatch (newsprint, the
  results broadsheet's own serif, a red stamp, a monospace ruled band) and the
  classifier is a radar scope in green phosphor. The scope shows a radar RETURN,
  not paint — the funnel is drawn in the tube's phosphor and the equipped skin
  names itself in the label, in its own colour, because a scope cannot show what
  colour something is.
  **The live county behind it.** Nearly free: the world was already built and
  rendering while the menu was up (303 objects, loop running) behind an opaque
  black sheet. The sheet is transparent, the walnut is an inset frame, and a menu
  camera flies a slow arc on its own clock. Framing was measured, and elevation
  mattered more than projection — a steep look-down put the funnel numerically
  high in frame but showed the top of the cloud, which reads as a grey disc.
  **The channel metaphor was already built.** `switchTvChannel` fires the static
  burst, turns the knob, blooms the incoming view and retags the channel. It only
  had to survive the transparent tube, and it did not at first: CH 6's storm cards
  became washed-out panels over a moving 3D county. The studio channels black the
  feed out now, which is what a character generator did in 1982.
  Two of my own mistakes, both found by looking rather than reasoning: a
  `background:` shorthand followed by `background-image:` wiped the paper and put
  black ink on a dark tube, and `git add -A` swept a screenshot probe into a
  commit and desynced the inventory (`*.tmp.mjs` is gitignored now).

- **CI has an owner and, more usefully, a signal that arrives.** Director's call,
  2026-09-02. Three parts, and only the first is a promise: an operating law in
  `AGENTS.md` (CI is owned by whoever pushed and is checked *before* claiming
  work is done, not when someone asks); `.github/workflows/ci-alert.yml`, which
  opens an issue in this repository when a watched workflow fails, comments on
  the same issue for consecutive failures rather than burying the first, and
  closes it with the commit that fixed things; and `scripts/ci-status.sh`, which
  the SessionStart hook runs after syncing so every session opens with the state
  on screen.
  The name was never the missing piece — nothing was unassigned either time this
  bit us. Red waits to be discovered, and both supports exist so the law does not
  rest on anybody's diligence.
  Cancelled runs raise nothing: half of the bad night was runs cancelling each
  other under `cancel-in-progress`, and an issue per cancellation is noise on top
  of noise. `AGENTS.md` states that half plainly instead — a burst of pushes is a
  decision to skip the gate.
  Deliberately not reported: "workflow X has not run against HEAD". Two of the
  three are path-filtered, so a docs commit legitimately leaves them behind and
  that line would fire on most commits and become the thing everyone learns to
  skip — the exact failure this is meant to prevent.

- **Device playtest, 2026-09-02 — the first real confirmation of the whole
  stretch.** Everything built since the design review had been verified against
  a scripted driver at 2fps and against arithmetic. The director's run on
  `1f90d0b` confirms it on real hardware:
  **Funnel integrity never bit.** INFLOW read 100% at 65s and again at 130s, in a
  run that scored 137,963. The mechanic punishes coasting and does not touch a
  player who is landing hits — which was the design intent and is now observed
  rather than argued.
  **The economy model was accurate.** Predicted ~1,078 for a 127k run; measured
  **+777 payout, bank 1,243** for a 138k run. Against the 6,450 catalogue that is
  5.2 runs to own everything — the runway the repricing aimed at.
  **The ladder is walked, not jumped:** EF-4 at 65s, EF-5 at 130s, both a few
  seconds after their district boundaries, which is the stepper's 2.5s dwell.
  **The payout line, the challenge kinds and the loadout all render on device:**
  `PAYOUT: +777 MOO-LAH · BANK 1,243`, `CHALLENGES: 2/3`, `NEON FUNNEL EQUIPPED`.

- **The three defects the device run exposed are fixed.**
  **The bovine stats printed impossible numbers.** `Airtime: 4267.4s` in a
  180-second round, and `Longest Flight: 19123 yd` — seventeen kilometres. Both
  were real: `combinedAirtime += dt` summed across every airborne cow at once,
  and `flightDistance += hypot(...)` accumulated *path length* every frame, so a
  cow orbiting the funnel built an odometer rather than a throw. The card now
  reports **Best Hang Time**, the longest single flight, and longest flight is
  **displacement from the launch point** — which is what "how far did it go"
  means, and is bounded by construction: the orbit radius is 9-16 units, so
  parking the storm can no longer inflate it however long a cow circles.
  Career storage went to schema 2 and drops any `longestFlight` written by an
  older build: those were path length, so a stored best of seventeen kilometres
  is a record no honest flight can beat, which makes the stat dead rather than
  merely wrong. Every other career counter is a sum or a tally and survives.
  Measured after, on a real round: 9 cows relocated in 22 s, best hang 0.42 s,
  longest flight 41.4 m (45 yd), combined airtime 14.7 s — each figure inside
  what the run and the map physically allow.
  **The results card cut its own footer off.** `.results-card` caps at
  `min(560px, 100dvh - 16px)` and was `overflow: hidden`, so anything past the cap
  was silently lost — on a phone held sideways the Bovine Situation Report's last
  lines sat under the button row with no way to reach them. The body scrolls now
  and the masthead and buttons stay pinned, so nothing can hide behind them.
  Measured at 900x412: 108 px of content below the fold, reachable.
  A card that looks finished is exactly the one a player never scrolls, so a
  **CONTINUED BELOW ▾** cue appears only when the body actually overflows and
  hides again at the end — the newspaper's own way of saying it.
  **The district breakdown read as per-district and was cumulative.** It now
  prints the deltas. Boundaries that a short run never crossed are clamped to the
  final score, so roping out in district 1 credits district 1 with the whole run
  rather than a finale that never happened. Verified: cumulative 12,750 / 48,250
  / 116,500 prints as 12,750 / 35,500 / 68,250, which sums back to the total.

- **CI has an owner and, more usefully, a signal that arrives.** Director's call,
  2026-09-02. Three parts, and only the first is a promise: an operating law in
  `AGENTS.md` (CI is owned by whoever pushed and is checked *before* claiming
  work is done, not when someone asks); `.github/workflows/ci-alert.yml`, which
  opens an issue in this repository when a watched workflow fails, comments on
  the same issue for consecutive failures rather than burying the first, and
  closes it with the commit that fixed things; and `scripts/ci-status.sh`, which
  the SessionStart hook runs after syncing so every session opens with the state
  on screen.
  The name was never the missing piece — nothing was unassigned either time this
  bit us. Red waits to be discovered, and both supports exist so the law does not
  rest on anybody's diligence.
  Cancelled runs raise nothing: half of the bad night was runs cancelling each
  other under `cancel-in-progress`, and an issue per cancellation is noise on top
  of noise. `AGENTS.md` states that half plainly instead — a burst of pushes is a
  decision to skip the gate.
  Deliberately not reported: "workflow X has not run against HEAD". Two of the
  three are path-filtered, so a docs commit legitimately leaves them behind and
  that line would fire on most commits and become the thing everyone learns to
  skip — the exact failure this is meant to prevent.

- **Device playtest, 2026-09-02 — the first real confirmation of the whole
  stretch.** Everything built since the design review had been verified against
  a scripted driver at 2fps and against arithmetic. The director's run on
  `1f90d0b` confirms it on real hardware:
  **Funnel integrity never bit.** INFLOW read 100% at 65s and again at 130s, in a
  run that scored 137,963. The mechanic punishes coasting and does not touch a
  player who is landing hits — which was the design intent and is now observed
  rather than argued.
  **The economy model was accurate.** Predicted ~1,078 for a 127k run; measured
  **+777 payout, bank 1,243** for a 138k run. Against the 6,450 catalogue that is
  5.2 runs to own everything — the runway the repricing aimed at.
  **The ladder is walked, not jumped:** EF-4 at 65s, EF-5 at 130s, both a few
  seconds after their district boundaries, which is the stepper's 2.5s dwell.
  **The payout line, the challenge kinds and the loadout all render on device:**
  `PAYOUT: +777 MOO-LAH · BANK 1,243`, `CHALLENGES: 2/3`, `NEON FUNNEL EQUIPPED`.

- **Three defects the device run exposed** (recorded, not yet fixed):
  **The bovine stats are impossible numbers.** `Airtime: 4267.4s` in a 180-second
  round, and `Longest Flight: 19123 yd` — seventeen kilometres. Both are real:
  `combinedAirtime += dt` sums across every airborne cow at once (35 of them),
  and `cow.flightDistance += hypot(...)` accumulates *path length* every frame, so
  a cow orbiting the funnel racks up an odometer rather than a throw distance. The
  card labels promise a run figure and a displacement and deliver a sum and an
  odometer. A comedy stat stops being funny when the number is obviously broken.
  **The results card is clipped in landscape.** The Bovine Situation Report's last
  two lines — "Cow injuries: 0 · Cow dignity: Under review" and the Moo Brew
  disclaimer — sit behind the button bar.
  **The district breakdown still reads as per-district and is cumulative**
  (23,646 / 105,920 / 137,963, where the last number is just the final score).
  Flagged in the design review, still unfixed. Subtract, or label them as totals.

- **The counties ask for different things now.** Thirty challenge slots across
  ten counties ran three sentences with the nouns swapped. A challenge now names
  a **kind** — props, chain reactions, substations blacked out, landmarks
  shattered, vehicles totalled, or a rotation combo to reach — and the kinds read
  counters the run already keeps, polled once a frame from `updateObjectives`
  rather than pushed from every damage site.
  Two placement rules are enforced in code because both failures would be
  invisible to the player: substations are shielded until district 2 and
  landmarks unlock there, so a `grid` or `landmark` challenge in district 1 falls
  back to the district pool; and a world holds exactly three substations and two
  landmarks, so those targets are clamped rather than trusted.
  Progress counts from the moment a district opens — verified with the control
  that matters: entering district 3 with 50 chain reactions already banked gives
  progress 0, not an instant completion.

- **The dispatch cards have something to show.** Two cards on the front door held
  four lines of text apiece and ~450px of empty panel each on a phone. Both now
  draw from data the menu already has: a county plan with its three districts,
  deterministic lots, the crossroads and a touchdown marker from the county's own
  spawn; and the selected storm's profile — wedge, anvil, or a shelf cloud with no
  funnel at all for a derecho — in the equipped funnel skin, which is the only
  place outside a run where a bought skin is visible. No asset ships for this and
  a new county gets a picture for free.
  Drawn once per menu refresh, not per frame. The bitmap is sized to its box
  first: a fixed 320x200 canvas stretched into the card's real 176x645 box turned
  the funnel into a lollipop on a stick, measured rather than guessed.

- **The phase-6 UI bridge read eleven names that do not exist.**
  `phase6ReadLegacySnapshot` guarded every field with
  `typeof someName !== 'undefined' ? someName : fallback`, and all eleven were
  fictional — `remainingSeconds`, `score`, `isGamePaused`, `districtStages`,
  `currentDistrict`, `scorePopups`, `rampageLevel`, `districtBannerVisible`,
  `resultsCardVisible`, `campaignStarsEarned`, `currentEfRating`. So the "lexical
  bridge from the accepted live HUD runtime" reported 180 seconds remaining,
  score 0, combo 1.0, EF-0 and PINE RIDGE for the whole life of every run, and
  the typeof guards are exactly why it never threw. The modern shell's legacy
  adapter attaches to this, so it was live infrastructure reading nothing.
  Now reads the real globals. Verified with a movement control rather than one
  sample: score, remaining time and district name all change between readings,
  which a constant-returning bridge cannot do.
  Two dead clauses of the same ghost went with it. The satellite vortex's "free
  at EF-3" path could never fire — and rather than wire it to the real rating, it
  was removed: that would hand every run a 1,200 MOO-LAH loadout upgrade for
  nothing at the second district.

- **The run's payout is finally visible, and the next phantom id fails the
  build.** `updateHudMoolah` has written `+N MOO-LAH (BANK: …)` to
  `#newspaperMoolahEarned` since the economy shipped, and that element never
  existed, so every run banked its payout in silence and was then offered a shop
  button for money the player was never told they had earned.
  This was the **second** bug of exactly this shape — `#resEfRating` was read by
  the rating line and never present, so every paper ever printed said EF-0,
  including EF-5 runs graded S+. Neither had a failing test, a console error or
  any symptom beyond a number that was quietly wrong.
  `pnpm verify:results` now compares what the results path writes against what the
  document defines: 5 functions, 40 element writes, 201 defined ids, refusing to
  pass if either scan comes back suspiciously small, and proven able to fail.
  One writer, not two: the first version of the fix also wrote the line from
  `refreshNewspaperResults`, which produced the right number in the wrong format
  because `finishRun` calls `updateHudMoolah` after it and the last writer wins.

- **A run can now be lost: funnel integrity and rope-out.** Until this, exactly
  one in-game path ended a round — `runTimeRemaining <= 0` — so a run could be
  scored but never lost, which capped how much any other tuning could matter.
  The storm is now fed by destruction: hit something and the funnel holds, coast
  and it starves; at zero it thins, lifts, and the paper prints a rope-out with
  the time the storm held.
  Three rules keep it fair, each a refusal of a harsher option and each with a
  test: it **arms on the first hit** (so the opening cinematic, which runs on this
  same clock, and the drive to the first street cost nothing), a **3.5s grace
  window** covers ordinary travel, and **damage always refills**, so the
  counter-play is the thing the game is already about.
  Drain rises with the district — 5.5 / 8 / 11 per second — putting the pressure
  on the blackout finale. Softened from 6/9/13 on evidence, not feel: the
  autoplay driver had a measured 10-second stretch scoring nothing in district 2
  and survived it, while the same stretch in district 3 ended its run.
  Rules are pure and unit-tested (`src/gameplay/run/integrity-system.ts`, 11
  tests, proven able to fail — disabling the drain fails 5). Verified live in the
  packaged build with the control first: 9 seconds of sitting still while unarmed
  left integrity at 100; armed with one hit and idled, the critical warning fired
  and it roped out at 19.0s against a designed 19.2, results overlay up, headline
  and copy correct, zero page errors.
  The meter lives in the telemetry strip rather than the title card, because the
  title card collapses and a run that can be lost must never hide why.
  **Consequence worth knowing:** the autoplay driver used to random-walk, and a
  random walk starves — it roped out in CI with 23.6s left. It now steers at the
  nearest live target, which is what a person does; rope-outs are recorded in the
  report either way. Two steered runs since: **full 180s both times**, 62,299 pts
  with integrity never below 97.3, and 50,602 pts with a low of 59. That is the
  shape the tuning was aiming for — it bites during a lull and does not touch a
  player who is landing hits. If a future change makes the driver rope out again,
  read it as a signal about the tuning, not as a flaky test.

- **Three slots against six upgrades, and a shop worth six runs.**
  The Storm Triangle had three slots and exactly three upgrades, so the "loadout"
  was whatever you had bought. The pool is now six, no two doing the same job:
  two abilities, one that changes what the storm is (TWIN TWISTER), one that
  changes how it moves (CHASER GEARING, +19% ground speed) and one that changes
  how long it lives (DEEP INFLOW, 35% gentler drain). The shop refuses to swap
  for you — which upgrade to bench is the decision.
  `swRpgUpgradeActive` now means owned **and** slotted; `swRpgUpgradeOwned` is
  what it used to mean. TWIN TWISTER read the store directly and so was free
  forever once bought; it goes through the same gate as everything else now.
  **Prices, measured both sides.** Before: a 127,649-point run paid at least
  4,211 MOO-LAH against a 2,175 catalogue — one run bought the store twice. After,
  replaying that same run in the packaged build: **1,078 against a 6,450
  catalogue**, six good rounds to own everything, with the two top items out of
  reach of any single run. The live payout carries its remainder now instead of
  flooring it: at the old divisor a 600-point award lost 0.2 of a coin, at this
  one it would have lost nearly half of every award and the divisor would not
  have been the rate actually paid.
  **The drift that made this dangerous is now guarded.** The shop is described
  twice and the two tables disagreed — the page shipped four upgrades while the
  unit-tested table carried three, so the tested half was not the shipped half.
  `pnpm verify:economy` fails the build when they disagree on a key, a price or an
  effect; proven able to fail, and wired into the QA Full Round workflow. The unit
  tests read the catalogue instead of hard-coding prices, so repricing is a tuning
  decision rather than a test edit.

- **The portrait HUD clipped the score and hid the verbs.** Two faults in one
  corner, both visible in a 430x932 capture. The telemetry strip was capped at
  58vw with `overflow: hidden`, so SCORE ended in a half-digit while the other end
  ran under the joystick; the footer now stacks on narrow screens — telemetry on
  its own row, right-aligned clear of the stick, controls beneath — and wraps
  instead of being cut. Measured after: telemetry x=138..420 against a joystick
  ending at x=126, and `scrollWidth` no longer exceeding `clientWidth`.
  The cooldown readout covered the whole button at 0.75 alpha, so a recharging row
  read `2S 2S 4S` with nothing to say which button was which — in a three-verb
  game, exactly when it matters. The dim now sits behind the label: `PULL 3S`.

- **The tornado never showed EF-3; it went from EF-2 to EF-4.** Reported from
  play on 2026-08-29 and reproduced in the packaged build before anything was
  changed: with the score forced one point above the EF-4 gate, opening district
  2 put the badge at EF-4 in a single frame, EF-3 never sampled.
  The cause is structural, not a tuning slip. District 1 caps at EF-2 while the
  score keeps climbing past it, so a competent run arrives at the district-2
  boundary already above the EF-4 gate (40% of the county target — 18,000 of
  45,000 at Lincoln). `resolveEfRating` is a pure function of (stage, score), the
  ceiling lifts two rungs at once, and **nothing in the ladder ever required the
  climb to be walked.** EF-3 was the only rung this could hit, which is exactly
  what was reported.
  Fixed in `stepEfRating` (`src/gameplay/economy/economy-system.ts`): the badge
  climbs at most one rung per 2.5 seconds of run clock, carrying multiplier and
  funnel scale with it, so every rung is displayed and legible. Demotions stay
  immediate.
  **The first version of the fix was wrong and the live probe caught it.** It
  exempted single-rung promotions on the grounds that a naturally earned rung
  should never be delayed — but once the ladder had stepped to EF-3 the remaining
  climb to EF-4 *is* a single rung, so it fired on the next frame: EF-3 displayed
  for about a tenth of a second, the same bug with extra steps. The rate limit now
  covers every promotion; in real play rungs are tens of seconds apart and it
  never binds. That path has its own regression test.
  Verified three ways: 8 unit tests over the pure function, proven able to fail
  (disabling the stepper fails 4); a live probe of the packaged build showing
  EF-2 -> EF-3 -> EF-4 at 2.62s and 2.60s of run clock with multiplier and funnel
  scale following; and the full-round harness re-run.
  The harness now also records an **EF timeline** — when each rung appeared, at
  what score, in which district — in `Docs/QA_AUTOPLAY_REPORT.*`. It is evidence,
  not a check, and says so: the autoplay driver finishes near 11,000 against a
  45,000 target, so it never reaches the upper rungs and an assertion over it
  could not fail. The guarantee is in the unit tests.

- **The visual gate can see the funnel skins now, and the scenario was proved
  before it was trusted.** Its scenarios were `['initial', 'hero']` and neither
  equipped one, so five skins that recolour the funnel, the outer sheath and the
  suction rings were entirely outside coverage. That was found the useful way:
  the sheath-opacity fix was gated against the commit before it and passed at
  0.0000% across all six scenarios — correct for the default look, and proof the
  gate would not have noticed had the fix been wrong for every skinned player.

  `hero-skinned` is the hero pose with `crimson-fury` equipped. Proved against
  that same known change, and this is the whole point of it:

      FAIL mobile-915x412 hero-skinned :: repeat=0.0000% candidate=5.3220%
      FAIL mobile-915x412 hero-skinned :: repeat=0.0000% candidate=5.3220%

  Both attempts, byte-identical, against a 0.0000% repeat floor, while all six
  pre-existing scenarios held at 0.0000%. So the scenario detects a real skinned
  change, agrees with itself across attempts, and is not merely noisy — a check
  that had come back clean here would have been decorative and was going to be
  binned rather than shipped.

  **One viewport, not three, deliberately.** A skin is a material tint and does
  not interact with layout, so extra viewports re-measure the same thing at real
  cost: captures scale with viewports x scenarios x 3, so this adds 3 an attempt
  rather than 9. `mobile-915x412` is the phone the game ships to.

  A missing `applyFunnelSkinMaterials` throws rather than skipping. Skipping
  would leave the scenario byte-identical to plain `hero` and quietly assert
  nothing, which is the exact failure it exists to end.

  Job timeout raised 60 -> 75. At the ~1.1 min a capture measures here, 18 -> 21
  captures takes an attempt from ~20 to ~23 minutes and two from ~40 to ~47,
  against ~6 minutes of build, play round and sweep. Sixty left about seven
  minutes of headroom, and a run of this workflow has already been lost once to a
  budget set before the gate's real cost was known.

- **The screenshot decoder was scrambling every capture the visual gate has ever
  compared, and there is now a rig that refuses to lie.** `decodePng` hardcoded
  4 bytes per pixel; Chromium writes screenshots as colour type 2 — RGB, 3 bytes,
  no alpha. Wrong stride means every row is read from the middle of the previous
  one, so a brightly lit farmyard decoded with 92% of its red channel in the 0–31
  bucket and sampled pixels reading `[0, 0, 0, 0]`. It hid because both sides of
  every comparison were scrambled identically: matching builds still differenced
  to 0.0000% and the gate looked healthy. Only an absolute question — "what
  colour is this pixel?" — exposes it. Verified fixed against known content: the
  red barn decodes `[92, 24, 32]`, sky `[50, 73, 101]`, mean luminance
  15.0 → 105.7.

  `scripts/measure-scene-occlusion.mjs` (`pnpm qa:occlusion`) came out of the
  same work. It answers "how much of the frame is this responsible for?" and
  refuses to answer unless four guards pass: a mandatory control (hiding the
  whole tornado) must move real pixels, the noise floor must be near zero, the
  run must actually be in gameplay, and the baseline must contain a real scene.
  Every one of those exists because an earlier version failed it silently —
  pausing the game stops the render loop, so a whole table of plausible numbers
  came back describing a frozen canvas, and only hiding the entire tornado and
  measuring 0.69% gave it away.

  Two more traps are documented in the script: this world animates per FRAME, not
  per millisecond, so exposures must be separate page lives stepped to identical
  frame counts (holding one page at a fixed timestamp still gave a 16% floor);
  and a run opens on the Hart Farm cinematic, so an unskipped rig measures a
  farmyard with no tornado in it.

- **The funnel sheath stopped reading as a wall under a skin.** The outer vapour
  sheath is authored at 0.36 opacity for a desaturated slate that reads as haze;
  a saturated skin colour through the same alpha reads as a wall. Measured
  footprints at EF-5: classic 22.80%, crimson **30.74%** — same geometry, same
  alpha, a third more screen. `SKINNED_SHEATH_OPACITY = 0.18` puts a skinned
  sheath at 24.76%, within measurement noise of classic's own weight; 0.24 is far
  too heavy at 27.04% and 0.12 is visibly lighter than classic.

  Verified through `applyFunnelSkinMaterials` rather than by forcing the uniform,
  which would have passed whether or not the fix was wired up, and the classic
  round trip restores 0.36 so equipping a skin does not thin the storm forever.
  Gated against the commit before it: 0.0000% across six scenarios, correct
  because the default look is deliberately untouched.

  Revert path: set `SKINNED_SHEATH_OPACITY` to `CLASSIC_SHEATH_OPACITY`.

  **Precision caveat, learned the hard way:** the rig's 0.000% noise floor is
  WITHIN one invocation. The same setting re-measured in a fresh process moved by
  up to 1.4 points (0.18 read 23.36% then 24.76%), most likely async model loads
  settling on different frames. Compare variants inside one invocation; treat
  cross-invocation numbers as carrying a point and a half of slack.

- **The results paper reported EF-0 for every run ever played.**
  `decorateNewspaperResults` read `#resEfRating`, an element that has never
  existed in the document; the optional chain returned undefined and `|| 'EF-0'`
  fired every time. Its five sibling lookups all resolve — only that one was a
  phantom, which is why nothing looked broken. It now prints the run's PEAK
  rating, tracked beside `maxComboReached`, because EF genuinely falls mid-run
  when the stage ceiling resets. Proved with a control that separates peak from
  live: live EF-0, printed EF-5.

- **The build shipped every model twice, and the verifier checked the dead
  copy.** Found while measuring the payload cap, which is the only reason anyone
  looked. `build-web.mjs` wrote each `.glb` to both `www/models/` and
  `www/assets/models/`, and recorded the first in `build-info.json`. The game
  reads `ACTOR_MODEL_PATH = './assets/models/'`, so the manifest — and therefore
  `verify-qa-package.mjs`, which follows it — was hashing the copy the game
  never opens. A corrupted `www/assets/models/*` would have passed verification
  clean.

  Not deduced from reading the code: measured by recording every network request
  the built bundle makes. The opening scene asks for `assets/models/` **52
  times** and `www/models/` **zero**. One copy now, at `assets/models/`, and the
  manifest names it, so the verifier and the game finally check the same bytes.

  | | before | after |
  |---|---|---|
  | `www/` on disk | 7.55 MB | **5.41 MB** |
  | zipped, i.e. APK-shaped | 2.86 MB | **2.39 MB** |
  | models' share of the APK | ~978 KB | **489 KB** |

  Verified after the change: 52/52 models load with zero page errors and zero
  non-200 responses, `models:seethrough` still passes 128/128, and
  `verify-qa-package.mjs` returns 511/518 — the identical count, with the
  identical seven failures, that the unmodified build returns (they are the
  missing Pages stamp and the ungenerated audio, both local-only). The control
  was run, not assumed.

- **The ~2 MB model cap was raised to 4 MB, and it is now derived.** The old
  number appeared in five documents and was justified in none of them. What the
  payload actually costs, measured at 128 models / 2,248,570 raw bytes:

  | cost | measured |
  |---|---|
  | Added to the APK | **489 KB** — assets are DEFLATE'd into the zip |
  | Over the wire, gzipped | **407 KB** (18% of raw) |
  | JS heap, all 128 resident | **5.0 MB** |
  | Geometry, all 128 | 41,386 verts / 45,736 tris |
  | Parse, all 128 | 2.03 s under software rendering; a scene loads ~52 |

  Untextured float32 vertex data compresses about 5.5x, so raw bytes overstate
  every cost that matters by roughly that factor. 4 MB raw is under 1 MB of
  install and under 10 MB of heap. The library was over a ceiling that was
  costing half a megabyte to honour.

  Raw bytes stay the number to check, because `du -sb assets/models` takes a
  second. It is a proxy: the real constraint is triangles in one scene, and if
  that ever binds, the table in `assets/models/README.md` should be replaced
  rather than raised again.

  **One thing could not be measured here:** whether GitHub Pages gzips
  `model/gltf-binary` over the wire. The container's network policy blocks
  `github.io`, so the 407 KB figure is what a compressing server would send, not
  a confirmed observation of the QA site. It does not affect the Android build,
  where the 489 KB is measured directly from a zip.

- **The asset generators can run on Linux again, and they reproduce the shipped
  models byte for byte.** Five `generate-*.mjs` plus `build-all-assets.mjs`
  lived in capital-`Tools/asset-pipeline/` while `glb-builder.mjs` and
  `model-validator.mjs` lived in lowercase `tools/asset-pipeline/`. On Windows
  those fold into one directory and it works; on Linux they are two, and the
  pipeline was a hard `ERR_MODULE_NOT_FOUND` — reproduced before touching
  anything, so the fix had something to prove itself against. Moved the five
  generators down into `tools/` with `git mv`; `Tools/validate_project.py` stays
  capital-T because `validate-project.yml` invokes it by that name.

  Nothing else had to change: every generator resolves its output with
  `path.resolve('assets/models')`, relative to the working directory rather than
  to the script, so moving the file up one case does not move where models land.

  The real payoff was the verification. `build-all-assets.mjs` was run with its
  working directory pointed at a scratch tree, so the repo's own models were
  never at risk of being overwritten — and all **80 models it generates came out
  byte-identical to the 80 shipped in `assets/models`**. That says two things
  worth keeping: the pipeline is deterministic, and AG's ASSET-001 repairs went
  into the generators rather than into hand-edited GLBs, so regenerating cannot
  silently undo them. The other 48 models in the library are authored outside
  this pipeline and it neither writes nor deletes them.

- **`models:seethrough` now gates CI.** It runs as its own step in
  **QA Automated Full Round**, immediately after the build and before the play
  round, so a model with a hole fails fast instead of 25 minutes downstream.

  It is deliberately NOT in `pnpm build`, which is where the backlog originally
  proposed it: the check needs a browser, and putting it in the build would make
  every local build and every Android packaging run depend on Chromium. The
  autoplay workflow already installs one for the visual gate, so the step is
  free of new setup — no `CHROME_BIN`, same fallback the visual gate uses.

  Verified passing before wiring, not after: 128/128 models, worst score 0.1%
  (`foundry`) against a 20% threshold, in **56.6 s** measured on this container
  — so the backlog's ~1 minute estimate holds and the 60-minute job budget is
  not meaningfully touched. That the check can actually fail is not
  assumed either — it is what caught `industrial-warehouse-curved`,
  `farm-windmill` and `tractor` in the first place, which is the only reason
  ASSET-001 exists.

- **ASSET-001: Repaired all three see-through models and sealed geometry pipeline.**
  - `industrial-warehouse-curved`: Fixed uncapped barrel vault opening at $Z = -6$ and reversed cylinder cap winding so both front and rear circular vault ends are solid, sealed, and front-facing.
  - `farm-windmill`: Fixed inverted sphere triangle winding order in `GlbBuilder.addSphere` and replaced solid cylinder discs covering the fan with hollow concentric `addTorus` hoops.
  - `tractor`: Fixed `wy => 0.95` lambda parameter that was corrupting rear wheel hub vertex positions into `NaN`.
  - `GlbBuilder`: Upgraded primitives to generate watertight bottom caps with CCW winding for `addCylinder` and `addCone`, true outward-facing facet normals for `addWedge` and `addPyramid`, and automatic $Y_{\text{min}} \ge 0.0$ grounding in `toGlbBuffer()`.
  - Automated inspection with `pnpm models:seethrough` (`scripts/check-model-see-through.mjs`) passes 128/128 models with 0% backface leakage on all intact models.

- **The visual gate's real cost had never been paid, and it did not fit.**
  With the baseline finally able to boot, the gate ran its true comparison for
  the first time — and overran the job. Measured on the CI runner: **one attempt
  is ~20 minutes** (18 software-rendered captures of a 2110-object scene) and it
  runs **two** attempts for its agreement rule, against a 30-minute job budget
  that also has to cover the play round and the world-tour sweep. The run was
  killed mid-second-attempt, taking the sweep and the evidence commit with it.
  It had never been caught because the gate had always died early first.

  Attempt 1 passed all six scenarios at 0.0000% before the kill, which is the
  result that mattered: the picture is unchanged.

  Two changes, and one deliberate refusal:
  - **The gate now skips when the render inputs are byte-identical to the
    baseline.** `resolveBaselineRef` walks back to the last commit that touched
    a render input, so script-only, workflow-only and Docs-only commits arrive
    with nothing to compare — the build is bit-for-bit the same and the result
    can only be 0.0000%. It was paying ~40 minutes to prove that. No coverage is
    lost: identical inputs cannot render differently, and anything touching a
    render input still renders and still compares.
  - Job timeout 30 → 60 minutes, for the runs that genuinely do render.
  - **Refused: cutting the two attempts to save time.** The agreement rule is
    what separates a real change from renderer flake, and this script's own
    comments record CI producing a spurious 19.9% diff between builds differing
    only in test scripts. Trading it for speed reintroduces exactly the failure
    it exists to prevent.

  **A bug in the first cut of that skip, caught by testing it:** `git diff
  <a> <b>` compares two commits and ignores the working tree, so on the
  dirty-tree path — where the baseline is `HEAD` *because* there are uncommitted
  render-input edits — it compared HEAD against itself and skipped the change
  under test. A false pass, worse than the slowness being fixed. A single-ref
  `git diff <ref>` compares the working tree and is correct on both paths.
  Verified in both directions after the fix.

- **The visual regression gate blamed the picture for its own failure to run.**
  With the play round finally passing, the full-round workflow reached its last
  step and failed there. Its message was
  "the rendered picture moved further than this harness's own measured noise" --
  but two lines above it said `Scenarios with enough agreeing measurements:
  0 of 0`. Nothing had been measured. The real fault was that the **baseline**
  build (the previous commit) was from before the boot-crash fix, so its capture
  threw `Deterministic boot did not reach QA readiness` with `shellReady: false`
  and there was nothing to compare against.

  Proven, not assumed: running the gate's own comparison with the current build
  on both sides passes all six scenarios at 0.0000% difference, so the frozen
  boot path and the gate are both healthy — it was purely the poisoned baseline.

  Two defects fixed, both of which cost real time here:
  - The two failure modes are now reported apart. "Moved" and "proved nothing"
    are opposite claims and were printing the same sentence.
  - **`[visual-change]` no longer waives an inconclusive gate.** The marker means
    "I meant to change the picture", which nobody can claim about a comparison
    that never ran; it was previously enough to wave through a build nothing had
    looked at. The inconclusive branch is checked first and exits non-zero
    regardless of the marker.

- **The town read flat because the fill light drowned the shadows.**
  Two wrong leads first, both killed by measurement: fog is only 12.6% at the
  167-unit play distance, and `normalBias` 0.6 -> 0.12 moves 0.35% of real
  screenshot pixels. Cast shadows turned out to be rendering correctly the whole
  time — proven against a **noise floor**, which the earlier attempt lacked: the
  storm shaders run on the render clock, so two identical exposures of a paused
  frame already differ by 3.22%, while disabling the shadow map changes 9.31%.
  With the fill removed so only the sun lights the scene, shadows ON puts clear
  cast shapes beside every building and OFF wipes them out.
  The real ratio, same frame: **fill 53.56% of the image, shadowing 9.31%.** The
  county was lit almost flat and the shadows were a rounding error on top.
  Director's call: fill to 60%. Applied as `FILL_LIGHT_SCALE`, because the fill
  is set from **three** places — the per-frame stage lerp and the NIGHT / STORM /
  DAY set-points — so scaling one gets pulled back by the others. All nine
  set-points route through the constant.
  **To revert the look, set `FILL_LIGHT_SCALE` to 1.0 and nothing else.**
  Result: ambient 0.64 -> 0.392, hemisphere 0.60 -> 0.354, directional untouched;
  mean luminance -5.3 of 255 (about 2% darker) with visibly more form. Diligence
  audit 20/20, zero page errors.
  **Judged on device by the director, 2026-08-29: 60% is right. Closed.**

- **The mesocyclone read as a saucer; the cause was not where it looked.**
  Two suspects were wrong before the right one turned up, and both were killed by
  measurement rather than argument. The `cloudBase` cylinder looked obviously
  guilty (a capped disc at canopy height) and hiding it appeared to change
  nothing; the anvil looked even guiltier (`CylinderGeometry(54, 38, 10, 32)`,
  capped, and the only canopy element still on a **lit MeshStandardMaterial**
  rather than the storm-cloud shader) and hiding that also looked identical.
  So instead of eyeballing, each element was hidden in a frozen frame and the
  changed pixels counted:

  | element | changed | share |
  |---|---|---|
  | funnel | 48,059 | 12.75% |
  | downdraft | 39,644 | 10.52% |
  | canopy lobes | 36,163 | 9.59% |
  | cloudBase | 24,828 | 6.59% |
  | meso wall | 13,287 | 3.52% |
  | anvil | 65 | **0.02%** |

  That settled it. The **anvil is effectively invisible** — my prime suspect
  contributes 65 pixels. And the eyeball verdict on `cloudBase` was simply wrong:
  it changes 6.59% of the frame, too subtle to see at that size but far from
  nothing. The hard elliptical underside was `cloudBase`'s **flat bottom cap**
  plus lobes whose undersides all landed on one plane.
  Fixed at those two: the base is `openEnded` now so there is no cap to draw a
  rim, with a wider edge falloff and lower opacity; the lobes vary in both
  flattening and height (jitter 1.5 -> 4.6) so their undersides no longer align;
  and the lobe rim dissolve went 0.55 -> 0.68. The mass keeps a solid dark core
  and loses the hard rim. Diligence audit 20/20, zero page errors.

  **Left alone deliberately:** the anvil is dead weight — a 32-segment capped
  cylinder of radius 54 on a lit material, drawing 0.02% of the frame. Removing
  it is a free win but it is a change with no visual justification to verify
  against, so it is recorded rather than done.

- **ASSET-001 closed: no intact model can be seen through.** AG's repair sealed
  cylinder bottom caps and corrected sphere winding across **77 of the 128
  models**, well beyond the three that were reported. Verified with
  `pnpm models:seethrough`: **PASS**, worst intact model now 0.1% (`foundry`),
  down from `farm-windmill` 68.5%, `industrial-warehouse-curved` 65.2% and
  `tractor` 31.5%. The wrecks cleared too — `farm-windmill-wreck` was 86.9% and
  no longer appears above the threshold at all, so the advisory list is empty.

- **The build guard was quietly blinded, and is restored.** AG's commit changed
  the stray-model guard's directory comparison to case-INSENSITIVE:
  `path.resolve(absolute).toLowerCase() === path.resolve(sourceModelsDir).toLowerCase()`.
  That fixes a real false positive on Windows, where `Assets/models` genuinely IS
  `assets/models` and the guard would otherwise report all 128 legitimate models
  as strays. On Linux and in CI it does the opposite of its job: the names fold
  equal, the loop `continue`s, and the guard skips the exact directory it exists
  to catch.
  Proven side by side with one stray `.glb` planted in `Assets/models`:
  the restored guard fails the build with
  `Models found outside assets/models: Assets/models (1 .glb)`; AG's version
  prints `Built offline web bundle` and packages none of them. That is the
  failure that silently reverted 39 buildings to procedural boxes.
  Fixed by asking the question actually being asked — *is this the same
  directory?* — with a device+inode identity test instead of a name comparison.
  Correct on both kinds of filesystem, and it refuses to skip when a filesystem
  reports no inode, so an unknown case is loud rather than ignored.

- **The opening cutscene was framing the back of the barn.**
  With the every-frame crash fixed, the composition could finally be looked at,
  and the establishing shot was a featureless red slab with a shapeless green
  mass beside it. Both had specific causes, found by raycasting into the frame
  rather than guessing:
  - The slab is `barn-back-wall-group` on `HartFarmSignatureBarn`. The set was
    staged at z = -196, which is the barn's **back** side; the front wall — both
    big cross-braced doors, the loft door, the gable and the white trim — is at
    world z = -228.2. The camera sat at `farmZ + 15` looking toward -Z, so it
    could never see the doors. The barn had never once read as a barn.
  - The green mass is not a placeholder: it is a **760 x 210 PlaneGeometry about
    168 units out**, the distant ground apron, looming because the camera was low
    enough to look along it rather than down at it.
  Set restaged to z = -242, about 13 units clear of the front wall on flat ground
  with nothing else within 22 units; the group turned 180 degrees so Cow 17 faces
  the lens and the chickens and hay bales fall in front of her; the camera spline
  mirrored to the -Z side and lifted so the apron sits on the horizon.
  The barn now reads as a barn, the close-up reads as a character — snout, eyes,
  ear tag, the Moo Brew cup — and the grain bin and farmhouse give real farm
  context. Verified end to end: diligence audit 20/20, subtitles progressing,
  zero page errors, and the handoff still clean (letterbox lifts, `runActive`
  true).

- **The chopper kept scoring after you quit.** Found by auditing the abandoned
  branch's defect list rather than by cherry-picking it. Quitting to the main
  menu with a cow still airborne awarded **exactly +350 and an extra media
  moment, three trials out of three** — deterministic, not flake. It also popped
  the Cow-Cam overlay, the chopper-cam overlay, a headline and a moo, over the
  main menu.
  It escaped every existing guard because it is neither damage nor a normal
  award: cows are protected actors so they keep simulating after a run ends, and
  `triggerNewsChopperLiveFeed` writes `destructionScore += 350` **directly**,
  bypassing `addScore` entirely — while `damageTarget`'s `if (!runActive) return`
  only ever covered damage. Grepping for the old commit's fix would not have
  found this; the mechanism is different.
  Guarded at both entry points (`activateCowCam` and
  `triggerNewsChopperLiveFeed`) in the codebase's own "refuse before any state is
  touched" style. Proven both ways: the scoop still awards +350 during a live run
  (positive control — otherwise the fix is just deleting a feature), and the leak
  is gone across three trials with no stray overlays.

- **`pnpm build` had never worked.** Found while running the suite after the
  see-through work. Three scripts had every backtick and `${...}` stripped out,
  leaving lines like `console.error(FAIL: File count mismatch: expected , got );`
  — not a subtle bug, a **syntax error**: they could not parse, let alone run.
  `check-inventory.mjs`, `check-hygiene.mjs`, `update-inventory.mjs`.
  `pnpm build` runs `inventory:check && lint:hygiene` as its first two steps, so
  the documented build command died immediately. It survived because CI never
  calls `pnpm build` — the workflows run the individual steps — so the only
  casualty was anyone building locally, and `cap:sync`, which is the local
  Android path.
  **Not caused by the BOM commit that last touched them**, which is where the
  blame first landed: checking the introducing commit shows they were committed
  broken in `8ff30b7` and have never once executed. Repaired and both proven to
  work: hygiene passes clean and fails on a planted `vitest` import; inventory
  reports 473/473 synchronized.

- **Models you can see through, and the check that now catches them.**
  Two barrel-vault warehouses in a play screenshot read as ghosts. Not
  transparency: every material was opaque, opacity 1, FrontSide. The geometry
  had a hole — one end of the vault was never capped — and front-face culling
  did the rest.
  Nothing could have caught it. `tools/asset-pipeline/model-validator.mjs` is
  135 lines that parse the GLB header and count vertices, bytes and missing
  wrecks. **Nothing in the pipeline had ever looked at a model.**
  **A heuristic that was tried and thrown away, so nobody rebuilds it:** counting
  unshared edges and judging them by size relative to the model. Measured across
  all 128 models it gives no usable threshold — the largest benign hole is 0.448
  of its model's diagonal and the smallest real one 0.464. A continuum, not a
  gap. Plenty of models have holes that are completely fine because nothing can
  ever see them: the open inner ends of `lot-car`'s wheel cylinders, ring joins
  inside `district-barn`, the missing floor every building has.
  What replaced it measures the symptom instead of guessing the cause:
  `scripts/check-model-see-through.mjs` renders each model from eight angles
  twice, once front-faces-only and once with backfaces drawn, and counts pixels
  lit ONLY when backfaces are drawn — pixels where you were seeing through the
  shell. A solid model scores zero however many hidden holes it has. Here the
  populations separate for real: benign tops out at 9%, broken starts at 31%.
  Run it with `pnpm models:seethrough`.

- **The evening paper congratulated you for failing.**
  A run scoring 172 with 0/3 objectives, 0/2 landmarks and a grade of F printed
  "WEATHER DESK REPORTS A VERY EVENTFUL AFTERNOON". Not a rendering accident:
  that cheerful line was the **default**, and the ladder only branched upward
  (S+, or a score over 4500), so it is what every wipe printed. The gag landed
  backwards — the funniest copy for a total failure is a small-town paper being
  unimpressed, not delighted. The fair lane had the same fault.
  Fixed by extracting `resolveNewspaperHeadline({title, grade, score})` as a
  pure function ordered worst-first, so a bad run cannot fall through to
  celebratory copy. F now prints "COUNTY DECLINES TO COMMENT ON ALLEGED
  TORNADO", C prints "WEATHER DESK RECORDS A LARGELY ORDINARY AFTERNOON".
  `verify-newspaper-opening` evaluates the shipped function and asserts the
  outcomes rather than grepping for a string; proven with a negative control
  (delete the F branch → FAIL).

- **A director's-pass finding that was wrong, and the measurement that killed
  it.** The pass claimed the HUD ate roughly a quarter of the phone screen. It
  does not. Measured on 915x412: the title card is 13.6% of the viewport and the
  whole HUD 16% — and the card **auto-collapses to 4% on the player's first
  movement** (`collapseTitleCardOnFirstMove`), taking the total to 13.3% with
  everything at the edges. The alarming screenshot was an artifact of a capture
  harness that launched a round and then never moved, so the auto-collapse never
  armed. The existing behaviour is well reasoned and documented in place: the
  card is worth reading while stationary and worth losing the moment the player
  starts driving. **No change made.** Recorded because the wrong version of this
  claim is persuasive and someone will otherwise "fix" a non-problem.

- **CI round two: the checks were pinned to a UI and an audio design that had
  both moved on.** Getting past the build blockers only exposed the next layer.
  1. **The modern shell crashed at boot.** The Hart Farm barn destruction rework
     renamed `roofLeft` to `roofLeftGroup`; `getProductionSliceQaState` still read
     `productionBarn.roofLeft`, so `.parent` on `undefined` threw and took the
     whole modern-shell bootstrap down. A QA reporter must never be the thing
     that stops the game booting, so it is defensive now as well as correct.
  2. **The play harness waited 60s for a button that no longer exists.** The
     CRT/TV menu rework replaced `#btnStartMenu` with `#btnTvPower`. That single
     dead selector was reporting the round, the district sweep and every audio
     check as failed. It now polls the known launch controls for the first
     *visible* one — not a comma selector, which resolves in DOM order and picks
     `#btnLaunchFromMap` inside the closed region-map modal.
  3. **The world tour had the same fault waiting.** `#campaignMapGrid` moved
     inside that modal too, so it is present but zero-size, and
     `waitForSelector` waits for visibility by default. It waits for attachment
     now; the real readiness gate is the `waitForFunction` on the next line.
  4. **`synthetic source disabled` asserted a design that was deliberately
     changed.** The moo used to be suppressed and logged as
     `disabled-synthetic-source`; it now plays sampled `moo_1`/`moo_2` clips.
     The marker is gone from the game, so the check could only fail — and its
     sibling in the play harness could only pass by seeing zero moos, which is
     exactly what it had been doing. Both re-expressed against the invariant
     that still holds: **a moo is a recorded clip, never the synthesiser.**
     Proven with a negative control (swap `playStormClip` for an oscillator →
     FAIL).
  5. **Console 404s were healthy behaviour counted as errors.** `fetchAudio`
     probes three candidate paths so one file works from `MechanicsLab/` and
     from `www/`; the packaged build misses twice and succeeds on the third by
     design. Chrome logs those with no URL attached, so they cannot be filtered
     from console text. Failing requests are now tracked by URL with the known
     probe misses excluded, and there is a new `noFailedRequests` check. This is
     **stricter** than what it replaced: a 404 on a model or a script used to
     hide inside a generic console line and now has a named check.

  Results: full round 11/12 and world tour 19/19 locally, the one gap being
  `musicDecodedWithEnergy`, which needs three ffmpeg-generated music clips this
  container cannot build. CI generates them and its own log confirms them
  present.

- **A near miss worth recording: do not bend the game to suit a check.**
  Chrome refuses `navigator.vibrate()` before the frame is tapped and logs an
  error per call. Gating the game's haptics on `navigator.userActivation`
  silenced it — and made `triggerHaptic` untestable without a gesture, which
  broke the haptic waveform audit outright. Reverted. The harness filters it as
  the headless artifact it is. **A console line in a headless harness is not a
  reason to change shipped behaviour.**

- **CI restored: Android APK and QA Full Round were red for 10+ commits.**
  Five separate faults, only one of which was a broken check:
  1. `--experimental-strip-types` (what `npm test` uses) cannot compile
     TypeScript **parameter properties** — they emit real code, so stripping
     types breaks them. `tsc` compiles them fine, which is why typecheck stayed
     green and hid the problem. Five files used them; only `campaign-system.ts`
     surfaced, because only it had a test importing it. All five converted to an
     explicit field plus a body assignment.
  2. Underneath that: 96 extensionless relative imports across 21 files in
     `src/`. Node ESM requires the extension. All given `.ts` (the tsconfig
     already sets `allowImportingTsExtensions` with `moduleResolution: Bundler`).
  3. `verify-v500-campaign` asserted the string `kind: '` appeared **exactly 8
     times**. The 3-region expansion made it 18, with all 8 signature kinds still
     present. Rewritten to check the set of kinds, not the count.
  4. `verify-phase4` pinned four literal score targets. The campaign was retuned
     and the numbers moved. Rewritten to assert targets ascend per region, which
     is the property that actually matters.
  5. `verify-phase5` matched the literal source line
     `if (!qaCameraParked && !presentationLatched) {`. The cutscene added
     `&& !cinematicActive`. Rewritten as a regex that tolerates added conditions.
  All three rewritten checks were proven against negative controls (delete
  `windmill` → 7/8 FAIL; make a target descend → FAIL; drop `presentationLatched`
  → FAIL). Results: 49/49 tests, typecheck PASS, vite build PASS, v500 66/66,
  phase4 70/70, phase5 104/104.

- **The opening cutscene threw on every frame; nobody could see it.**
  `updateOpeningCinematic` reads `farmX`/`farmY`/`farmZ` for the whole camera
  spline, but `farmX`/`farmZ` were `const` **locals inside
  `startOpeningCinematic`** and `farmY` was never declared anywhere. So the
  first update frame threw `ReferenceError: farmX is not defined`, before the
  camera moved and before the subtitles advanced past beat 1.
  It went unseen because the only check that exercises the cutscene lives in
  `verify-full-diligence-audit.mjs`, which hardcoded a Windows Chrome path and
  so died with ENOENT on Linux and in CI — indistinguishable from passing unless
  you read the exit code. That script and `verify-master-audit.mjs` now honour
  `CHROME_BIN` / `QA_PLAY_BROWSER` before falling back to the Windows path.
  Fix: the farm anchor is now module-scope (`SW_CINEMATIC_FARM_X/Z`), and
  `update` reads the anchor back off the group it actually placed, so the flight
  path cannot drift from the set. Full diligence audit now 20/20; master audit
  8/8.
  **The lesson, worth more than the fix:** a check that cannot run on the machine
  that runs CI is not a check.

- Broadsheet Newspaper Presentation & "Moo Brew Touchdown" Opening Cutscene:
  - Created type-safe opening cinematic subsystem (`src/presentation/cinematics/`) with Cow 17 actor rig, Moo Brew coffee cup, chickens, fence staging, and a 1.5s cubic-smooth camera spline blend to player follow camera.
  - Created broadsheet newspaper presentation system (`src/ui/newspaper/`) with morning lead forecast kicker, period launch styling (`EXTRA! EXTRA! ISSUE THE WARNING!`), and evening edition results dispatch with integrated MOO-LAH shop.
  - Added unit test suites `src/presentation/cinematics/opening-cinematic.test.ts` and `src/ui/newspaper/newspaper-presentation.test.ts` (100% pass across 31 total tests).
  - Inlined `[SW:UI:NEWSPAPER_PRESENTATION_V1]` and `[SW:CINEMATIC:PLAYABLE_OPENING_V1]` in `MechanicsLab/SevereWeather_Warning.html`.
  - Added `scripts/verify-newspaper-opening.mjs` verification suite.
- CI Hardening & TypeScript Hygiene:
  - Cleaned up unused imports across test suites and systems ensuring strict `tsc --noEmit` adherence (`noUnusedLocals`).
  - Added `scripts/lib`, `vite.config.ts`, and `vite.prelude.config.ts` to `RENDER_INPUTS` in `scripts/visual-regression-gate.mjs` ensuring historical baseline rebuilds match their exact configuration.
- Building-Specific Debris FX & Color Mapping:
  - Enhanced `spawnActorChunks` with building-specific color palettes (primary wall paint, foundation stone/mortar, structural wood timber, and galvanized metal trim).
  - Added varied fragment geometries (elongated structural planks, flat wall panels, and shattered blocks).
- Revived MOO-LAH Economy & Storm Upgrades:
  - Ported parked MOO-LAH destruction economy and Storm Triangle upgrade loadout (`pull`, `gust`, `gridZap`) into `src/gameplay/economy/` (`MoolahSystem`, `moolah-contracts.ts`).
  - Added unit test suite `src/gameplay/economy/moolah-system.test.ts` (100% pass).
  - Inlined `[SW:GAME:RPG_V1]` in `MechanicsLab/SevereWeather_Warning.html` with persistent LocalStorage schema (`severe_weather_rpg_v1`).
  - Added `scripts/verify-moolah-economy.mjs` verification suite.
- County Fair & Industrial Landmark Animations:
  - Added continuous Ferris wheel mechanical rotation (`speed: 0.22`) for authored and procedural wheel models in District 3.
  - Added active rising industrial smoke plume particle systems to the 32m twin smelting chimneys on the Foundry in District 2.
  - Added `emitSmoke` and `emitMoltenEmber` to `ParticleSystem` (`src/presentation/vfx/`) with unit test coverage.
- Phase 8 Physics & Engine Subsystems Modularization:
  - Created type-safe vortex physics system under `src/gameplay/physics/` (`TornadoPhysicsSystem`, `tornado-physics-contracts.ts`) implementing Rankine vortex velocity fields, radial suction vectors, and ballistic debris particles.
  - Implemented `CollisionDetectionSystem` enforcing the `damageTarget` chokepoint, multi-stage structure degradation, and First Law invariant protection.
  - Created `ParticleSystem` (`src/presentation/vfx/`) and `GameLoopController` (`src/gameplay/loop/`).
  - Added unit test suite `src/gameplay/physics/tornado-physics-system.test.ts` (100% pass across all 27 unit tests).
  - Inlined `[SW:ARCH:PHASE8_ENGINE_BRIDGE]` in `MechanicsLab/SevereWeather_Warning.html` with marker `MODERNIZATION_PHASE8_ENGINE_V1`.
  - Added automated structural verification (`verify-modernization-phase8-engine.mjs` - 19/19 checks pass) and live headless Chrome CDP probe (`qa-modernization-phase8-engine.mjs`).
- Phase 7 Audio & Traffic Subsystems Modularization:
  - Created type-safe audio subsystem under `src/audio/` (`AudioSystem`, `audio-contracts.ts`) managing master/sfx/ambient/ui gain mix, sprite cue playback, and synthesizer fallback.
  - Connected generated 41-clip audio sprite (`assets/audio/storm-feel-sprite.wav` and `assets/audio/storm-feel-manifest.json`) resolving audio load errors and warning logs.
  - Created type-safe ambient traffic subsystem under `src/gameplay/traffic/` (`TrafficSystem`, `traffic-contracts.ts`, `traffic-system.test.ts`) spawning all 4 authored vehicles (`town-car`, `pickup-truck`, `news-van`, `storm-chaser-vehicle`) with waypoint route navigation and panic flee behaviors enforcing the First Law invariant.
  - Inlined `[SW:ARCH:PHASE7_AUDIO_TRAFFIC_BRIDGE]` in `MechanicsLab/SevereWeather_Warning.html` with marker `MODERNIZATION_PHASE7_AUDIO_TRAFFIC_V1`.
  - Added verification test suite (`verify-modernization-phase7-audio-traffic.mjs` - 22/22 checks pass) and headless Chrome CDP probe (`qa-modernization-phase7-audio-traffic.mjs`).
- Phase 6 HUD & UI TypeScript Modularization:
  - Created type-safe TypeScript UI subsystem under `src/ui/` (`HudSystem`, `RampageFeedbackSystem`, `DistrictTransitionSystem`, `ResultsSystem`, and master `UISubsystem`).
  - Added unit test suite `src/ui/hud/hud-system.test.ts` (100% pass across all 20 test cases).
  - Inlined `[SW:ARCH:PHASE6_UI_BRIDGE]` / `[SW:SOURCE:modernization-phase6-ui.js]` in `MechanicsLab/SevereWeather_Warning.html` with marker `MODERNIZATION_PHASE6_UI_V1`.
  - Added automated structural verification (`verify-modernization-phase6-ui.mjs` - 40/40 checks pass) and live headless Chrome CDP probe (`qa-modernization-phase6-ui.mjs`).
- County-Wide High-Detail Model Overhaul (Residential, Commercial, Landmarks & Vehicles):
  - Upgraded 24+ primary models and wrecks (`ranch-house`, `ranch-house-garage`, `craftsman-house`, `craftsman-house-garage`, `split-level-house`, `district-barn`, `grocery-store`, `car-dealership`, `discount-store`, `commercial-shop`, `commercial-shop-gable`, `commercial-shop-mansard`, `commercial-shop-deco`, `courthouse`, `gas-station`, `substation`, `farm-windmill`, `grain-bin`, `water-tower`, `coffee-cup`, `lot-car`) with authentic structural geometry, multi-layer siding, stone foundations, window mullions, shutters, porches, and rooftop HVAC machinery.
  - Re-authored the `coffee-cup` (MOO-BREW) with a proper vertical C-shaped cup handle, dome sipping lid with drinking spout, insulated cardboard sleeve, and espresso spill wreck.
  - Preserved 100% Single Mesh Contract compliance across all 103 `.glb` files with 0 footprint/Y-min/geometry violations (total payload 1.067 MB / 2.0 MB budget).
  - Fixed `ACTOR_MODEL_PATH` routing and ensured vertex-color fidelity across swapped models.
- Residential House Road Alignment & Visible Garage Driveways:
  - Aligned all residential houses and commercial storefronts parallel to the adjacent perimeter street, ensuring front entrances, porches, and garage doors face outward directly towards the road.
  - Prioritized garage house models (`ranch-house-garage`, `craftsman-house-garage`) across residential blocks with procedural white overhead door panels.
  - Adjusted ground dressing lift and pad layering so wide concrete driveway slabs (`drivewayMat`, $4.8\text{m}$ width) connect cleanly from the garage and front facade straight to the asphalt road shoulder.
- QA 90 Playability & Clean Skyline Hotfix:
  - Fixed startup `ReferenceError: Cannot access 'streetPropSets' before initialization` causing black screen in QA 90.
  - Removed obtrusive overhead wire lines that formed thick spiderleg polygons across roads; preserved high-detail authored utility poles with step-down transformer cans and dynamic electric blowout particle bursts.
  - Verified 0 browser console/runtime errors across live Playwright/CDP round simulation.
- County Micro-Dressing (Driveway Mailboxes, Industrial Rail Spur & Pasture Fencing):
  - Placed 47 `rural-mailbox` + `rural-mailbox-wreck` props at the heads of residential driveways along Pine Ridge and the farm belt via instanced street props (costing 1 draw call, fully destructible).
  - Added continuous industrial rail spur tracks (crushed rock ballast bed, 150 creosote timber ties, dual steel rails) along Foundry Row ($X: -280 \to -40, Z = 96$).
  - Added rustic split-rail cedar timber fencing enclosing agricultural pastures in District 3 (instanced into 1 draw call).
- Power grid overhaul, catenary lines & transformer blowout FX:
  - Re-authored `power-pole` + `power-pole-wreck` ($1.2\text{m} \times 9.0\text{m} \times 1.2\text{m}$) with authentic cylindrical high-voltage transformer drum cans, tiered crossarms, blue glazed ceramic insulators, and steel conduit.
  - Generated county-wide catenary utility power lines spanning between all 117 poles in a single draw call via `THREE.LineSegments`.
  - Added dynamic wire snapping and transformer blowout spark particle bursts with lightning flash and electrical sound FX upon storm impact.
- Dealership lot & parked inventory cars wired in-engine: Placed `car-dealership` as a
  named county anchor with an expanded 44m x 22m paved parking apron and 2 rows of 4
  color-tinted destructible `lot-car` inventory sedans (points: 60, health: 65, wreck: `lot-car-wreck`).
  All inventory cars take damage, flip, and collapse under storm wind/debris while adhering
  to the First Law (parked cars on lots are inventory).
- Round 2 3D Model visual polish:
  - Corrected `coffee-cup` handle orientation from horizontal to a proper **vertical ceramic C-ear handle** along the side of the mug, eliminating the 'trash can' appearance.
  - Re-authored `inflatable-mascot` from stiff vertical tubes to a **dynamic S-curve dancing tube man** with wildly flailing wavy arms, yellow fringe fingers, mayor suit/tie, and cartoon smiley face.
  - Re-authored `oak-tree` with natural root flares firmly planted on the ground and clustered low-poly organic canopy masses.
- Build guards against silent model-batch failures — wrong-case directory, and
  gameplay naming a model that is not packaged.
- 3D Model visual repairs & geometry normal fix: Corrected vertex winding order and
  outward normal calculation in core primitives (`addCylinder`, `addCone`, `addBarrelVault`).
  Re-authored `coffee-cup` (solid flared ceramic mug with sleeve & foam topping, fixing the
  inverted cone hole), `foundry` (sealed continuous sawtooth roof bays & 32m smelting stack,
  eliminating floating wedges), `courthouse` (integrated clock tower, belfry & solid dome,
  eliminating floating slices), `bbq-grill` (rounded kettle bowl, domed lid, wire grate,
  eliminating the hourglass cones), and `industrial-warehouse-curved` (sealed barrel vault).
- Car dealership (`car-dealership` + wreck) with high-ceiling glass showroom, service
  garage bay, brand pylon sign, and parked inventory car (`lot-car` / `parked-car` + wreck)
  with near-neutral COLOR_0 for runtime lot row tinting.
- Attached garage house variants (`ranch-house-garage`, `craftsman-house-garage` + wrecks),
  restoring suburban attached garage silhouettes in a single welded mesh per house.
- Authentic supermarket & discount store branding: `MOO-MART` green/white pasture branding
  on `grocery-store` + wreck, `UDDER VALUE` red/yellow discount branding on `discount-store` + wreck.
- Sidewalks downtown, gravel shoulder left alone in the farm belt. 20 continuous
  runs rather than 72 per-block slabs.
- Named store anchors with parking, driveways for every house. 65 ground slabs,
  no new assets.
- AG's storefront batch landed and the tint rebuilt for it. Every new model had
  gone to `Assets/models/` rather than `assets/models/`, so none were packaged
  and 39 buildings had fallen back to procedural boxes. 30 shopfronts across 6
  silhouettes and 8 tints now.
- Town asymmetry: lot shift, off-axis rotation, mixed uses, occasional gaps.
  Distinct building yaws 4 → 94.
- Rain that reads as rain, a horizon without a seam, an unclipped radar label.
- Two barns and a road of farmhouses, not a belt of eighteen barns.
- Pole wrecks — the storm leaves a trail. 117 stumps for the same 2 draw calls
  the original boxes cost.
- The damage regression: 122 of 140 destructible props were taking damage with
  nothing to show for it. One root cause, one shared helper.
- Storm cloud shader — canopy and supercell wall cloud.
