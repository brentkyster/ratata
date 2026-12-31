// Prices, upgrades, abilities, cosmetics.
export const UPGRADES = [
  { id: 'speed', name: 'Zoomies', icon: 'bolt', cost: [40, 90, 170, 290, 460], fx: ['+8% running speed per level'], pitch: 'You already run from everything. Now do it professionally.' },
  { id: 'jaws', name: 'Jaws', icon: 'tooth', cost: [50, 110, 200, 330, 500], fx: ['Chew faster, break stronger things, hit bosses harder'], pitch: 'Rats bite harder than you would like to know.' },
  { id: 'jump', name: 'Spring Legs', icon: 'spring', cost: [45, 100, 190, 320], fx: ['+9% jump height per level'], pitch: 'Installed by a flea with a diploma.' },
  { id: 'hearts', name: 'Thick Skull', icon: 'heart', cost: [80, 180, 340], fx: ['+1 heart per level'], pitch: 'Very little gets in. That is the point.' },
  { id: 'magnet', name: 'Coin Nose', icon: 'magnet', cost: [35, 80, 150, 260], fx: ['Coins fly to you from further away'], pitch: 'Money does have a smell. It is hands.' },
  { id: 'calm', name: 'Nerves of Cheddar', icon: 'calm', cost: [35, 80, 150], fx: ['Nerves fill up 20% slower per level'], pitch: 'Firm, yellow, and slightly sweaty.' },
  { id: 'hustle', name: 'Side Hustle', icon: 'brief', cost: [70, 160, 300, 480], fx: ['+15% coins from everything per level'], pitch: 'You are not a rat. You are a rat with a newsletter.' },
  { id: 'mine', name: 'Couch Mine', icon: 'couch', cost: [60, 130, 240, 400, 620], fx: ['Cousin Clem digs coins out of the sofa, even while you are away'], pitch: 'He went in for a button in March. He is thriving.' },
];

export const ABILITIES = [
  { id: 'dash', name: 'Double Dash', icon: 'dash', cost: 60, key: 'Shift', fx: 'Dash twice in a row before you need a rest', pitch: 'The second one is for the cat.' },
  { id: 'double', name: 'Air Scurry', icon: 'wing', cost: 120, key: 'Space, twice', fx: 'Jump again in mid-air', pitch: 'Physics was not consulted.' },
  { id: 'gas', name: 'Biological Weapon', icon: 'gas', cost: 150, key: 'F', fx: 'A cheese cloud that stuns cats, robots and colleagues', pitch: 'Banned in nine countries and one lift.' },
  { id: 'glide', name: 'Ear Glide', icon: 'ear', cost: 200, key: 'Hold Space', fx: 'Hold jump while falling to drift on your enormous ears', pitch: 'The warranty is void above two metres.' },
];

export const HATS = [
  { id: 'none', name: 'Bare head', cost: 0 }, { id: 'cap', name: 'Bottle cap', cost: 0 }, { id: 'party', name: 'Party hat', cost: 0 },
  { id: 'thimble', name: 'Thimble helm', cost: 40 }, { id: 'beanie', name: 'Sock beanie', cost: 60 }, { id: 'cone', name: 'Traffic cone', cost: 90 },
  { id: 'chef', name: 'Chef hat', cost: 120 }, { id: 'top', name: 'Top hat', cost: 160 }, { id: 'propeller', name: 'Propeller', cost: 200 },
  { id: 'wizard', name: 'Wizard hat', cost: 260 }, { id: 'crown', name: 'Tinfoil crown', cost: 400 }, { id: 'moon', name: 'Moon halo', cost: 0, locked: 'Finish the story' },
];
export const FACES = [
  { id: 'none', name: 'Nothing', cost: 0 }, { id: 'round', name: 'Round specs', cost: 0 }, { id: 'shades', name: 'Shades', cost: 70 },
  { id: 'monocle', name: 'Monocle', cost: 130 }, { id: 'tash', name: 'Moustache', cost: 110 }, { id: 'patch', name: 'Eye patch', cost: 90 },
];
export const NECKS = [
  { id: 'none', name: 'Nothing', cost: 0 }, { id: 'bow', name: 'Bow tie', cost: 0 }, { id: 'tie', name: 'Office tie', cost: 50 },
  { id: 'scarf', name: 'Scarf', cost: 80 }, { id: 'chain', name: 'Gold chain', cost: 180 }, { id: 'cape', name: 'Napkin cape', cost: 220 },
];
export const COSMETICS = { hat: HATS, face: FACES, neck: NECKS };

