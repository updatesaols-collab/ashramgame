# Ashram Jeep

A gentle open-jeep driving game set in the Art of Living Bangalore Ashram.

**Play:** open `dist/index.html` in a browser. It is one file and works offline.

**Change and rebuild:** `npm install`, then `npm run build`. Check with `npm test`. See the [editing guide](../docs/EDITING-GUIDE.md).

| File | What it holds |
|---|---|
| `../shared/ashram-map.js` | Roads, buildings, gates, lakes and place facts, traced from the official visitor map |
| `src/missions.js` | The ten sevas: titles, stops and what passengers say. The easiest file to edit |
| `src/campus.js` | 3D landmarks and buildings |
| `src/ground.js` | Terrain, roads, Setu Bridge |
| `src/jeep.js` | Jeep model and driving feel |
| `src/people.js` | Walkers, cows, dogs, peacocks, satsang gathering |
| `src/folk.js` | The people: seven Blender-made models in many clothes colours |
| `src/shuttles.js` | Bus, van and buggy bodies |
| `tools/make-people.py` | Makes the people in Blender |
| `src/traffic.js` | Shuttle buggies, van and buses |
| `src/security.js` | Gate and venue guards, barriers, speed limits, warnings, patrol car |
| `src/fines.js` | Warnings, fines and careful-driving stars. Change the amounts here |
| `src/meadow.js` | Grass blades near the jeep, drifting pollen (Graphics: Best) |
| `src/cinema.js` | Soft shade in corners and sunbeams (Graphics: Best) |
| `src/nature.js` | Trees, grass, flowers, birds |
| `src/festival.js` | Deepavali evening |

The layout follows the visitor map, which is marked "Not to Scale". Satellite views, the P4Panorama tour and an aerial video were used for details such as roofs, gardens and tree cover, not for distances. Building shapes are stylised.
Place facts come from bangaloreashram.org (read December 2026). All sound is synthesised in the browser.

**Welcome board photo:** `assets/gurudev.jpg`, an official portrait from artofliving.org. Replace the file and rebuild to change it. Without it the board shows a lotus.

**Slow computer or phone?** Help > Graphics switches between Best and Fast. The game also drops to Fast by itself if it runs slowly.
