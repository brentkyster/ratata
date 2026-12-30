// The inside of a rat's head.
export const THOUGHTS = {
  idle: ['I came in here for something.', 'If I stand very still, rent is not due.', 'Do I have a tail or does it have me?', 'My heart beats 400 times a minute and I spend 390 of them worrying.', 'One day I will understand doors.', 'I should call my mother. She is right there. She is always right there.', 'My whiskers say north. My whiskers have been wrong before.', 'Somewhere, a cheese is alone.', 'I have 13 brothers and I like four of them.', 'Rats laugh when tickled. Nobody has asked.', 'Am I the pest, or is it the economy?', 'I can fit through a hole the size of a coin. I use this mostly to leave parties.'],
  open: ['TOO MUCH SKY. INDOORS. SKY INDOORS.', 'Wall. Where is wall. I need wall.', 'This floor has no edges. Who approved this floor?', 'I feel looked at by the entire concept of up.', 'Open space is just a plate for rats.'],
  wall: ['Wall. My oldest friend.', 'Ahhh. Skirting board.', 'Shoulder to the wall. Now I am furniture.', 'You never leave me, wall.'],
  hungry: ['My stomach is writing a letter of complaint.', 'I would eat a candle. I have eaten a candle.', 'Is soap food? Asking as me.', 'I can hear cereal.'],
  teeth: ['My teeth grew again. They never stop. Nobody warns you.', 'I need to gnaw something immediately.', 'I can see my own teeth without trying.', 'Excuse me, is anyone using this chair leg?'],
  coin: ['Shiny. Mine. Shiny.', 'I cannot spend this at any human shop. Still.', 'This goes straight to retirement.', 'Cha and also ching.'],
  cheese: ['Oh, that is GOOD milk.', 'Actually, science says rats prefer peanut butter. Science is not here.', 'I heard it whisper. Probably steam.', 'Tastes like Tuesday, but rich.', 'Did that cheese have an ankle?'],
  hurt: ['OW. My everything.', 'I am telling the union.', 'That was my favourite rib.', 'I felt that in a previous life.'],
  jump: ['I am a bird now.', 'Whee, but legally "ahh".', 'Unlicensed aviation.'],
  climb: ['Up is just sideways with consequences.', 'Do not look down. Do not look down. I looked.', 'Tiny hands, do not fail me.'],
  trap: ['Free cheese on a small wooden stage. What a nice theatre.', 'That is a hug machine and I do not trust it.', 'Someone built that just for me. I hate how flattered I am.'],
  chew: ['Structural integrity is delicious.', 'Oaky. Hints of varnish.', 'This is dentistry.', 'Crunch is a food group.'],
  faint: ['Goodnight, cruel lino.', 'I will be doing this conversation lying down.', 'And... scene.'],
  human: ['The big ones are awake.', 'Humans scream first. It is how they say hello.', 'Freeze. They hunt by guilt.'],
  cat: ['That is a lot of cat.', 'Its eyes do not blink. Its HR file does.', 'I am a slipper. I am a slipper. I am a slipper.'],
  race: ['Why are we running? Nobody knows. RUN.', 'I have a meeting about the meeting.', 'My tie is my leash.', 'He has a briefcase. What is IN it?', 'Synergy! I do not know what I am shouting!'],
  sewer: ['It is fine. It is just brown weather.', 'Captain\'s log: the ship is pepperoni.', 'Do not drink the ambience.', 'Technically this is a cruise.'],
  trip: ['The ceiling has always been the floor.', 'I can taste the number seven.', 'I just met God. He is a bigger rat.', 'My paws have names. Hello, Deborah.'],
  lab: ['They wrote "subject 9" on me. I have a NAME.', 'The maze is easy. Pretending to find it hard is the job.', 'I did not consent. I did sign, though. For a biscuit.', 'The one in glasses cries at lunch.'],
  big: ['I AM THE PEST. THE PEST IS CONTROL.', 'So this is what being a human feels like. Clumsy.', 'Sorry! Sorry. Sorry! NOT sorry.', 'Your tiny taxes cannot hurt me.', 'I need a bigger wall.'],
  moon: ['It IS cheese. I owe my uncle five coins.', 'One small step for a rat. Same size as my other steps.', 'No walls. No walls ANYWHERE. Just a big round no.'],
  home: ['Home. It smells like me, but more.', 'We should dust. We should eat the dust.', 'Fourteen of us in one shoebox. Prime location.', 'I love what we have done with the lint.'],
};
export const lisp = (s) => s.replace(/s(?!h)/g, 'th').replace(/S(?!h|H)/g, 'Th').replace(/z/g, 'th').replace(/x/g, 'kth').replace(/ch/g, 'tth');

export const DEATHS = {
  trap: 'Killed by theatre with free cheese.', slipper: 'Killed by footwear.', cat: 'Killed by middle management.', car: 'Killed by a sensible family hatchback.',
  roomba: 'Vacuumed. Tidily.', fall: 'Killed by down.', laser: 'Killed by a very straight line.', zap: 'Killed by electricity. Shockingly few flowers.', croc: 'Digested.',
  goo: 'Killed by an unknown liquid. It has been named after you.', tank: 'Killed by the armed forces. Bit much.', boss: 'Killed by your best friend.', pigeon: 'Killed by a pigeon with a grudge.', fire: 'Killed by the hob. Medium rare.', other: 'Killed by circumstances.',
};
export const HEADLINES = {
  kitchen: ['CHEESE GONE, HUMAN BLAMES HUSBAND', 'KITCHEN BURGLED BY SOMETHING ADORABLE'], living: ['CAT "DOING HIS BEST", SAYS CAT', 'LOCAL RAT READS CAT\'S EMAILS'],
  race: ['RAT ARRIVES AT WORK, REGRETS IT', 'RUSH HOUR: STILL NEITHER'], sewer: ['PIZZA BOX DECLARED SEAWORTHY', 'CROCODILE ASKS FOR PRIVACY'], lab: ['SUBJECT 9 WANTS A WORD', 'SCIENTISTS "FAIRLY SURE IT IS FINE"'],
  ratzilla: ['CITY FLATTENED, PARKING IMPROVES', 'MAYOR: "WE SHOULD HAVE LEFT OUT CHEESE"'], moon: ['MOON SLIGHTLY SMALLER THIS MORNING', 'PEACE TALKS END IN CRACKERS'],
};

