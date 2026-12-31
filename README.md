# ashramgame

A gentle open-jeep driving game set in the Art of Living International Center, Bangalore. Drive the campus, do fifteen small sevas or just take the ashram tour, get down and walk, go inside the Mantap, the Shiva temple and the dining hall, meet the elephants, earn seva points towards an appointment, collect 108 diyas, and mind the security guards: speeding or driving at people brings warnings.

**Play:** download this repository and open `ashram-jeep/dist/index.html` in a browser. It is one file and works offline, on computers and phones.

| Drive | Keys |
|---|---|
| Steer, go, brake | Arrow keys or WASD |
| Map, Places, Help | M, P, ? |
| View, Photo, Horn | C, F, H |
| Get down, get in, sit, go inside | E |
| Choose sevas, a lift or the tour | V |

On a phone, use the wheel and pedals on the screen.

## Change the game

```sh
cd ashram-jeep
npm install
npm run build     # writes dist/index.html
npm test          # needs Google Chrome, about half a minute
```

## What is where

| Folder | What it holds |
|---|---|
| `ashram-jeep/` | The game |
| `shared/ashram-map.js` | Roads, gates, buildings and place facts, as plain data |
| `docs/` | Notes for whoever edits next |

- [How the campus is laid out](docs/ASHRAM-LAYOUT.md): what was built, as described by someone who knows the ashram
- [How to edit the game](docs/EDITING-GUIDE.md): recipes and common traps
- [Open questions](docs/OPEN-QUESTIONS.md): facts still to confirm
- [CLAUDE.md](CLAUDE.md): short guidance for AI coding assistants

The layout is a stylised interpretation, not a survey. Please have the ashram team check facts, names, the photo and temple depictions before sharing the game widely.
