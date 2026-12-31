// Warnings, fines and careful-driving stars. Game rules, not real ashram rules. Change the amounts here.
// Fines are switched OFF for now, by the owner's wish: only friendly warnings. Set RULES.fines to true to bring them back.
export const RULES = { fines: false };
export const FINES = { person: 500, speed: [200, 300, 500], crash: 100, horn: 100, vehicle: 200 }, HELD_AT = 1000, CLEAN_BONUS = 200;
export const rupees = n => '₹' + n.toLocaleString('en-IN');
export const starsFor = slips => slips === 0 ? 3 : slips === 1 ? 2 : 1;
export const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);

// S is the saved game: dues (rupees owed), slips (mistakes in this seva), warned (what was already warned about), stars (per seva).
// o.toast, o.card: show a message. o.held(): jeep goes to Reception and the seva starts again.
export function createFines(S, o) {
  const add = n => { S().dues += n; o.lost?.(true); }, owed = () => `Fines to pay: ${rupees(S().dues)}. At ${rupees(HELD_AT)} the jeep is held.`;
  const first = kind => { const s = S(); s.slips++; if (s.warned[kind]) return false; s.warned[kind] = 1; return true; };
  const api = {
    startSeva() { const s = S(); s.slips = 0; s.warned = {}; },
    slip() { S().slips++; }, // a spoken speed warning costs a star but no money
    settle() { // after every fine card: is it time to hold the jeep?
      if (!RULES.fines || S().dues < HELD_AT) return; const seva = o.inSeva();
      o.card({ title: 'The jeep is held', text: `Your fines reached ${rupees(S().dues)}. Security keeps the key and walks you back to Reception.${seva ? ' This seva starts again from the beginning.' : ''}`, small: 'Your fines are cleared. A fresh start.', btn: 'Start again, gently', go() { S().dues = 0; o.held(); } }); },
    person(kind) {
      const animal = kind === 'animal', who = animal ? 'an animal' : 'someone';
      if (!RULES.fines) { first('person'); o.lost?.(); return o.card({ title: 'Stop! That was too close', text: `You drove straight at ${who}. ${animal ? 'It is safe' : 'They jumped clear and nobody is hurt'}. ${animal ? 'Animals' : 'People on foot'} always come first here.`, small: '', btn: 'Sorry, I will be careful' }); }
      if (first('person')) return o.card({ title: 'Stop! That was too close', text: `You drove straight at ${who}. ${animal ? 'It is safe' : 'They jumped clear and nobody is hurt'}, but this is your only warning.`, small: `Next time the fine is ${rupees(FINES.person)}.`, btn: 'Sorry, I will be careful', go: api.settle });
      add(FINES.person); o.card({ title: `${rupees(FINES.person)} fine`, text: `You drove at ${who} again. ${animal ? 'Animals' : 'People on foot'} always come first here.`, small: owed(), btn: 'Sorry, I will slow down', go: api.settle }); },
    speeding(n, released) { const f = FINES.speed[Math.min(n, FINES.speed.length) - 1]; S().slips++;
      if (!RULES.fines) { o.lost?.(); return o.card({ title: 'Please slow down', text: 'The limit is 25 inside the campus and 15 near the halls. Elders and children walk these roads.', small: '', btn: 'Sorry, I will slow down', go: released }); } add(f);
      o.card({ title: `${rupees(f)} speeding fine`, text: n === 1 ? 'The limit is 25 inside the campus and 15 near the halls. Elders and children walk these roads.' : 'We spoke a little while ago. The fine goes up each time.', small: owed(), btn: 'Sorry, I will slow down', go() { released(); api.settle(); } }); },
    small(kind, warnTitle, warnText, fineTitle) { if (!RULES.fines) { first(kind); o.lost?.(); return o.toast(warnTitle, warnText); } if (first(kind)) return o.toast(warnTitle, `${warnText} Next time: ${rupees(FINES[kind])} fine.`); add(FINES[kind]); o.toast(`${rupees(FINES[kind])} fine`, fineTitle); if (S().dues >= HELD_AT) api.settle(); },
    finishSeva(id) { const s = S(), n = starsFor(s.slips), off = n === 3 ? Math.min(CLEAN_BONUS, s.dues) : 0; if (id !== 'lift') s.stars[id] = n; s.dues -= off;
      return `${starText(n)} ${['', 'Bumpy ride. Try for fewer mistakes.', 'Good driving, one mistake.', 'Perfect, careful driving.'][n]}${off ? ` ${rupees(off)} taken off your fines.` : ''}`; },
    total() { return Object.values(S().stars).reduce((a, b) => a + b, 0); },
  };
  return api;
}
