# How to edit the game

## The files

| To change | Open |
|---|---|
| Roads, gates, buildings, place facts | `shared/ashram-map.js` |
| Buildings, signs, walls, parking | `ashram-jeep/src/campus.js` |
| Bistro, lake steps, Mantap platform, Sumeru garden, Gurukul and its temple; outdoor seats (`spots`) | `src/places.js` |
| Annapoorna, Reception, Mahalakshmi and Anugraha Mantaps, yoga school, Gaushala, Chowk pavilion, Radha Kunj garden | `src/landmarks.js` |
| Dining hall, Dhyan Mandir, Reception, yoga hall, upper cafe (inside) | `src/halls.js`, built when first entered |
| Elephants, horses, birds | `src/animals.js` (yards: `YARDS` in the map file) |
| Seva points, ranks, jeep decorations, goals, what an appointment needs | `src/rewards.js` |
| People who wave for help, groups crossing | `src/happenings.js` |
| Gurudev's car passing, and how often | `src/darshan.js` |
| Rooms you can enter: Mantap, Shiva temple, Dhyan Mandir roof (its bridges: `ROOF_WAYS` in the map file) | `src/rooms.js` |
| Walking, getting down and getting in | `src/walk.js` |
| Land heights, road surfaces, Setu Bridge | `src/ground.js` |
| Trees, jungle, hedges | `src/nature.js` |
| Where people and animals go | `src/people.js` |
| Which people and clothes colours appear | `src/folk.js` |
| Buses, vans and buggies | `src/shuttles.js` (cars and scooters: `src/vehicles.js`) |
| How fast the jeep goes and how speed builds while the pedal is held or tapped | `src/jeep.js` (`bo` is the boost), pedal taps in `src/main.js` |
| Icons, steering wheel, speedometer, pedals | `src/index.html`, `src/style.css` |
| How people look: face, hair, clothes, poses | `tools/make-people.py` (needs Blender), which makes the files in `assets/people/`; sources in `assets/people/LICENCES.md` |
| Cars, scooters, wheels | `src/vehicles.js` (shuttles: `src/traffic.js`, the jeep's shape: `src/jeep-body.js`, how it drives: `src/jeep.js`) |
| Window frames, shared materials | `src/util.js` |
| Flower beds, lotus pads | `src/nature.js` |
| Guards, barriers, moving gates, speed limits | `src/security.js` |
| Warnings, fines, stars and their amounts | `src/fines.js`. Fines are off for now: `RULES.fines = true` brings them back (also restore the help text in `src/index.html`) |
| Grass near the jeep; soft shade and sunbeams | `src/meadow.js`, `src/cinema.js` |
| Shuttles, van, buses | `src/traffic.js` |
| Sevas, lifts, tour stops and what people say | `src/missions.js` |
| Jeep and driving feel | `src/jeep.js` |
| Sky, sound, festival, screens | `src/sky.js`, `audio.js`, `festival.js`, `ui.js`, `index.html`, `style.css` |
| Shapes for building models | `src/util.js` |

`src/main.js` starts everything. In the browser console `__game` gives access to the running game; the tests use it.

## Recipes

**Move or resize a building.** Change its line in `BUILDINGS`: `[name, style, px, py, width, depth, height]`. Width and depth are map px, height is metres. A `block` gets one floor for every 3.6 m. Its sign, gate and paving are separate in `campus.js`, so search for the name.

**Add a detailed place.** Write a function in `campus.js` and add its name to the list in `buildCampus`. Start with:

```js
const [x, z] = W(px, py), y = height(x, z);
B.origin(x, y, z, ry);              // everything after this is relative to here
B.box(w, h, d, '#fff', x, bottom, z);
addCol({ x, z, hw, hd, ry });       // stops the jeep; or { x, z, r } for a circle
```

Helpers: `facade(text, px, py, ry, w, up)` for a name sign, `gate(B, x, z, ry, size)` for carved doors, `drape(B, px, py, w, d, colour1, colour2, .3)` for paving that follows the ground and stops at the road edge, `parkedCar`, `parkedBike`, `parkedScooter`, `table`.

**Which way things face (`ry`).** 0 faces down the map, 3.14 up, 1.57 right, -1.57 left.

**Open a building front to the road.** Add the area to the end of `PAVED` (no plants) and to `OPEN` (no kerb). The last number in `OPEN` is the side: 1 right, -1 left, 2 down, -2 up, 0 both.

**Add jungle.** Add `[px, py, width, depth]` to `JUNGLES`.

**Add a gate.** Add it to `GATES`. The plain kind is the tiled arch with a boom. `iron: true` slides, `swing: true` has two leaves, `check: true` is Gate 5. `left: true` puts the guard on the other side. Leave a gap in `WALLS` in `campus.js`.

**Change the Gate 5 photo.** Replace `ashram-jeep/assets/gurudev.jpg` and build. Without the file, the board shows a lotus.

**Add a seva.** Add an entry to `MISSIONS` in `src/missions.js`; the notes at the top explain the steps. `enter`, `inside`, `serve` and `exit` are for sevas inside a room. It appears on the choice screen by itself.

**Add a place to sit.** Push `{ x, y, z, h, r, act, label }` to `spots` in `src/places.js`. `h` is the way the person faces. Keep a clear path to it, or the `walk` test fails.

**Sound.** There is no background music, by the owner's wish. `src/audio.js` holds the pop-up, vehicle and nearby-place sounds.

## Heights

`shapeLand()` in `ground.js` works in this order, and later steps win:
1. `rawHeight`: natural hills and hollows. Use it for a whole area.
2. `plots`: level ground under buildings. A fifth number sets the floor level.
3. `roads`: smooths each road, then applies the special cases by road name. Runs three times.
4. `eachNear(...)` blocks: final local cuts, such as yards and steps.

Tips:
- To raise or lower a road, change both the road and the land beside it, or it ends up in a trench or on a ridge.
- The land grid is 5 m wide, so features narrower than that need a model, such as the platform under the Juice Center.
- Two roads that meet need the same level at the junction.
- Lake water in Radha Kunj covers a wide flat sheet. Land near it must stay above `waterY`, or water shows through.
- Check with `node tests/height.mjs 1013,370 632,350`.

## Traps we already hit
- People or furniture placed on a road block the jeep. Keep them at least 1 m off it.
- Public roads are 10 to 14 m wide. Keep parking clear of half that width from the centre line.
- A long narrow sign shrinks its text. Give it more width.
- Buildings on a slope can float at one corner. Give them a foundation, as in `hillFronts`.
- A camera position in the sky may be inside a tree. Move it a little and retake the picture.

## Checks

`npm test` runs all of these. Each can run alone with `node tests/<name>.mjs`.

| Test | What it proves |
|---|---|
| `seva` | An autopilot can finish all fifteen sevas, driving and walking |
| `walk` | Every door, seat and the choice screen work; old saved games open; the jeep never touches seated people |
| `drive` | The main routes are drivable without getting stuck |
| `security` | Warnings and the stop work; the jeep never enters a person |
| `fines` | With fines off, only warnings. With fines on, a warning, then fines, then the jeep is held. Braking for people is never punished |
| `traffic` | Shuttles, van, buses, cars and scooters keep moving |
| `events` | Darshan, a wave for help, a group crossing, and the Shakti Kutir gate with and without an appointment |
| `terrain` | No broken shapes or heights |
| `touch` | Phone controls respond |

`photo` and `height` are tools, not tests. Pictures go to `tests/out/`. If Chrome is somewhere unusual, set `CHROME=/path/to/chrome`.

Not covered: sound by ear, a real phone, and frame rate. Compare speed with an older build on the same computer, taking turns: the numbers change a lot with what else is running.