// Life events. e = effects: coins, belly, teeth, nerves, flag, stat, look
export const EVENTS = [
  { id: 'uncle', who: 'Uncle Reg', text: 'I have invented a new business. You give me 20 coins, and later I give you some of them.', a: ['Invest 20 coins', { gamble: [20, 55, 0.5] }, 'He came back! He is as surprised as you are.', 'He has moved to a different wall.'], b: ['Decline politely', { coins: 5 }, 'He respects it. He drops 5 coins while leaving.'] },
  { id: 'flea', who: 'A flea', text: 'Hello. I have been living on you for three weeks. I would like to talk about the heating.', a: ['Charge him rent', { coins: 18 }, 'He pays in tiny coins. You need a microscope, but 18 is 18.'], b: ['Evict him', { nerves: -10 }, 'He takes his piano with him. You sleep better.'] },
  { id: 'love', who: 'Someone with lovely whiskers', text: 'You dropped this lint. I have been following you for six streets to return it.', a: ['Marry them', { flag: 'married', coins: -10 }, 'The wedding is under the fridge. Everyone cries, mostly from the fumes.'], b: ['Keep the lint', { coins: 12 }, 'It is very good lint. You think about their whiskers for a year.'] },
  { id: 'pups', who: 'The nest', need: 'married', text: 'Congratulations. It is a pup! And another. And... please sit down.', a: ['Count them', { flag: 'pups', belly: -10 }, 'Fourteen. You name nine of them and call the rest "you".'], b: ['Faint', { flag: 'pups', stat: 'faints' }, 'You wake up. There are now fourteen. One is already asking for money.'] },
  { id: 'school', who: 'Your eldest', need: 'pups', text: 'I do not want to steal cheese. I want to be an accountant.', a: ['Support the dream', { coins: 35 }, 'He finds 35 coins in your old tax returns. You do not remember filing.'], b: ['Weep openly', { nerves: -15 }, 'You both weep. He invoices you for the time, but gently.'] },
  { id: 'hole', who: 'Landlord (a slightly bigger rat)', text: 'New rule. There is a fee for using the hole.', a: ['Pay 15 coins', { coins: -15, nerves: -20 }, 'You feel calm. That is what the fee is for.'], b: ['Chew a second hole', { teeth: -40, stat: 'chewed' }, 'You are now also a landlord.'] },
  { id: 'wire', who: 'A humming wire', text: 'Bzzzz. Come on. You know you want to.', a: ['Bite it', { teeth: -50, coins: 10 }, 'Every light in the house goes out. You see your grandfather. He gives you 10 coins.'], b: ['Walk away', { nerves: -10 }, 'The wire respects boundaries. It hums a little sadly.'] },
  { id: 'poison', who: 'A box marked NOT RATS', text: 'Suspiciously delicious pellets. The skull on the box is smiling.', a: ['Sell it to the ants', { coins: 25 }, 'The ants were looking for exactly this. Do not ask.'], b: ['Read the label', { coins: 8 }, 'You cannot read, but someone hid 8 coins in the leaflet.'] },
  { id: 'cult', who: 'Three moths', text: 'Have you heard about the Lamp?', a: ['Join', { nerves: -30, coins: -8 }, 'It IS a very good lamp. Donations are 8 coins.'], b: ['Turn it off', { coins: 15 }, 'They scatter. In the dark, you find their collection plate.'] },
  { id: 'gym', who: 'A hamster', text: 'I have been running on this wheel for two years. I believe I am nearly there.', a: ['Tell him the truth', { coins: 5 }, 'Silence. Then: "The journey, though." He gives you 5 coins for the closure.'], b: ['Cheer him on', { nerves: -15 }, 'GO ON, KEVIN. NEARLY THERE, KEVIN.'] },
  { id: 'mirror', who: 'A spoon', text: 'You see another rat in the spoon. They are upside down and very handsome.', a: ['Challenge them', { teeth: -20 }, 'You both lose. The spoon has bite marks.'], b: ['Compliment them', { nerves: -20 }, 'They said it back at exactly the same time. Soulmates.'] },
  { id: 'exam', who: 'A letter', text: '"Dear rodent, you have been selected for a paid clinical trial. Snacks provided."', a: ['Post it back, signed', { coins: 20 }, 'They sent 20 coins in advance. What could possibly go wrong?'], b: ['Eat the letter', { belly: 15 }, 'Legally, this also counts as signing.'] },
  { id: 'time', who: 'An older you', text: 'I am you from the future. Do NOT trust the ch-', a: ['The what?', { nerves: 10 }, 'They vanish. Brian says it was probably nothing. Brian is sweating oil.'], b: ['Ask for lottery numbers', { coins: 21 }, '"Seven." Just seven. You win 21 coins somehow.'] },
  { id: 'old', who: 'Your knees', text: 'Click. Click. Rats live about two and a half years. We thought you should know.', a: ['Make it count', { nerves: -25 }, 'You eat dinner outside. The moon looks delicious. Brian looks away.'], b: ['Buy a sports skate', { coins: -10 }, 'It is red. You look ridiculous. You feel wonderful.'] },
];