export const FURS = ['#8d8794', '#5a4a44', '#c9a27a', '#f1ebe2', '#33303c', '#b5623b', '#6f86a8', '#e39ab0', '#7fae8a', '#e8c04a'];
export const BELLIES = ['#efe3d6', '#ffffff', '#d9b59a', '#a79fae', '#f3c9cf', '#3c3644'];
export const EYES = ['#1b1420', '#b0203a', '#2f6bd8', '#2f9b5b', '#7a3fc0'];
export const PATTERNS = [['solid', 'Plain'], ['hooded', 'Hooded'], ['patches', 'Patches'], ['mask', 'Bandit'], ['stripe', 'Stripe'], ['socks', 'Socks']];

export const TRAITS = [
  { id: 'anxious', name: 'Anxious', fx: '8% faster. Nerves fill 25% faster.' },
  { id: 'greedy', name: 'Greedy', fx: '10% more coins.' },
  { id: 'deluded', name: 'Delusional', fx: 'Nerves fill 35% slower.' },
  { id: 'dramatic', name: 'Dramatic', fx: 'One extra heart.' },
];
export const DREAMS = [
  { id: 'rich', name: 'Get filthy rich' },
  { id: 'love', name: 'Find true love' },
  { id: 'chef', name: 'Become a chef' },
  { id: 'nap', name: 'One good nap' },
];
const N1 = ['Sir', 'Lady', 'Big', 'Uncle', 'Professor', 'DJ', 'Little', 'Baron', 'Agent', 'Saint', 'Dr.', 'Captain'];
const N2 = ['Nibbles', 'Crumbsworth', 'Squeakspeare', 'Gnawbert', 'Parmesan', 'Pip', 'Ratrick', 'Scabigail', 'Whiskerton', 'Brie', 'Munch', 'Cheddarina', 'Gouda', 'Scurry', 'Biscuit'];
export const randomName = () => (Math.random() < 0.65 ? N1[(Math.random() * N1.length) | 0] + ' ' : '') + N2[(Math.random() * N2.length) | 0];

