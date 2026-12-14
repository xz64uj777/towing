# Towing & Recovery Simulator

**[▶ Play now — free browser game](https://xz64uj777.github.io/towing/)**

Run your own towing and recovery operation in a mobile-first 3D simulator. Start with everyday wheel-lift tows, move on to rollback transports and ditch extractions, then take on heavy rollovers, submerged vehicles and multi-vehicle rescues with a dual-winch rotator.

![Gameplay screenshot showing a wheel-lift tow truck approaching a disabled vehicle on a rural road](docs/images/gameplay.webp)

Position your truck, operate the hydraulics, rig the recovery, watch cable tension and stability, and finish the dispatch to earn your payout. This is a hands-on equipment simulator: loading, securement, unloading and stowing matter as much as driving.

**Current game: Build 1.12 — Lunar Rover Recovery.** The browser version includes twenty dispatches, seven playable trucks, separate career and test modes, touch and keyboard controls, and local progress saves. Development is ongoing, with gameplay feedback from the owner's hands-on testing. The latest physics and mission-polish update has passed automated tests, production build and GitHub Pages deployment ([run #202](https://github.com/xz64uj777/towing/actions/runs/49211159127)).

## Career and dispatches

Use **MENU → START / RESUME CAREER** to begin a separate campaign. Complete contracts in order to unlock the next dispatch. Career payouts fund the assigned trucks required for later contracts, plus engine and winch upgrades (three levels each, costing $500, $1,000 and $1,500). Career progress saves separately on this device.

**Test mode remains unrestricted.** Switch to it from the MENU to select any dispatch or test-drive any truck without buying it. Its cash, upgrades and saves are separate from career mode. An unfinished dispatch is abandoned when switching modes.

In career mode, the next contract appears after a successful dispatch. Buy its assigned truck in **FLEET / GARAGE**, then accept it from the unlocked-contract selector. Previously unlocked contracts can be replayed. Completing the final contract ends the campaign; all contracts remain available to replay.

| # | Dispatch | Assigned truck | Base payout |
| --- | --- | --- | ---: |
| 1 | [Parking Lot Tow](https://xz64uj777.github.io/towing/?level=1) | Light Wheel-Lift | $450 |
| 2 | [AWD Rollback Transport](https://xz64uj777.github.io/towing/?level=2) | Rollback Flatbed | $750 |
| 3 | [Ditch Extraction](https://xz64uj777.github.io/towing/?level=3) | Medium Wrecker | $1,200 |
| 4 | [Heavy Rollover Recovery](https://xz64uj777.github.io/towing/?level=4) | Heavy Rotator | $2,600 |
| 5 | [Lakeside Vehicle Recovery](https://xz64uj777.github.io/towing/?level=5) | Heavy Rotator | $3,400 |
| 6 | [Winter Freight Terminal](https://xz64uj777.github.io/towing/?level=6) | Heavy Rotator | $4,200 |
| 7 | [Highway Bridge Rescue](https://xz64uj777.github.io/towing/?level=7) | Heavy Rotator | $5,800 |
| 8 | [Quarry Tandem Practice](https://xz64uj777.github.io/towing/?level=8) | Heavy Rotator + Medium Wrecker | $4,800 |
| 9 | [Woodland Recovery](https://xz64uj777.github.io/towing/?level=9) | Trail Recovery 8×8 | $3,800 |
| 10 | [Military Tank Recovery: Iraq](https://xz64uj777.github.io/towing/?level=10) | M88A2 HERCULES | $6,200 |
| 11 | [Interstate Semi Jackknife](https://xz64uj777.github.io/towing/?level=11) | Heavy Rotator | $6,500 |
| 12 | [Bus in a Snowbank](https://xz64uj777.github.io/towing/?level=12) | Heavy Rotator | $5,200 |
| 13 | [Parking Garage Hang-Off](https://xz64uj777.github.io/towing/?level=13) | Heavy Rotator or Medium Wrecker | $4,600 |
| 14 | [Night Repo Grab](https://xz64uj777.github.io/towing/?level=14) | Light Wheel-Lift | $1,500 |
| 15 | [Flooded Underpass](https://xz64uj777.github.io/towing/?level=15) | Rollback Flatbed + Medium Wrecker | $1,200 per vehicle |
| 16 | [Low Bridge Box Truck](https://xz64uj777.github.io/towing/?level=16) | Heavy Rotator | $4,400 |
| 17 | [Trench Excavator](https://xz64uj777.github.io/towing/?level=17) | Heavy Rotator | $5,200 |
| 18 | [Back-Alley Shuttle](https://xz64uj777.github.io/towing/?level=18) | Urban Wrecker | $2,100 |
| 19 | [Parkade Pillar Run](https://xz64uj777.github.io/towing/?level=19) | Urban Wrecker | $2,600 |
| 20 | [Lunar Rover Recovery](https://xz64uj777.github.io/towing/?level=20) | Urban Wrecker | $3,200 |

Interstate Semi Jackknife leaves a folded tractor-trailer across a closed highway. The fifth wheel holds under a light pull and releases once the units are winched apart. Upright both and park each one on a shoulder so the travel lanes are clear. Crossing the guardrail fails the call.

Bus in a Snowbank is a long school bus with its nose in the bank and its tail still on the mountain road. Both rotator lines have to take weight; a single lead swings the bus. Packed snow and the bank have less grip than the pavement, and sliding farther downhill fails the call.

Parking Garage Hang-Off is a car caught on an upper-deck parapet. The heavy rotator or the medium wrecker can raise the boom, lift the nose clear, and set the car down in the bay. The parapet stops a straight drag until the nose is up. Swinging the boom or the car into a column or a back-wall beam fails the call.

Levels 4–7 now take place in a wooded ravine, a muddy lakeshore, a snowy freight terminal with ice, packed snow and cargo obstacles, and an elevated highway bridge over a river. Overturned vehicles now rest on their actual model envelope instead of a fixed height. The bridge has separate recovery bays for both casualties and an edge-failure rule. Old in-progress saves for redesigned dispatches restart the site while retaining career data.

Back-Alley Shuttle and Parkade Pillar Run are two tight-access contracts assigned to the Urban Wrecker. The compact truck has a shorter wheelbase, quicker steering response and a lower governed speed than the standard wheel-lift truck. Both missions require careful wheel-lift towing through tight turns; marked bollard or column contacts can fail the dispatch. The parkade also has a slick painted turn.

Lunar Rover Recovery sends the Urban Wrecker across a cratered lunar surface to retrieve a disabled rover. Rocks flank the marked route, and loose regolith offers less traction than its compacted track. The lunar reinforced-line gauge reports cable strain, while periodic dust storms sweep the route, reduce tire grip, and increase rolling resistance; use the clear intervals to make controlled progress. Capture the rover on the wheel-lift and return to the habitat depot; the Earth above the horizon marks the setting.

The quarry introduces tandem control: one winch per truck, switching operator tabs while the inactive cable holds its spool length. Both trucks can be driven independently and have their own parking brake and boom controls. Stop before switching; the inactive truck is parked automatically. Selecting an unrigged truck releases its brake for driving and switches to the chase camera. Connected or rigged trucks stay parked. Disconnect only the selected truck's cable before repositioning it. The medium has a fixed boom (raise/lower and telescope, no swing). Both trucks' positions and boom setups are saved. Both winches must take load before the exercise completes.

Woodland Recovery starts at a trailhead. Drive the 8×8 into the woods, winch the work truck onto the gravel, then use the wheel lift and straps to tow it back to the marked bay. The higher gravel line avoids the deepest ruts. If the 8×8 bogs down, select FRONT WINCH, place a temporary anchor ahead, connect, release the parking brake, and hold PULL SELF. Use the rear winch for the casualty and the lift controls at the top of the equipment panel to raise and strap it.

Recovery winches can route through player-placed anchors. Tap a tree trunk for a sling or choose a clear spot for a portable anchor. Mud, ice, and steep terrain can reduce the simulated holding load. Newly placed anchors start at 35% of their simulated holding capacity and gradually set over about 0.4–0.6 seconds, faster under load. Anchor setting and accumulated pullout travel are retained in in-progress saves. The rollback loads directly onto its ramp.

Direct dispatch links select that job in your local career. Use the main play link to continue normally. Progress and control settings are stored in your browser on the current device. MENU also offers **SAVE IN-PROGRESS** and **RESUME SAVED JOB** for interrupted recoveries.

## Quick controls

| Control | What it does |
| --- | --- |
| Left joystick or LEFT / RIGHT | Steer; choose joystick or arrows in SETTINGS |
| GAS / REV / BRAKE | Drive forward, reverse or slow down |
| PARK BRAKE | Secure the truck and unlock stationary equipment operations |
| Equipment panel (right) | Open the controls for the current truck; hold hydraulic and winch buttons to move, release to stop |
| Boom controls (left) | Joystick raises and lowers the boom and swings the rotator. Hold EXTEND or RETRACT to telescope |
| FINE / MEDIUM / HIGH | Select winch speed |
| CAM / ANGLES | Cycle or select camera presets, including rear, hook, top and wide views |
| Drag / pinch | Orbit the camera / zoom |
| MAP / MENU | Minimap, job selection, garage, saves, settings and in-game instructions |

**Keyboard:** W/S or Up/Down to drive and reverse; A/D or Left/Right to steer; R for the standard winch, subject to equipment interlocks; H toggles the standard non-flatbed hook. Use the equipment panel for heavy Line A/B controls, rollback loading and hydraulic operations.

The **NEXT STEP** card at the top left lists the live steps for the current dispatch. It reads the same state that finishes the job, so the highlighted step is always the next thing to do, and finished steps get a tick. Tap the header to fold or open it. The card replaces the long written walkthrough; **MENU → CONTROLS** now holds only the controls summary.

## Fleet and equipment

### Light Wheel-Lift

Lower the unloaded lift while stopped or creeping, align both front tires, park, close the L-arms, raise the axle and fit tire straps. Deliver to the depot, then park, remove straps, lower the lift and release the tires.

### Urban Wrecker

A compact, wheel-lift-only truck with a shorter wheelbase and more steering lock at low speed. Its lower speed ceiling and reduced drive torque reward precise positioning rather than rushing. Use it for the alley and parkade contracts; avoid the marked clearance hazards.

### Rollback Flatbed

Independent **SLIDE OUT / IN** and **TILT DOWN / UP** hydraulics, a loading winch and four visible tire tie-downs. Align the car before loading; misaligned approaches still stop at the ramp. Once both leading tires are supported and the winch is actively pulling, gentle self-centering helps reduce a small lateral offset (capped at 0.10 m/s). It does not steer the vehicle, bypass the alignment gate or assist unloading. Fit the straps, level the deck and retract it before driving.

At the depot, deploy the bed manually, remove the straps, pay out the winch, and disconnect once the tires are on the ground. The empty, disconnected truck can creep straight forward at up to 4 km/h with the ramp deployed to clear the car before stowing. Ramp contact deducts $75 per incident, capped at the job payout.

### Medium Wrecker

A fixed rear boom with raise/lower and telescope controls, winch and separate wheel lift. Extract vehicles using the cable or capture their tires with the lift. Unloaded lift positioning is available at walking speed; capture, lifting a secured axle and strap operations require the parking brake. The medium boom does not rotate.

### Heavy Rotator

A dedicated heavy-duty body with dual rear tires, a rotating telescoping boom and four terrain-contact outrigger pads. Two independent recovery lines support:

- Separate A/B winch and payout controls, or WINCH BOTH / PAY BOTH. On the standalone rotator, Line A is rated at 36 kN with a 25% faster base reel speed; Line B is rated at 48 kN with a 20% slower base speed. The tandem helper retains its own rating and the tandem reel-speed balance is unchanged.
- Preset and custom attachment points, redirect anchors and an optional second redirect.
- 1:1 lines or a simulated 2:1 moving block.
- Independent vehicle targeting in the two-vehicle rescue.
- Cable tension, strain, overload stall, chassis grip and pad-contact/stability feedback.
- A line held above 95% of its rating wears in the meter, parts, and adds repair damage. A rig held past its support limit tips over, fails the dispatch and must be restarted.

Deploy riggers and engage the parking brake before powering the heavy winches. Watch the load indicators and vehicle roll angle while bringing the wrecks upright into the recovery zone.

## Recent physics improvements

| Feature | Gameplay effect |
| --- | --- |
| Cable load snap | A short tension kick and impact sound when a slack rotator line takes load. |
| Soft first contact | Applied cable force eases from 35% to 100% over 0.25 seconds. Each heavy line tracks its own contact age; renewed contact after slack starts a fresh ramp. Full tension remains available to overload and stability checks. |
| Outrigger feedback | Contacting pads change from green to amber or red as relative load rises; non-contacting pads are red. Small visual compression indicates load. |
| Anchor dig-in | Portable anchors and slings gradually develop their full holding capacity; overload can still cause pullout or failure. |
| Asymmetric dual winches | The standalone rotator offers a faster, lower-rated A line and slower, higher-rated B line, while tandem recovery retains its original reel balance. |
| Rollback centering | Weak sideways assistance after both leading tires reach the ramp, only under powered winching and within the existing alignment limits. |
| Side-slip yaw | A sliding casualty can gently twist the parked, rigged rotator through a direct cable. Ground grip and support limit the response; redirected lines and the separate tandem helper do not receive this extra yaw. |

### Recent dispatch polish

- Missions 12–13: bus and snow details, clearer recovery-area and garage-edge cues.
- Missions 14–17: improved night visibility, flooded-road and deeper-water traction, low-bridge clearance cues, and trench detailing. Night-repo, bridge and urban clearance state can be restored from compatible in-progress saves.
- Missions 18–19: usable Urban Wrecker wheel-lift controls, tighter clearance checks, improved alley navigation and marked parkade routing.
- Mission 20: lunar gravity, physical crater depressions, rover-style visuals and intermittent dust storms. Stay on the compacted route to avoid getting stuck in a crater.

## Simulation features

- Terrain-dependent traction and drag on pavement, gravel, grass, mud and water.
- Cable spring/damper loading, load-dependent winch speed, redirected forces and tension-dependent visual cable sag.
- Vehicle yaw and rollover response, heavy-truck suspension response, and load distribution across individual outrigger pads.
- Manual equipment interlocks, simulated rollback collision and payout deductions.
- A live dispatch checklist for every job family, with cable-wear, tip-over and repair-damage consequences.
- Recovery bays marked with painted edges and cones instead of glowing rings, plus sinkholes that hold a rig until it is winched out and rock outcrops that add repair damage at speed.
- Dedicated procedural 3D bodies for each truck and disabled vehicle type, textured terrain, multiple camera views, engine/winch/hydraulic sounds and configurable controls.

The game uses simplified, game-tuned physics. It is **not real-world towing or rigging training**, and its simulated load values, equipment capacities and operating sequences must not be used as field guidance.

## Development

### Project tracks

- **Browser game — primary development track.** React, Three.js and Vite; gameplay source lives in `src/`. GitHub Actions builds and publishes the playable game to GitHub Pages. Recent missions and physics improvements target this version.
- **Godot / Android — experimental track.** The earlier Godot project (`project.godot`, `scenes/`, `scripts/` and `export_presets.cfg`) is retained for experimentation. A separate, manually triggered Android APK workflow exists, but Android feature parity and release readiness are not currently verified. The browser release is the supported way to play the latest gameplay updates.

The two tracks use separate build pipelines; changes to the browser game do not automatically update the Godot/Android project.

Requires Node.js 22.12+ (or a supported Node 20.19+ release).

The committed `package-lock.json` pins dependencies for reproducible installs. CI uses `npm ci`; use `npm install` when intentionally updating dependencies and commit the resulting lockfile.

```sh
npm ci
npm run dev
```

Open the local Vite URL to play. For validation and production builds:

```sh
npm test
npm run build
npm run preview
```

The automated suite covers recovery rules, saves, cable forces, rollback hydraulics and clearance, steering profiles, stability, model geometry, and specialist dispatches. Recent regression tests also cover anchor setting and checkpoint compatibility, dual-line ratings, side-slip yaw bounds, two-tire ramp contact and the 250 ms cable-force ramp.

**Latest verified gameplay release:** [GitHub Actions run #202](https://github.com/xz64uj777/towing/actions/runs/49211159127) — tests, production build and deployment passed. Automated validation does not replace hands-on gameplay testing; the new physics remain subject to player feedback and tuning.

See [engine and physics notes](Docs/ENGINE_AND_PHYSICS.md) for additional development context.
