# Territory Gameplay QA

## Current implementation summary

RunGo territory gameplay is backend-authoritative. `FinishRunUseCase` validates the submitted GPS trace, atomically finishes the run, creates classic `Conquest` rows, then delegates territory rules to `TerritoryGameplayService`.

Implemented object types:

- Hex-like grid cells backed by `TerritoryCell`
- Trails backed by `Trail` ownership fields
- Fixed polygon zones backed by `Territory`

Implemented rule outcomes:

- Neutral claim
- Same-team reinforcement
- Enemy steal
- Contest event when cooldown or strength blocks the steal
- Protected cooldown derived from `protectionExpiresAt`
- Vulnerable state derived from `lastReinforcedAt`

Implemented scoring:

- Neutral cell claim: `+10`
- Exploration bonus for a newly claimed cell: `+5`
- Reinforce owned cell/trail/zone: `+3`
- Steal enemy cell: `+25`
- Complete trail: `+50`
- Capture zone: `+40`

Anti-cheat thresholds:

- Minimum GPS points: `3`
- Maximum point accuracy before suspicion: `75m`
- Maximum single jump: `500m`
- Maximum segment speed: `12 m/s`
- Maximum average run speed: `8 m/s`
- Maximum run distance before rejection: `100 km`

## Risks found

- Stored `TerritoryStatus` values include user-relative names such as `OWNED_BY_MY_TEAM`; the hardening pass avoids persisting those states and derives them at response time instead.
- Vulnerability and cooldown are timestamp-driven; there is still no scheduled decay worker to reduce control strength over time.
- `TerritoryEvent` has no uniqueness constraint by run/object. Atomic run finishing prevents double-awards in normal flow, but a future DB-level uniqueness rule would be stronger.
- Map-state cache invalidation is version-based and city-scoped for v1. It is safe enough for current usage but still coarse.
- `SEED_MODE=append` is non-destructive because the seed exits when city fixtures already exist. It is safe, but it is not a partial backfill tool.

## Manual QA checklist

1. Reset local DB, run migrations, then seed.
2. Log in as a user with a team in London.
3. Confirm the main map stays centered on GPS, cannot be dragged away, allows pinch zoom, clamps zoom-out near a 350m visible radius, shows the 100m radius, and does not crash if nearby targets are empty.
4. Deny GPS and confirm the map is hidden, Start Run stays visible but disabled, and the settings CTA appears.
5. Remove the user's team assignment and confirm Start Run is disabled with the team-required message.
6. Start a run and move through a neutral cell. Finish the run and confirm a claimed cell plus points in the conquest summary.
7. Run through a cell your team already owns and confirm a reinforcement event.
8. Attempt to steal enemy territory during protection cooldown and confirm the run does not change ownership.
9. Attempt to steal enemy territory after vulnerability conditions are met and confirm the steal succeeds.
10. Complete less than 70% of a trail and confirm it is not conquered.
11. Complete at least 70% of a trail and confirm trail ownership and points.
12. Stay inside a zone for less than 30 seconds and confirm the zone is not captured.
13. Stay inside a zone for at least 30 seconds and confirm capture.
14. Submit an obviously invalid trace and confirm the API rejects it and admin shows suspicious activity.
15. Open admin `/territory` and verify loading, filters, recent events, vulnerable targets, and suspicious rows.

## Automated test coverage

Backend coverage added/verified:

- Neutral cell claim
- Own-cell reinforcement
- Enemy steal
- Cooldown contest prevention
- Vulnerable steal
- Trail threshold fail
- Trail threshold success
- Zone hold fail
- Zone hold success
- Impossible speed suspicious detection
- Duplicate finish write protection
- Conquest summary shape
- Empty nearby map state
- Leaderboard point ordering

Practical mobile helper coverage:

- Territory state to color mapping
- Conquest summary formatting
- Start Run disabled when GPS is unavailable
- Dev GPS simulator gating helper
- Locked-center map interaction props and zoom-out clamp
- Real/simulated location centering helpers
- Simulated point generation timestamps
- Simulated movement math

## Dev GPS Simulator QA

Use the simulator only with:

- `ENABLE_DEV_GPS_SIMULATOR=true`
- `DEV_GPS_SIMULATOR_EMAIL=<authorized email>`
- `EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR=true`

Recommended local flow:

1. Seed or register the configured dev account.
2. Log into mobile with that account and confirm the compact floating `Dev` button is visible, showing `REAL` or `SIM`.
3. Jump to London and confirm the map state refreshes around the seeded territory.
4. Expand the overlay and confirm only one tab is visible at a time: `GPS` or `Debug`.
5. Move with the direction pad at walk, jog, run, and custom speed presets and confirm the active/simulated coordinate readouts change and the map remains centered.
6. Tap empty map space while simulator mode is enabled and confirm the simulated player jumps there, the marker/radius update, and the toast appears.
7. Start a run, move with the simulator, finish, and confirm the run is stored as `SIMULATED`.
8. Jump to Santiago and repeat claim / reinforce / steal checks without leaving the simulator.
9. Toggle poor GPS accuracy and confirm suspicious/debug output changes.
10. Toggle simulated GPS denied and confirm the map gate behaves like a denied permission state without changing OS settings.
11. Disable the simulator or reset to real GPS and confirm the location source returns to `REAL`.
12. Log in as a normal user or set `EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR=false` and confirm no `Dev` button, joystick, tap-to-move, coordinates, or gameplay debug panel render.

## Remaining gaps

- No end-to-end mobile automation around live map rendering or permissions.
- No DB-level uniqueness constraint for `TerritoryEvent` per run/object yet.
- No scheduled decay worker or cron to mutate vulnerable/decayed state offline.
- No PostGIS/H3 implementation yet; current grid is deterministic and replaceable.