export const GOALS = [
  { id: 'roach30', name: 'Pest control', text: 'Squash 30 roaches', stat: 'roaches', n: 30, pay: 80 },
  { id: 'combo40', name: 'On a roll', text: 'Reach a 40 hit combo', stat: 'combo', n: 40, pay: 120 },
  { id: 'frenzy5', name: 'Rabid', text: 'Start 5 frenzies', stat: 'frenzies', n: 5, pay: 90 },
  { id: 'dodge10', name: 'Nerves of steel', text: 'Dodge 10 hits with a dash', stat: 'dodges', n: 10, pay: 80 },
  { id: 'run500', name: 'Night runner', text: 'Run 500 m in one night run', stat: 'run', n: 500, pay: 100 },
  { id: 'run1500', name: 'Never caught', text: 'Run 1500 m in one night run', stat: 'run', n: 1500, pay: 300 },
  { id: 'coins100', name: 'Pocket change', text: 'Pick up 100 coins', stat: 'coinsPicked', n: 100, pay: 40 },
  { id: 'coins500', name: 'Suspicious wealth', text: 'Pick up 500 coins', stat: 'coinsPicked', n: 500, pay: 150 },
  { id: 'cheese10', name: 'A balanced diet', text: 'Eat 10 pieces of cheese', stat: 'cheese', n: 10, pay: 40 },
  { id: 'cheese40', name: 'Dairy problem', text: 'Eat 40 pieces of cheese', stat: 'cheese', n: 40, pay: 160 },
  { id: 'chew25', name: 'Dental hygiene', text: 'Chew through 25 things', stat: 'chewed', n: 25, pay: 50 },
  { id: 'chew80', name: 'Property damage', text: 'Chew through 80 things', stat: 'chewed', n: 80, pay: 150 },
  { id: 'die1', name: 'Learning experience', text: 'Die once', stat: 'deaths', n: 1, pay: 25 },
  { id: 'die10', name: 'Frequent flyer', text: 'Die 10 times', stat: 'deaths', n: 10, pay: 100 },
  { id: 'faint3', name: 'Delicate constitution', text: 'Faint 3 times from nerves', stat: 'faints', n: 3, pay: 50 },
  { id: 'climb', name: 'Vertical ambition', text: 'Climb 100 units', stat: 'climbed', n: 100, pay: 50 },
  { id: 'jump200', name: 'Hopping mad', text: 'Jump 200 times', stat: 'jumps', n: 200, pay: 60 },
  { id: 'traps', name: 'Trap critic', text: 'Set off 10 mousetraps', stat: 'traps', n: 10, pay: 70 },
  { id: 'wheel', name: 'Employee of the month', text: 'Work 5 shifts on the wheel', stat: 'shifts', n: 5, pay: 60 },
  { id: 'sleep5', name: 'Well rested', text: 'Sleep 5 times', stat: 'sleeps', n: 5, pay: 40 },
  { id: 'stars12', name: 'Overachiever', text: 'Earn 12 stars', stat: 'stars', n: 12, pay: 200 },
  { id: 'stars21', name: 'Nothing left to prove', text: 'Earn all 21 stars', stat: 'stars', n: 21, pay: 600 },
];

export const CHAPTERS = [
  { id: 'kitchen', n: 1, name: 'Midnight Kitchen', age: 'Pup', blurb: 'Steal your first cheese. Do not become a stain.', pay: 60, stars: ['Get home', 'Eat every bonus crumb of cheese', 'No deaths'], bg: '#2c5a6b' },
  { id: 'living', n: 2, name: 'The Jewel Heist', age: 'Teenager', blurb: 'Three jewels, one cat, and a very soft sofa.', pay: 80, stars: ['Escape the living room', 'Eat every bonus crumb of cheese', 'Never get swatted'], bg: '#7a3b52' },
  { id: 'race', n: 3, name: 'The Rat Race', age: 'Graduate', blurb: 'Commute to work against five rats in ties.', pay: 90, stars: ['Get to work', 'Finish in the top 3', 'Finish first'], bg: '#c25b2e' },
  { id: 'sewer', n: 4, name: 'Sewer Rapids', age: 'Adult', blurb: 'A pizza box is a boat if you believe in it.', pay: 100, stars: ['Reach the lab outflow', 'Collect 60 coins', 'Never touch the crocodile'], bg: '#2f6a4a' },
  { id: 'lab', n: 5, name: 'Voluntary Trial', age: 'Mid-life', blurb: 'They promised snacks and signed consent.', pay: 120, stars: ['Reach the serum', 'Eat every bonus crumb of cheese', 'No deaths'], bg: '#3f5fa8' },
  { id: 'ratzilla', n: 6, name: 'Ratzilla', age: 'Mid-life crisis', blurb: 'Some rats buy a sports car. You are 90 metres tall.', pay: 140, stars: ['Flatten 30 buildings', 'Flatten 55 buildings', 'Flatten 80 buildings'], bg: '#8c2f39' },
  { id: 'moon', n: 7, name: 'The Big Cheese', age: 'Elder', blurb: 'It really is made of cheese. It is also upset.', pay: 250, stars: ['Settle things on the moon', 'Lose 3 hearts or fewer', 'No deaths'], bg: '#33285c' },
];
