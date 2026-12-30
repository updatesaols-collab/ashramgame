// Seva missions. Each step is a stop to reach; `take`/`drop` change what the jeep carries.
// `talk` lines are spoken while carrying someone, spread over the drive. Edit freely: this is the easiest file to change.
export const MISSIONS = [
  { id: 'elders', title: 'A lift to the Mantap', hour: 8.2, brief: 'Two elders at Reception would love to see Vishalakshi Mantap. It is a long walk for them.', steps: [
    { at: 'reception', take: 'elders', text: 'Pick up the elders at Reception', people: 1 }, { at: 'vm', drop: 1, text: 'Take them up to the Mantap' }],
    talk: [['Kamala Ajji', 'Slowly, kanna. My knees remember every speed breaker.'], ['Raghu Uncle', 'We came here first in 1998. That tree was shorter than me!'], ['Kamala Ajji', 'He says that about every tree.'], ['Raghu Uncle', 'Look at that dome. Worth the whole journey.']], done: 'They asked for your name, and promised to save you a seat at satsang.' },
  { id: 'mats', title: 'Forty mats, one jeep', hour: 9.2, brief: 'The morning yoga batch is larger than expected. Extra mats are waiting at Dhyan Mandir.', steps: [
    { at: 'dhyan', take: 'mats', text: 'Load yoga mats at Dhyan Mandir' }, { at: 'yoga', drop: 1, text: 'Take them to Sri Sri School of Yoga' }], done: 'The teacher unrolls the first mat and points at you. Maybe tomorrow.' },
  { id: 'flowers', title: 'Marigolds for the evening', hour: 10.3, brief: 'The plants shop has baskets of flowers ready to decorate the lakeside stage.', steps: [
    { at: 'plants', take: 'flowers', text: 'Load flowers at the Ashram Plants Shop' }, { at: 'gpv', drop: 1, text: 'Deliver them to Guru Paduka Vanam' }], done: 'The stage is glowing orange already.' },
  { id: 'prasad', title: 'Do not spill the sambar', hour: 12.3, spill: true, brief: 'Lunch for the Radha Kunj course is cooked. The vessels are full to the brim, so drive like you are carrying a sleeping baby.', steps: [
    { at: 'annapoorna', take: 'prasad', text: 'Load lunch at Annapoorna' }, { at: 'radha', drop: 1, text: 'Deliver lunch to Radha Kunj, smoothly' }], done: 'Lunch is served beside the lake.' },
  { id: 'slipper', title: 'The wandering slippers', hour: 13.4, brief: 'Someone left the Mantap in the wrong blue slippers. The owner is standing outside the upper Vishala Cafe, barefoot and very calm about it.', steps: [
    { at: 'vm', take: 'slipper', text: 'Collect the right pair at the Mantap' }, { at: 'cafe', drop: 1, text: 'Return them at the upper Vishala Cafe', people: 1 }], done: 'A perfect fit. The other pair turns up two minutes later, on the feet of a very embarrassed uncle.' },
  { id: 'hay', title: 'Breakfast, second serving', hour: 14.5, brief: 'The cows at the Gaushala have views about how late their fodder is.', steps: [
    { at: 'farm', take: 'hay', text: 'Load fodder at the Permaculture Farm' }, { at: 'gaushala', drop: 1, text: 'Take it up to Sri Sri Gaushala' }], done: 'The staff take it from here. You are thanked with a long, slow blink.' },
  { id: 'students', title: 'Vedic chorus', hour: 15.4, brief: 'Gurukul students are chanting at the Shiva temple this afternoon and need a ride across Pipeline Road.', steps: [
    { at: 'gurukul', take: 'students', text: 'Pick up the students at the Gurukul', people: 1 }, { at: 'shiva', drop: 1, text: 'Drive them to the Shiva temple' }],
    talk: [['Arjun', 'Anna, can you go over the bridge? Please? Any bridge?'], ['Vedant', 'Quiet, I am revising the third verse.'], ['Arjun', 'He has been revising since breakfast.'], ['Vedant', 'And I will not forget it, unlike somebody.'], ['Arjun', 'Can we honk? Just once?']], done: 'You can hear the chanting from the road.' },
  { id: 'tour', title: 'First-time visitor', hour: 16.6, brief: 'Maya has one afternoon and an empty camera roll. Show her two places and take a photo at each.', steps: [
    { at: 'reception', take: 'visitor', text: 'Meet Maya at Reception', people: 1 }, { at: 'gpv', photo: 1, text: 'Take a photo near Guru Paduka Vanam' }, { at: 'vm', photo: 1, text: 'Take a photo at Vishalakshi Mantap' }, { at: 'cafe', drop: 1, text: 'Drop Maya at the upper Vishala Cafe for chai' }],
    talk: [['Maya', 'I thought it would be one hall and a garden. It is a whole town!'], ['Maya', 'Everyone keeps smiling at me. Do I have something on my face?'], ['Maya', 'My phone says 14,000 steps. This jeep is a blessing.'], ['Maya', 'One more photo. Okay, five more.']], done: 'She has already decided to stay an extra day.' },
  { id: 'satsang', title: 'Before satsang begins', hour: 17.9, brief: 'Three guests lost track of time over chai. Satsang is about to start by the lake.', steps: [
    { at: 'cafe', take: 'guests', text: 'Collect the guests at the upper Vishala Cafe', people: 1 }, { at: 'gpv', drop: 1, text: 'Get them to Guru Paduka Vanam' }],
    talk: [['Leela', 'I said two minutes. That was forty minutes ago.'], ['Daniel', 'In my defence, it was very good chai.'], ['Leela', 'Listen, you can hear them tuning up.']], done: 'They slip into the back row just in time.' },
  { id: 'lamps', title: 'Light the evening', hour: 19.2, brief: 'Night has come. Carry the lamps around the garden and light each one. No hurry at all.', lamps: true, take: 'lamps', steps: [
    [1630, 800], [1560, 733], [1430, 733], [1420, 461], [1530, 461], [1640, 461]].map((px, i) => ({ px, r: 9, lamp: 1, text: `Light the lamps around the garden · ${i + 1} of 6` })), done: 'Six lamps, hundreds of voices, one sky. Jai Gurudev.' },
];
