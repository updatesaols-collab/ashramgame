# Guidance for the next edit

An open-jeep driving game set in the Art of Living Bangalore Ashram. The game is in `ashram-jeep/`. Its three.js source is bundled by esbuild into one offline file, `ashram-jeep/dist/index.html`.

## How we work
- The project owner knows the ashram and describes it section by section, often with screenshots. **Build what they describe. It overrides the visitor map.**
- Screenshots may come from an older build. Check the current code first.
- Be quick: make the correction, take one look, report briefly, then ask two or three short questions.
- Write replies in plain words. The owner is a designer, not a programmer.
- Phones and computers matter equally.

## Every edit
1. Read the matching section of `docs/ASHRAM-LAYOUT.md`, so earlier corrections survive.
2. Edit `shared/ashram-map.js` and `ashram-jeep/src/`. **Never edit `dist/`**; it is generated.
3. In `ashram-jeep/`: `npm run build`, then look: `node tests/photo.mjs 632,335,3.14`.
4. `npm test`. For one route: `node tests/drive.mjs 1040,733 474,700`.
5. Update `docs/ASHRAM-LAYOUT.md`, and `docs/OPEN-QUESTIONS.md` when something is answered.
6. Commit the source and `dist/index.html` together. Push only when asked.

## Must know
- Map points are `px, py`; `W(px, py)` turns them into world x, z. 1 unit = 1 metre, 1 px = 0.6 units. Smaller py is up the map, larger px is right. On the real map up is west.
- "Left" and "right" from the owner mean **as you drive that road**. Work out the driving direction before placing anything.
- `PAVED` is used by index. Add new entries only at the end.
- `GATES.find(g => g.iron)` must return Gate 3, so keep it before other iron gates.
- Colliders are flat. One under Setu Bridge also stops a jeep on the deck.
- Heights are the easiest thing to break. See `docs/EDITING-GUIDE.md`.

## Content rules
- Guards and warnings are part of the game. The jeep must never hit a person: driving at someone makes it slam to a stop, they jump back, and there is a warning. Fines are switched off for now, by the owner's wish (`RULES` in `src/fines.js`).
- Temples are shown from outside and deities are not modelled, except where the owner asked: the Shiva temple can be entered to offer water, Vishalakshi Mantap can be entered to meditate, and there are Ganapati murtis at Kashyapa Hall and in the Gurukul temple. The five rooms in `src/halls.js` can also be entered. Shakti Kutir opens only with an appointment. Do not model Gurudev: the darshan scene shows a closed car.
- Use only an official photo of Gurudev, unaltered. It is on the Gate 5 board, in Reception and on the appointment card. Use the Art of Living logo only where the owner asks, from the official file and unaltered. So far: the jeep's spare wheel (`assets/aol-logo.png`).
- No picking flowers or feeding animals. Campus speed limits and fines are game rules, not ashram facts.
- Do not invent facts or names. If unsure, add it to `docs/OPEN-QUESTIONS.md`.
- This repository is public. Never commit passwords, email addresses or private details.
