# Engine and physics strategy

## Production target: browser build

The browser prototype is the main development target. It is Vite 8 + React 19 + Three.js, deployed
to GitHub Pages by `.github/workflows/web-build.yml`. Rendering data and simulation data are kept
separate: everything that can be expressed as a pure function lives in its own module under
`src/game/` so `npm test` can exercise it without a DOM or a GPU.

- `TowingGame.jsx` — scene assembly, input handling and HUD. It runs the simulation loop.
- `gameRules.js` — completion rules, winch load bands, cable wear and rig tip-over rules, yaw/coast helpers.
- `dispatchObjectives.js` — the live per-dispatch checklist, derived from the same state the completion rule reads.
- `siteHazards.js` — rock-strike damage and sinkhole grip, shared by the scenes and the tests.
- `cablePhysics.js` — line geometry, path speed, drum reel step and load demand.
- `supportPhysics.js` — rig support reaction and grip-limited support state.
- `terrainPhysics.js` / `levelFourTerrain.js` / `lakeScene.js` — one shared height function per
  terrain, sampled by the scene mesh, the vehicles and the steep-slope forces.
- `rollbackPhysics.js` — flatbed deck geometry and load travel.
- `progressSave.js` — the device-local in-progress checkpoint (validated on load).

## Physics approach

- Fixed 120 Hz substeps with bounded catch-up, inside the render loop.
- Vehicle motion is an arcade model: engine force scaled by surface traction, lateral grip, drag and
  a speed cap. Steering authority falls off with speed.
- Line recovery uses a spring-damper cable: tension grows with stretch beyond the spooled length,
  falls off with path speed, and the drum stalls at rated line load. A line held above 95% of its
  rating keeps wearing; at full wear it parts, the line disconnects and the job takes repair damage.
- Riggers hold only while the pads carry the reaction. The outrigger moments give a stability ratio;
  holding a pull past the limit raises tip risk, and a full-risk rig tips over and fails the dispatch.
  Damage is charged in dollars, capped at the dispatch pay, and reduces the final payout.
- A 2:1 moving block trades cable travel for line force; fixed redirects only change direction.
- Sinkholes are carved into the ravine heightfield, so mesh, slope and gravity agree. Inside a pit
  the surface keeps only `pitGrip(depth)` of its traction and adds drag; a slow rig there cannot
  climb out on engine power and needs a winch line to firm ground.
- Rock obstacles marked `hard` charge repair damage by impact speed (`rockImpactDamage`), with a
  2-second cooldown so one collision is charged once. Soft obstacles only push the truck aside.
- Steering reaches lock faster (3.8 rad/s, heavy 1.8) and keeps more angle at road speed.
- The advanced dispatches (4–7) use a heightfield whose analytic height, slope and gravity vector
  drive the visible mesh, the vehicles and the steep-slope forces, so ground contact has one source
  of truth. The flat yard maps use simple meshes plus the shared surface sampler.
- All coefficients are game tuning. They are not equipment ratings, and nothing here is field
  rigging advice.

## Retained experiment: Godot 4.7.2 Android shell

`project.godot`, `scenes/` and `scripts/` are the older Godot prototype, kept so the manual
`android-build.yml` workflow can still export a debug APK. It is not where new features go, and it
does not share code with the browser build.

## Next work

Extractable simulation tests for the vehicle contact and tandem helpers, a browser regression check
in CI, and payout scoring beyond repair damage. See the README for the current feature list.
