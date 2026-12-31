// Seva points: what good driving and good seva bring. Game rules, not ashram rules. Change the numbers here.
// Points give a rank, each rank decorates the jeep, and enough good seva earns an appointment at Shakti Kutir.
export const RANKS = [[0, 'New volunteer', ''], [60, 'Helping hand', 'A marigold garland for your windscreen'], [150, 'Trusted volunteer', 'A temple bell instead of a horn'], [300, 'Everyone’s friend', 'Saffron flags for your jeep'], [600, 'Heart of the campus', 'Little lights along the roll bar']];
export const APPOINTMENT = { points: 150, sevas: 3 };
export const EARN = { star: 10, seva: 15, lift: 20, rush: 30, late: 10, place: 3, diya: 1, way: 5, cross: 12, km: 10, goal: 20, greet: 5, darshan: 40, darshanSeen: 20, meet: 50 }, LOSE = 10;
// small aims, three at a time; k is what counts towards them
export const GOALS = [
  { id: 'way', n: 3, text: 'Brake early for people on the road' }, { id: 'diya', n: 10, text: 'Collect diyas' }, { id: 'smooth', n: 1, text: 'Drive 800 m with no mistake' }, { id: 'photo', n: 2, text: 'Take photos at two different places' },
  { id: 'sit', n: 1, text: 'Meditate until the gong' }, { id: 'greet', n: 1, text: 'Say namaste to the elephants or the horses' }, { id: 'hello', n: 5, text: 'Greet people while you walk' }, { id: 'place', n: 3, text: 'Discover new places' },
  { id: 'lift', n: 1, text: 'Give someone a lift' }, { id: 'seva', n: 1, text: 'Finish a seva with three stars' }, { id: 'water', n: 1, text: 'Offer water at the Shiva temple' }, { id: 'roof', n: 1, text: 'Walk up to the roof garden' }, { id: 'help', n: 1, text: 'Stop for someone who waves at you' },
];
// S() is the saved game. o.gain(points, why), o.rank(rank, name, gift), o.goal(goal), o.places(): places still to see
export function createRewards(S, o) {
  const rank = (p = S().points) => RANKS.reduce((a, r, i) => p >= r[0] ? i : a, 0), sevas = () => (S().runs || 0) - (S().metRuns || 0); // since the last appointment
  const fill = () => { const s = S(); s.goals = (s.goals || []).filter(g => GOALS.some(q => q.id === g.id)); while (s.goals.length < 3) { const l = GOALS.filter(g => !s.goals.some(q => q.id === g.id) && g.id !== s.lastGoal && !(g.id === 'place' && o.places() < 3) && !(g.id === 'diya' && s.diyas.length > 95)); s.goals.push({ id: l[Math.random() * l.length | 0].id, n: 0 }); } };
  const photos = new Set(), api = { rank, sevas, fill,
    add(n, why) { const s = S(), a = rank(); s.points = Math.max(0, s.points + n); o.gain(n, why); const b = rank(); if (b > a && b > (s.best || 0)) { s.best = b; o.rank(b, RANKS[b][1], RANKS[b][2]); } return n; },
    lose(why) { if (S().points > 0) api.add(-Math.min(LOSE, S().points), why); },
    did(id, n = 1, tag) { if (id === 'photo') { if (photos.has(tag)) return; photos.add(tag); } const s = S(), g = s.goals?.find(q => q.id === id); if (!g) return; g.n += n; const G = GOALS.find(q => q.id === id); if (g.n < G.n) return; s.goals = s.goals.filter(q => q !== g); s.lastGoal = id; s.goalsDone = (s.goalsDone || 0) + 1; fill(); api.add(EARN.goal, 'Goal reached'); o.goal(G); },
    missing() { const s = S(), l = []; if (s.points < APPOINTMENT.points) l.push(`${APPOINTMENT.points - s.points} more seva points`); if (sevas() < APPOINTMENT.sevas) l.push(`${APPOINTMENT.sevas - sevas()} more seva${APPOINTMENT.sevas - sevas() > 1 ? 's' : ''}`); if (s.dues) l.push('no fines left to pay'); return l; },
    html() { const s = S(), r = rank(), nx = RANKS[r + 1], need = api.missing(), p = nx ? (s.points - RANKS[r][0]) / (nx[0] - RANKS[r][0]) : 1; return `<div id="rank"><b>${RANKS[r][1]}</b><span>${s.points} seva points${nx ? ` · ${nx[0] - s.points} more for: ${nx[2].toLowerCase()}` : ''}</span><i><u style="transform:scaleX(${p})"></u></i><p>${s.appt ? 'You have an appointment. Drive to Shakti Kutir and show the guard.' : need.length ? (s.met ? 'Next appointment' : 'Appointment') + ' at Shakti Kutir: ' + need.join(', ') + '.' : 'You can ask for an appointment at the Secretary Office.'}</p></div><ul>${s.goals.map(g => { const G = GOALS.find(q => q.id === g.id); return `<li>${G.text}<em>${G.n > 1 ? `${g.n} of ${G.n}` : '+' + EARN.goal}</em></li>`; }).join('')}</ul>`; } };
  return api;
}
