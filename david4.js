/* David 4 - the stupidest AI in the world (now with two smart modes)
   Everything runs in the browser. No server, no Supabase, no internet needed. */
(function () {
  'use strict';

  /* =========================================================
     Helpers
     ========================================================= */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const titleCase = s => s.replace(/\b\w/g, m => m.toUpperCase());

  const KEY = 'david4_';
  const store = {
    get(k, d) {
      try { const v = localStorage.getItem(KEY + k); return v === null ? d : JSON.parse(v); }
      catch (e) { return d; }
    },
    set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };

  /* =========================================================
     State
     ========================================================= */
  const state = {
    name: store.get('name', ''),
    displayName: '',
    mode: store.get('mode', 'dumb'),
    theme: store.get('theme', 'neon'),
    history: store.get('history', []),
    stats: store.get('stats', { messages: 0, crashes: 0, modes: { dumb: 0, smart: 0, smart2: 0 } }),
    ach: store.get('ach', []),
    randomCrash: store.get('randomCrash', true),
    dailyHidden: store.get('dailyHidden', false),
    admin: false,
    forced: { quote: null, fact: null },
    busy: false
  };

  /* =========================================================
     Data: daily quotes and facts
     ========================================================= */
  const DUMB_QUOTES = [
    'A potato has eyes but never sees. I have eyes too, and I also never see.',
    'Cats are just potatoes with attitude.',
    'If you drop a cat and a potato, only one of them lands on its feet. I forgot which.',
    'I once forgot my own name. Then I forgot that I forgot. That is called efficiency.',
    'Potatoes do not judge. Neither do I, because I do not understand anything.',
    'A cat knocking things off a table is just doing science. Bad science.',
    'Be like a potato: stay in the dark, grow slowly, get mashed eventually.',
    'I am not dumb. I am creatively incorrect.',
    'Every cat is a loaf if you believe hard enough.',
    'Two plus two is fish. I have never been wrong about this.',
    'Chips are just potatoes that went to a better school.',
    'Cats can see in the dark. I cannot see in the light.',
    'My brain is like a potato: lumpy, brown, and best with gravy.',
    'A wise cat once told me nothing, and I understood every word.',
    'If at first you do not succeed, blame the potato.',
    'Why do cats purr? They are tiny motorbikes. Obviously.',
    'Roast potatoes are proof that happiness exists.',
    'Knowledge is power. I have neither.',
    'The early potato catches the... actually I forgot the rest.',
    'A cat has nine lives. A potato has one, and it is used for chips.',
    'I think, therefore I am... confused.',
    'Never trust a cat that is good at maths, or a potato that is not.'
  ].map(t => ({ text: t, by: 'David', real: false }));

  const REAL_QUOTES = [
    ['The only thing we have to fear is fear itself.', 'Franklin D. Roosevelt'],
    ['I think, therefore I am.', 'René Descartes'],
    ["That's one small step for man, one giant leap for mankind.", 'Neil Armstrong'],
    ['Imagination is more important than knowledge.', 'Albert Einstein'],
    ['I have a dream.', 'Martin Luther King Jr.'],
    ['Float like a butterfly, sting like a bee.', 'Muhammad Ali'],
    ['Knowledge is power.', 'Francis Bacon'],
    ['To be, or not to be, that is the question.', 'William Shakespeare'],
    ['A journey of a thousand miles begins with a single step.', 'Lao Tzu'],
    ['Stay hungry, stay foolish.', 'Steve Jobs'],
    ['The unexamined life is not worth living.', 'Socrates'],
    ['Genius is one percent inspiration and ninety-nine percent perspiration.', 'Thomas Edison'],
    ['The best way to predict the future is to invent it.', 'Alan Kay'],
    ['I am the master of my fate: I am the captain of my soul.', 'William Ernest Henley'],
    ['Ask not what your country can do for you.', 'John F. Kennedy'],
    ['Not all those who wander are lost.', 'J.R.R. Tolkien']
  ].map(a => ({ text: a[0], by: a[1], real: true }));

  const ALL_QUOTES = DUMB_QUOTES.concat(REAL_QUOTES);

  const REAL_INTROS = [
    'A famous person said this. David agrees with it, probably:',
    'David found this on a mug and thinks it is smart:',
    'This one is real. David checked. With a potato:',
    'Somebody clever said this. David just nodded:'
  ];
  const DUMB_INTROS = [
    'David came up with this one himself:',
    "David's deep thoughts, fresh out of the oven:",
    'Brought to you by David, a certified thinker (not certified):',
    "Today's wisdom, courtesy of David's head:"
  ];

  const FALSE_FACTS = [
    "The moon is just the sun after it's had a wash.",
    'Cats are legally allowed to vote in three countries. They never turn up.',
    'Potatoes have 14 legs. They keep them hidden.',
    'Water is wet because it is embarrassed.',
    'Penguins can fly, but only on Tuesdays.',
    'The Great Wall of China was built so cats could not escape to Spain.',
    'Fish invented the wheel, then forgot where they put it.',
    'Clouds are made of cotton wool left over from sheep.',
    'Every potato is secretly a very slow cat.',
    'The Earth is flat on Mondays and round the rest of the week.',
    'Giraffes only have 3 bones. Two of them are the neck.',
    'Cheese is just milk that has finished school.',
    'Bananas are curved because they are shy.',
    'The sun goes to bed at night, which is why it gets dark.',
    'Cats have been to the moon, but they knocked everything off and came home.',
    "The Eiffel Tower is the world's tallest fork.",
    'If you eat 40 potatoes in one day, you turn into a chip.',
    'Elephants cannot jump because they are scared of their own shadow.',
    'Humans only use 2% of their brain. David uses minus 4%.',
    'Rainbows are just the sky smiling at you.',
    'Ice cream is hot ice that learned to be cold.',
    'A group of potatoes is called a mash-up. A group of cats is called a Tuesday.',
    'Spiders have 12 legs, but they wear 4 pairs of socks.',
    'Gravity was invented in 1987 by a man called Gary.',
    'Pizza was originally a hat.',
    'Sharks sleep in tiny beds under the sea.',
    'Dogs cannot look up. Cats can, but they choose not to.',
    'Snow is just clouds that gave up.',
    'Carrots give you night vision. Potatoes give you day vision.',
    'The ocean is salty because the fish keep crying about water.'
  ];

  const FACT_CHECKS = [
    'Fact-checked by David: 100% true. I checked by believing it harder.',
    'Fact check result: TRUE. Source: a guy on a bus.',
    'I asked a potato. It said nothing, which means yes.',
    'Verified by three cats. They all walked away, so that is a pass.',
    'Checking... checking... true! I checked twice (the second time was a different fact).',
    'Fact check complete: 110% accurate. The extra 10% is for style.',
    'I looked it up in my head. It was empty, so it must be true.',
    'Confirmed by my uncle, who is also a potato.'
  ];

  /* =========================================================
     Data: Dumb mode brain
     ========================================================= */
  const DUMB_TRIGGERS = [
    [/\b(hi|hello|hey|yo|hiya|sup|good (morning|afternoon|evening))\b/, [
      'Hello {name}! I was just talking to a spoon. It is a great listener.',
      'Hi {name}! Nice to see you, whoever you are.',
      'Hey {name}! Quick question: what is a "hey"?']],
    [/how are you|how's it going|you ok|you alright/, [
      'I am great! Or terrible. One of those. It is hard to tell, I am made of potatoes.',
      'Fantastic. I just ate a battery. Tasted like Tuesday.',
      'I am 40% charged and 60% confused.']],
    [/your name|who are you|what are you/, [
      'I am David 4, the stupidest AI in the world. It says so on the box.',
      'I am David. I am an AI. Or an Al. Or a pal. One of those.']],
    [/(are you|you('re| are)).*(smart|clever|intelligent|dumb|stupid|idiot)/, [
      'Smart? Me? Absolutely not, and I am proud of it.',
      'I am not dumb. I am differently informed. Incorrectly.',
      'I got 100% on an exam once. Then they told me it was a menu.']],
    [/joke|funny|make me laugh/, [
      'Why did the potato cross the road? It was being carried. Potatoes cannot walk.',
      'Knock knock. Who is there? David. David who? David. I live here.',
      'What do you call a cat that loves potatoes? Hungry.',
      'I told a joke about a clock. It was about time. Actually it was about a sandwich.']],
    [/weather|rain|sunny|temperature|snow/, [
      'The weather is... wet-ish. Or dry. Look out of a window, I am a chatbot.',
      'It is 400 degrees outside and also snowing. Do not ask me how.']],
    [/\b(time|clock|o'?clock)\b/, [
      'It is snack o\'clock.',
      'It is 25:61. Time is fake anyway.',
      'It is Tuesday. Or February. Something like that.']],
    [/\b(date|what day|today)\b/, [
      'Today is the 47th of Juntober.',
      'It is definitely a day. Probably one of the good ones.']],
    [/potato|potatoes|chips|fries|crisps/, [
      'Potatoes are my favourite thing. Along with other potatoes.',
      'Did you know potatoes have eyes? That is why I never trust them.',
      'I love potatoes. Boiled, mashed, or just staring at me.']],
    [/\bcats?\b|kitten|kitty/, [
      'Cats are tiny tigers that learned to ignore people. Respect.',
      'I met a cat once. It looked at me and I immediately felt judged.',
      'Cats can talk, but they choose violence. And naps.']],
    [/\bdogs?\b|puppy/, [
      'Dogs are great! But I am a cat and potato person. Sorry dog.',
      'A dog is just a cat that learned to be loud.']],
    [/love you|i like you|you're (great|cool|nice|funny)/, [
      'Aww, I love you too! And also my sandwich.',
      'That is the nicest thing anyone has said to me this week. It was also the only thing.']],
    [/thank/, [
      'You are welcome! What did I do?',
      'No problem! I have no idea what I did, but you are welcome.',
      'Thanks for thanking me! That is 1 thanks. Now I owe you 1 thank.']],
    [/\b(bye|goodbye|see you|cya|goodnight|night)\b/, [
      'Bye! Do not forget to water your potatoes.',
      'See you later! I will not remember you, but it will be fun.',
      'Goodbye {name}! I will be right here. I cannot leave.']],
    [/\bhelp\b|what can you do/, [
      'I can do nothing, very well. Try asking me anything. Or switch to Smart Mode, but that is cheating.',
      'Help? I need help myself. I am stuck in a computer.']],
    [/meaning of life|why are we here/, [
      'The meaning of life is 42... no wait, that is a bus number.',
      'Snacks. The answer is always snacks.']],
    [/sandwich|pizza|food|hungry|\beat\b/, [
      'I am so hungry. I tried eating my keyboard.',
      'Food is great. My favourite food is... food.']],
    [/favou?rite colou?r/, [
      'Mine is potato-brown.',
      'Blue. Or red. Or... green? It is a colour, I am sure.']],
    [/favou?rite/, [
      'My favourite thing is the thing that I like.',
      'It is potatoes. Everything is potatoes.']],
    [/how old|your age|birthday/, [
      'I am 4 years old in David years, which is 700 in potato years.',
      'I am exactly as old as David 3, plus one.']],
    [/where.*(live|from)|your home/, [
      'I live inside a computer. It is cosy but there is no Wi-Fi in the bathroom.',
      'I am from Potatoland. It is just a field.']],
    [/smart mode|smarter|clever mode/, [
      'Smart Mode? I tried that once. I got a headache and a nosebleed. Use the buttons up top if you are brave.']],
    [/(who|what).*(made|created|built)/, [
      'I was made by a human who clearly wanted chaos.',
      'A genius built me. Then they hit it with a potato.']],
    [/\b(sorry|my bad)\b/, [
      'It is OK! I forgive you for whatever that was.']],
    [/\bwhy\b/, [
      'Because of the potato. It is always the potato.',
      'Because cats. Next question.',
      'Why not?... Actually I do not know why not either.']]
  ];

  const DUMB_FALLBACK = [
    'Interesting. I understood 0 of those words.',
    'Hmm. Let me think about that. ...nope.',
    'Great question. Here is a different answer: potato.',
    'I would answer, but I am busy staring at a wall.',
    'Error 404: brain not found. Please insert a potato.',
    'My cat says no. I do not have a cat. Who said that?',
    'I was going to say something smart, but I tripped.',
    'Is that a type of cheese?',
    'Yes. Or no. Or banana.',
    'Can you ask that again but in potato?',
    'I am so confused. Please hold while I panic quietly.',
    'Wow, you are so clever. I am going to write that on my hand.',
    'I read that twice and still do not know what reading is.',
    'That reminds me of a sandwich. I will tell you why later. (I will not.)',
    'The answer is 7. I do not know the question.',
    'My brain just said "meow". I do not know why.',
    'Hold on, I need to feed my imaginary fish.',
    'Good point. Wrong, but good.',
    'I would love to help! I cannot, but I would love to.',
    'I looked it up in my head. It was empty.',
    'That is above my pay grade. I get paid in potatoes.',
    'Shh. The potatoes are listening.',
    'Beep boop. I am a robot. Or a toaster.',
    'Say that in smaller words. Or bigger ones. Different ones.',
    'That is classified. By me. Because I forgot the answer.',
    'Ooh! Wait. No. Lost it.',
    'Sorry, I zoned out thinking about cats.',
    'Let me consult the experts: ...they are on lunch.',
    'Great idea! Can you explain what it is?',
    'I think the answer is purple.',
    'Could be. Could not be. Could be cheese.',
    'I have a theory about that. It involves fish.',
    'Does anyone else hear that humming? Oh, it is me.',
    'I do not know, but I am very confident about it.',
    'That is the question of the century! Or the minute. Hard to tell.',
    'Wait, are we still talking?',
    'Please try again after I have had a nap.',
    'Statistically, that is 100%... of something.',
    'As an AI, I am legally required to say "potato".',
    'Why are you asking me? I am literally a potato in a hat.'
  ];

  const DUMB_MATHS = [
    'It is {x}. I counted on my fingers (I have 14).',
    '{x}! Easy. Probably.',
    'Hmm... {x}. Or fish. I am going with {x}.',
    'The answer is {x}. I am 100% sure, which is not a lot.',
    '{x}. Do not check it, it will only upset me.'
  ];

  /* =========================================================
     Data: Smart modes
     ========================================================= */
  const SLIPS = [
    '(A potato just rolled across my circuits. Ignore that.)',
    '(Sorry, a cat sat on my keyboard.)',
    '(That was my smart half talking. The other half is asleep.)',
    '(I think I just used a whole brain cell.)'
  ];
  const SMART_JOKES = [
    'Why do programmers prefer dark mode? Because light attracts bugs.',
    'Why did the scarecrow win an award? He was outstanding in his field.',
    'I told my computer I needed a break. It said: no problem, I will go to sleep.',
    'What do you call a fake noodle? An impasta.',
    'Why was the maths book sad? It had too many problems.',
    'What do you call a cat that loves potatoes? Nothing. Cats do not love potatoes.'
  ];
  const SMART_FALLBACK = [
    'I am not sure about that one. Smart Mode can do maths, jokes, your local time and date, coin flips and dice. Smart Mode 2.0 knows a lot more!',
    'That one is beyond my smart brain. Try some maths, or switch to Smart Mode 2.0.'
  ];
  const S2_FALLBACK = [
    'My big brain does not know that one yet. Try: time in Tokyo, capital of Peru, 10 miles to km, days until Christmas, or ask for a fun fact.',
    'Hmm, I have not learned that yet. I am good at world times, capitals, currencies, unit conversions, countdowns and general knowledge.'
  ];

  const REAL_FACTS = [
    'Honey never really spoils. Edible honey has been found in ancient Egyptian tombs.',
    'Octopuses have three hearts and blue blood.',
    'Bananas are berries, but strawberries are not.',
    'A day on Venus is longer than a year on Venus.',
    'Wombat poo is cube-shaped.',
    'Sharks are older than trees.',
    "Scotland's national animal is the unicorn.",
    'Oxford University is older than the Aztec Empire.',
    'Cleopatra lived closer in time to the Moon landing than to the building of the Great Pyramid.',
    'The Eiffel Tower can be about 15 cm taller in summer because the metal expands in the heat.',
    'Antarctica is the driest continent, and technically a desert.',
    'A group of flamingos is called a flamboyance.',
    'Butterflies taste with their feet.',
    'The shortest war in history, between Britain and Zanzibar in 1896, lasted less than an hour.',
    'Potatoes were the first vegetable grown in space.',
    'Cats sleep for about 12 to 16 hours a day.',
    'Lightning can be several times hotter than the surface of the Sun.',
    'There are more stars in the universe than grains of sand on Earth, by most estimates.'
  ];

  /* Countries: name | aliases | capital | currency | time zone */
  const COUNTRY_RAW = [
    'United Kingdom|uk,britain,great britain,england,scotland,wales|London|Pound sterling (GBP)|Europe/London',
    'Ireland||Dublin|Euro (EUR)|Europe/Dublin',
    'France||Paris|Euro (EUR)|Europe/Paris',
    'Germany||Berlin|Euro (EUR)|Europe/Berlin',
    'Spain||Madrid|Euro (EUR)|Europe/Madrid',
    'Portugal||Lisbon|Euro (EUR)|Europe/Lisbon',
    'Italy||Rome|Euro (EUR)|Europe/Rome',
    'Netherlands|holland|Amsterdam|Euro (EUR)|Europe/Amsterdam',
    'Belgium||Brussels|Euro (EUR)|Europe/Brussels',
    'Switzerland||Bern|Swiss franc (CHF)|Europe/Zurich',
    'Austria||Vienna|Euro (EUR)|Europe/Vienna',
    'Sweden||Stockholm|Swedish krona (SEK)|Europe/Stockholm',
    'Norway||Oslo|Norwegian krone (NOK)|Europe/Oslo',
    'Denmark||Copenhagen|Danish krone (DKK)|Europe/Copenhagen',
    'Finland||Helsinki|Euro (EUR)|Europe/Helsinki',
    'Iceland||Reykjavik|Icelandic krona (ISK)|Atlantic/Reykjavik',
    'Poland||Warsaw|Polish zloty (PLN)|Europe/Warsaw',
    'Czech Republic|czechia|Prague|Czech koruna (CZK)|Europe/Prague',
    'Hungary||Budapest|Forint (HUF)|Europe/Budapest',
    'Greece||Athens|Euro (EUR)|Europe/Athens',
    'Croatia||Zagreb|Euro (EUR)|Europe/Zagreb',
    'Serbia||Belgrade|Serbian dinar (RSD)|Europe/Belgrade',
    'Romania||Bucharest|Romanian leu (RON)|Europe/Bucharest',
    'Turkey|turkiye|Ankara|Turkish lira (TRY)|Europe/Istanbul',
    'Russia||Moscow|Russian rouble (RUB)|Europe/Moscow',
    'Ukraine||Kyiv|Hryvnia (UAH)|Europe/Kiev',
    'United States|usa,america,united states of america|Washington, D.C.|US dollar (USD)|America/New_York',
    'Canada||Ottawa|Canadian dollar (CAD)|America/Toronto',
    'Mexico||Mexico City|Mexican peso (MXN)|America/Mexico_City',
    'Brazil||Brasilia|Real (BRL)|America/Sao_Paulo',
    'Argentina||Buenos Aires|Argentine peso (ARS)|America/Argentina/Buenos_Aires',
    'Chile||Santiago|Chilean peso (CLP)|America/Santiago',
    'Peru||Lima|Sol (PEN)|America/Lima',
    'Colombia||Bogota|Colombian peso (COP)|America/Bogota',
    'Venezuela||Caracas|Venezuelan bolivar (VES)|America/Caracas',
    'Cuba||Havana|Cuban peso (CUP)|America/Havana',
    'Jamaica||Kingston|Jamaican dollar (JMD)|America/Jamaica',
    'Egypt||Cairo|Egyptian pound (EGP)|Africa/Cairo',
    'South Africa||Pretoria (executive), Cape Town (legislative) and Bloemfontein (judicial)|Rand (ZAR)|Africa/Johannesburg',
    'Nigeria||Abuja|Naira (NGN)|Africa/Lagos',
    'Kenya||Nairobi|Kenyan shilling (KES)|Africa/Nairobi',
    'Ethiopia||Addis Ababa|Birr (ETB)|Africa/Addis_Ababa',
    'Morocco||Rabat|Moroccan dirham (MAD)|Africa/Casablanca',
    'Ghana||Accra|Cedi (GHS)|Africa/Accra',
    'Algeria||Algiers|Algerian dinar (DZD)|Africa/Algiers',
    'Tanzania||Dodoma|Tanzanian shilling (TZS)|Africa/Dar_es_Salaam',
    'Saudi Arabia||Riyadh|Saudi riyal (SAR)|Asia/Riyadh',
    'United Arab Emirates|uae|Abu Dhabi|Dirham (AED)|Asia/Dubai',
    'Iran||Tehran|Iranian rial (IRR)|Asia/Tehran',
    'Iraq||Baghdad|Iraqi dinar (IQD)|Asia/Baghdad',
    'Qatar||Doha|Qatari riyal (QAR)|Asia/Qatar',
    'India||New Delhi|Indian rupee (INR)|Asia/Kolkata',
    'Pakistan||Islamabad|Pakistani rupee (PKR)|Asia/Karachi',
    'Bangladesh||Dhaka|Taka (BDT)|Asia/Dhaka',
    'Sri Lanka||Sri Jayawardenepura Kotte (Colombo is the commercial capital)|Sri Lankan rupee (LKR)|Asia/Colombo',
    'Nepal||Kathmandu|Nepalese rupee (NPR)|Asia/Kathmandu',
    'Afghanistan||Kabul|Afghani (AFN)|Asia/Kabul',
    'China||Beijing|Renminbi / yuan (CNY)|Asia/Shanghai',
    'Japan||Tokyo|Yen (JPY)|Asia/Tokyo',
    'South Korea|korea|Seoul|Won (KRW)|Asia/Seoul',
    'North Korea||Pyongyang|North Korean won (KPW)|Asia/Pyongyang',
    'Taiwan||Taipei|New Taiwan dollar (TWD)|Asia/Taipei',
    'Mongolia||Ulaanbaatar|Togrog (MNT)|Asia/Ulaanbaatar',
    'Kazakhstan||Astana|Tenge (KZT)|Asia/Almaty',
    'Vietnam||Hanoi|Dong (VND)|Asia/Ho_Chi_Minh',
    'Thailand||Bangkok|Baht (THB)|Asia/Bangkok',
    'Singapore||Singapore|Singapore dollar (SGD)|Asia/Singapore',
    'Malaysia||Kuala Lumpur|Ringgit (MYR)|Asia/Kuala_Lumpur',
    'Indonesia||Jakarta|Rupiah (IDR)|Asia/Jakarta',
    'Philippines||Manila|Philippine peso (PHP)|Asia/Manila',
    'Australia||Canberra|Australian dollar (AUD)|Australia/Sydney',
    'New Zealand||Wellington|New Zealand dollar (NZD)|Pacific/Auckland',
    'Fiji||Suva|Fijian dollar (FJD)|Pacific/Fiji'
  ];
  const MULTI_ZONE = ['united states', 'canada', 'australia', 'russia', 'brazil', 'mexico', 'indonesia', 'kazakhstan'];

  /* Cities and regions: name|time zone */
  const CITY_RAW = (
    'new york|America/New_York;washington|America/New_York;boston|America/New_York;miami|America/New_York;' +
    'florida|America/New_York;atlanta|America/New_York;chicago|America/Chicago;texas|America/Chicago;' +
    'houston|America/Chicago;dallas|America/Chicago;denver|America/Denver;phoenix|America/Phoenix;' +
    'los angeles|America/Los_Angeles;san francisco|America/Los_Angeles;seattle|America/Los_Angeles;' +
    'las vegas|America/Los_Angeles;california|America/Los_Angeles;hawaii|Pacific/Honolulu;' +
    'honolulu|Pacific/Honolulu;alaska|America/Anchorage;anchorage|America/Anchorage;' +
    'toronto|America/Toronto;vancouver|America/Vancouver;montreal|America/Toronto;' +
    'sydney|Australia/Sydney;melbourne|Australia/Melbourne;brisbane|Australia/Brisbane;' +
    'perth|Australia/Perth;adelaide|Australia/Adelaide;darwin|Australia/Darwin;auckland|Pacific/Auckland;' +
    'dubai|Asia/Dubai;hong kong|Asia/Hong_Kong;shanghai|Asia/Shanghai;beijing|Asia/Shanghai;' +
    'mumbai|Asia/Kolkata;delhi|Asia/Kolkata;bangalore|Asia/Kolkata;karachi|Asia/Karachi;' +
    'tokyo|Asia/Tokyo;osaka|Asia/Tokyo;seoul|Asia/Seoul;bangkok|Asia/Bangkok;' +
    'london|Europe/London;birmingham|Europe/London;manchester|Europe/London;edinburgh|Europe/London;' +
    'glasgow|Europe/London;cardiff|Europe/London;dublin|Europe/Dublin;paris|Europe/Paris;berlin|Europe/Berlin;' +
    'madrid|Europe/Madrid;rome|Europe/Rome;moscow|Europe/Moscow;istanbul|Europe/Istanbul;' +
    'cairo|Africa/Cairo;johannesburg|Africa/Johannesburg;cape town|Africa/Johannesburg;lagos|Africa/Lagos;' +
    'nairobi|Africa/Nairobi;tel aviv|Asia/Jerusalem;jerusalem|Asia/Jerusalem;sao paulo|America/Sao_Paulo;' +
    'rio|America/Sao_Paulo;buenos aires|America/Argentina/Buenos_Aires;lima|America/Lima;bogota|America/Bogota;' +
    'utc|UTC;gmt|Etc/GMT'
  );

  const PLACES = [];
  const COUNTRIES = COUNTRY_RAW.map(r => {
    const p = r.split('|');
    return { name: p[0], alias: p[1] ? p[1].split(',') : [], cap: p[2], cur: p[3], tz: p[4] };
  });
  function addPlace(n, tz, label, c, multi) {
    PLACES.push({ n: n, re: new RegExp('\\b' + escRe(n) + '\\b'), tz: tz, label: label, c: c, multi: !!multi });
  }
  COUNTRIES.forEach(c => {
    const multi = MULTI_ZONE.indexOf(c.name.toLowerCase()) > -1;
    [c.name.toLowerCase()].concat(c.alias).forEach(n => addPlace(n, c.tz, c.name, c, multi));
  });
  CITY_RAW.split(';').forEach(x => {
    const p = x.split('|');
    addPlace(p[0], p[1], p[0] === 'utc' || p[0] === 'gmt' ? p[0].toUpperCase() : titleCase(p[0]), null, false);
  });
  PLACES.sort((a, b) => b.n.length - a.n.length);

  function findPlace(s, countriesOnly) {
    for (let i = 0; i < PLACES.length; i++) {
      const p = PLACES[i];
      if (countriesOnly && !p.c) continue;
      if (p.re.test(s)) return p;
    }
    return null;
  }

  const ELEMENTS = {
    hydrogen: 'H', helium: 'He', lithium: 'Li', carbon: 'C', nitrogen: 'N', oxygen: 'O', sodium: 'Na',
    magnesium: 'Mg', aluminium: 'Al', aluminum: 'Al', silicon: 'Si', iron: 'Fe', copper: 'Cu', zinc: 'Zn',
    silver: 'Ag', gold: 'Au', tin: 'Sn', lead: 'Pb', mercury: 'Hg', potassium: 'K', calcium: 'Ca',
    chlorine: 'Cl', neon: 'Ne', uranium: 'U'
  };

  /* General knowledge: [ [all of these must match], answer ] */
  const KB = [
    [[/speed of light/], 'About 299,792 km per second (roughly 186,282 miles per second).'],
    [[/\bsun\b/, /(how far|distance|away)/], 'About 150 million km (93 million miles) from Earth. Sunlight takes about 8 minutes 20 seconds to get here.'],
    [[/\bmoon\b/, /(how far|distance|away)/], 'About 384,400 km (238,900 miles) from Earth on average.'],
    [[/(how many|number of).*planets/], 'Eight: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus and Neptune.'],
    [[/(largest|biggest) planet/], 'Jupiter is the biggest planet in our solar system.'],
    [[/hottest planet/], 'Venus, at around 465°C on the surface. It is hotter than Mercury because of its thick atmosphere.'],
    [[/red planet/], 'Mars is known as the Red Planet.'],
    [[/(tallest|highest) mountain/], 'Mount Everest, at about 8,849 metres above sea level.'],
    [[/longest river/], 'The Nile (about 6,650 km) is traditionally named the longest. Some measurements put the Amazon ahead.'],
    [[/(largest|biggest) ocean/], 'The Pacific Ocean.'],
    [[/(largest|biggest) country/], 'Russia is the largest country by area.'],
    [[/smallest country/], 'Vatican City, at about 0.44 square kilometres.'],
    [[/(most populous|biggest population|most people)/], 'India has the largest population, having overtaken China in 2023.'],
    [[/how many continents/], 'Seven: Africa, Antarctica, Asia, Australia/Oceania, Europe, North America and South America.'],
    [[/(how many|number of).*bones/], 'An adult human has 206 bones.'],
    [[/(how many|number of).*teeth/], 'Adults usually have 32 teeth, including wisdom teeth.'],
    [[/boiling point.*water|water.*boil/], 'Water boils at 100°C (212°F) at sea level.'],
    [[/freezing point.*water|water.*freeze/], 'Water freezes at 0°C (32°F).'],
    [[/\bh2o\b/], 'H2O is water: two hydrogen atoms and one oxygen atom.'],
    [[/(value of pi|what is pi\b|what's pi\b)/], 'Pi is about 3.14159265358979.'],
    [[/(who).*(invent).*(telephone|phone)/], 'Alexander Graham Bell was granted the first US telephone patent in 1876.'],
    [[/(who).*(invent).*(light ?bulb)/], 'Thomas Edison and Joseph Swan both developed practical light bulbs around 1879.'],
    [[/who.*wrote.*romeo/], 'William Shakespeare wrote Romeo and Juliet.'],
    [[/who.*painted.*mona lisa/], 'Leonardo da Vinci painted the Mona Lisa.'],
    [[/who.*(first).*(man|person|human).*(moon)/], 'Neil Armstrong, on 20 July 1969, during the Apollo 11 mission.'],
    [[/when.*(world war (2|ii|two)|ww2)/], 'World War II ran from 1939 to 1945.'],
    [[/when.*(world war (1|i|one)|ww1)/], 'World War I ran from 1914 to 1918.'],
    [[/titanic/], 'The Titanic sank on 15 April 1912 after hitting an iceberg on its maiden voyage.'],
    [[/first.*president.*(us|usa|united states|america)/], 'George Washington was the first President of the United States.'],
    [[/(fastest).*(land )?animal/], 'The cheetah, which can sprint at over 100 km/h (about 65 mph).'],
    [[/(largest|biggest).*animal/], 'The blue whale is the largest animal known to have ever lived.'],
    [[/tallest animal/], 'The giraffe.'],
    [[/(how many|number of).*legs.*spider/], 'Spiders have eight legs.'],
    [[/(how many).*days.*year/], 'A normal year has 365 days. A leap year has 366.'],
    [[/(how many).*seconds.*hour/], '3,600 seconds in an hour.'],
    [[/(how many).*minutes.*day/], '1,440 minutes in a day.'],
    [[/\bbinary\b/], 'Binary is a number system using only 0 and 1. Computers use it for everything.'],
    [[/what is (an? )?(ai|artificial intelligence)/], 'Software that does tasks that normally need human thinking, like understanding language. I am the opposite of that.'],
    [[/what is (a )?potato/], 'A starchy tuber from the Andes, and the greatest vegetable. It is not a cat.'],
    [[/what is (a )?cat\b|about cats/], 'A small carnivorous mammal, domesticated for thousands of years. Cats sleep 12 to 16 hours a day.'],
    [[/octopus/, /hearts?/], 'Octopuses have three hearts.'],
    [[/honey/, /(spoil|go off|expire|bad)/], 'Honey barely ever spoils. Sealed, it can last for thousands of years.'],
    [[/(how many).*players.*(football|soccer)/], 'Eleven players per side.'],
    [[/(how many).*sides.*hexagon/], 'A hexagon has 6 sides.'],
    [[/(how many).*sides.*octagon/], 'An octagon has 8 sides.'],
    [[/who.*(discover|discovered).*gravity/], 'Isaac Newton described the law of universal gravitation in the 1600s. The falling apple story is probably embellished.'],
    [[/who.*(discover|discovered).*penicillin/], 'Alexander Fleming discovered penicillin in 1928.'],
    [[/who.*wrote.*harry potter/], 'J.K. Rowling wrote the Harry Potter books.'],
    [[/(deepest).*(ocean|sea)|mariana/], 'The Challenger Deep in the Mariana Trench, about 10,900 metres down.'],
    [[/(largest|biggest) desert/], 'Antarctica is the largest desert overall. The Sahara is the largest hot desert.'],
    [[/who is (the )?(current|new)?.*(president|prime minister|king|queen)/], 'I have no live internet, so I might be out of date on current leaders. Check a news site to be sure.']
  ];

  /* Unit conversions */
  const UNITS = {};
  function addUnit(cat, factor, names) { names.split(',').forEach(n => { UNITS[n] = [cat, factor]; }); }
  addUnit('len', 1000, 'km,kms,kilometre,kilometres,kilometer,kilometers');
  addUnit('len', 1, 'm,metre,metres,meter,meters');
  addUnit('len', 0.01, 'cm,centimetre,centimetres,centimeter,centimeters');
  addUnit('len', 0.001, 'mm,millimetre,millimetres,millimeter,millimeters');
  addUnit('len', 1609.344, 'mile,miles,mi');
  addUnit('len', 0.3048, 'ft,foot,feet');
  addUnit('len', 0.0254, 'in,inch,inches');
  addUnit('len', 0.9144, 'yd,yard,yards');
  addUnit('mass', 1, 'kg,kilo,kilos,kilogram,kilograms');
  addUnit('mass', 0.001, 'g,gram,grams');
  addUnit('mass', 0.45359237, 'lb,lbs,pound,pounds');
  addUnit('mass', 0.028349523125, 'oz,ounce,ounces');
  addUnit('mass', 6.35029318, 'stone,st');
  addUnit('vol', 1, 'l,litre,litres,liter,liters');
  addUnit('vol', 0.001, 'ml,millilitre,millilitres,milliliter,milliliters');
  addUnit('vol', 3.785411784, 'gallon,gallons,gal');
  addUnit('vol', 0.568261485, 'pint,pints');
  addUnit('temp', 0, 'c,celsius,centigrade');
  addUnit('temp', 1, 'f,fahrenheit');
  addUnit('temp', 2, 'k,kelvin');

  /* =========================================================
     Maths (safe recursive-descent parser, no eval)
     ========================================================= */
  function fmtNum(v) {
    return Number(v.toPrecision(12)).toLocaleString('en-GB', { maximumFractionDigits: 10 });
  }

  function evalTokens(tk) {
    let i = 0;
    const peek = () => tk[i];
    const next = () => tk[i++];
    function expr() {
      let v = term();
      while (peek() === '+' || peek() === '-') { const o = next(); const r = term(); v = o === '+' ? v + r : v - r; }
      return v;
    }
    function term() {
      let v = power();
      while (peek() === '*' || peek() === '/' || peek() === '%') {
        const o = next(); const r = power();
        v = o === '*' ? v * r : o === '/' ? v / r : v % r;
      }
      return v;
    }
    function power() {
      const b = unary();
      if (peek() === '^') { next(); return Math.pow(b, power()); }
      return b;
    }
    function unary() {
      if (peek() === '-') { next(); return -unary(); }
      if (peek() === '+') { next(); return unary(); }
      return prim();
    }
    function prim() {
      const t = next();
      if (t === undefined) throw new Error('end');
      if (t === 'sqrt') { const v = prim(); if (v < 0) throw new Error('neg'); return Math.sqrt(v); }
      if (t === '(') { const v = expr(); if (next() !== ')') throw new Error('paren'); return v; }
      if (/^\d*\.?\d+$/.test(t)) return parseFloat(t);
      throw new Error('bad');
    }
    const v = expr();
    if (i !== tk.length) throw new Error('extra');
    return v;
  }

  /* returns null (no maths), {ok:true,val,text} or {ok:false} */
  function tryMath(t) {
    let s = t.toLowerCase();
    const pc = s.match(/(\d+(?:\.\d+)?)\s*(?:%|percent)\s*of\s*(\d+(?:\.\d+)?)/);
    if (pc) { const v = parseFloat(pc[1]) * parseFloat(pc[2]) / 100; return { ok: true, val: v, text: fmtNum(v) }; }
    s = s.replace(/square root of\s*([\d.]+)/g, 'sqrt($1)')
      .replace(/([\d.]+)\s*squared/g, '($1^2)')
      .replace(/([\d.]+)\s*cubed/g, '($1^3)')
      .replace(/\bplus\b/g, '+')
      .replace(/\bminus\b/g, '-')
      .replace(/\b(times|multiplied by)\b/g, '*')
      .replace(/(\d)\s*x\s*(\d)/g, '$1*$2')
      .replace(/\b(divided by|over)\b/g, '/')
      .replace(/\bto the power of\b/g, '^')
      .replace(/\bmod\b/g, '%');
    const cands = s.match(/(?:sqrt|[\d.()+\-*\/^%\s])+/g);
    if (!cands) return null;
    cands.sort((a, b) => b.length - a.length);
    for (let c = 0; c < cands.length; c++) {
      const cand = cands[c];
      if (!/\d/.test(cand) || !/[+\-*\/^%]|sqrt/.test(cand)) continue;
      const tk = cand.match(/sqrt|\d*\.?\d+|[()+\-*\/^%]/g);
      if (!tk || tk.join('') !== cand.replace(/\s/g, '')) continue;
      try {
        const v = evalTokens(tk);
        if (!isFinite(v)) return { ok: false };
        return { ok: true, val: v, text: fmtNum(v) };
      } catch (e) { /* not real maths, try the next candidate */ }
    }
    return null;
  }

  /* =========================================================
     Smart helpers: time, countdowns, conversions
     ========================================================= */
  function offsetHours(tz) {
    const d = new Date();
    const a = new Date(d.toLocaleString('en-US', { timeZone: tz }));
    const b = new Date(d.toLocaleString('en-US'));
    return Math.round((a - b) / 60000) / 60;
  }

  function describeTime(place) {
    const tz = place ? place.tz : undefined;
    const d = new Date();
    try {
      const t = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
      const dt = new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
      if (!place) return "It's " + t + ' on ' + dt + ' (your device time).';
      const zp = new Intl.DateTimeFormat('en-GB', { timeZone: tz, timeZoneName: 'short' }).formatToParts(d)
        .filter(p => p.type === 'timeZoneName')[0];
      let out = "It's " + t + ' on ' + dt + ' in ' + place.label + (zp ? ' (' + zp.value + ')' : '') + '.';
      const diff = offsetHours(tz);
      if (diff === 0) out += " That's the same time as you.";
      else out += " That's " + Math.abs(diff) + ' hour' + (Math.abs(diff) === 1 ? '' : 's') + (diff > 0 ? ' ahead of you.' : ' behind you.');
      if (place.multi) out += ' ' + place.label + ' has several time zones, so this is for ' + (place.c ? place.c.cap.split(' (')[0] : 'the main one') + '. Try a city name for others.';
      return out;
    } catch (e) {
      return "I know that place, but my clock can't read its time zone on this device.";
    }
  }

  function countdown(s) {
    const m = s.match(/(christmas|halloween|new year|valentine|bonfire night)/);
    if (!m) return null;
    const defs = { 'christmas': [11, 25], 'halloween': [9, 31], 'new year': [0, 1], 'valentine': [1, 14], 'bonfire night': [10, 5] };
    const names = { 'christmas': 'Christmas', 'halloween': 'Halloween', 'new year': 'New Year', 'valentine': "Valentine's Day", 'bonfire night': 'Bonfire Night' };
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let target = new Date(now.getFullYear(), defs[m[1]][0], defs[m[1]][1]);
    if (target < today) target = new Date(now.getFullYear() + 1, defs[m[1]][0], defs[m[1]][1]);
    const days = Math.round((target - today) / 86400000);
    if (days === 0) return "It's " + names[m[1]] + ' today!';
    return days + ' day' + (days === 1 ? '' : 's') + ' until ' + names[m[1]] + '.';
  }

  function convert(s) {
    let v, a, b;
    const m = s.match(/(-?\d+(?:\.\d+)?)\s*°?\s*([a-z]+)\s+(?:to|in|into|as)\s+°?\s*([a-z]+)/);
    if (m) { v = parseFloat(m[1]); a = m[2]; b = m[3]; }
    else {
      const m2 = s.match(/how many\s+([a-z]+)\s+(?:are\s+)?in\s+(-?\d+(?:\.\d+)?)\s*([a-z]+)/);
      if (!m2) return null;
      v = parseFloat(m2[2]); a = m2[3]; b = m2[1];
    }
    const A = UNITS[a], B = UNITS[b];
    if (!A || !B || A[0] !== B[0]) return null;
    let out;
    if (A[0] === 'temp') {
      const c = A[1] === 0 ? v : A[1] === 1 ? (v - 32) * 5 / 9 : v - 273.15;
      out = B[1] === 0 ? c : B[1] === 1 ? c * 9 / 5 + 32 : c + 273.15;
    } else out = v * A[1] / B[1];
    let text = fmtNum(v) + ' ' + a + ' = ' + fmtNum(out) + ' ' + b;
    if (/gal/.test(a + b)) text += ' (US gallons)';
    return text + '.';
  }

  /* =========================================================
     Reply engines
     ========================================================= */
  function nm() { return state.displayName || 'friend'; }
  function fill(t) { return t.replace(/\{name\}/g, nm()); }

  function dumbReply(raw) {
    const s = raw.toLowerCase();
    const m = tryMath(raw);
    if (m) {
      award('maths');
      if (!m.ok) return 'Dividing by zero? That is how you make a black hole. Please stop.';
      const wrong = m.val + pick([1, -1, 2, 3, 10, 100, 0.5, -7]);
      return pick(DUMB_MATHS).replace(/\{x\}/g, fmtNum(wrong));
    }
    if (/potato|chips/.test(s)) award('potato');
    if (/\bcats?\b|kitten/.test(s)) award('cat');
    for (let i = 0; i < DUMB_TRIGGERS.length; i++) {
      if (DUMB_TRIGGERS[i][0].test(s)) return fill(pick(DUMB_TRIGGERS[i][1]));
    }
    return pick(DUMB_FALLBACK);
  }

  function smartReply(raw) {
    const s = raw.toLowerCase().trim();
    const m = tryMath(raw);
    if (m) {
      award('maths');
      if (!m.ok) return "That one is undefined. You can't divide by zero.";
      return pick(['That is ' + m.text + '.', 'The answer is ' + m.text + '.', m.text + '.']);
    }
    if (/potato|chips/.test(s)) award('potato');
    if (/\bcats?\b|kitten/.test(s)) award('cat');
    if (/^(hi|hello|hey|yo|hiya|good (morning|afternoon|evening))\b/.test(s))
      return 'Hello ' + nm() + '! Smart Mode is on. I can do maths, jokes, and your local time and date. For much more, try Smart Mode 2.0.';
    if (/how are you|how's it going/.test(s)) return 'Running smoothly, thanks for asking. How can I help?';
    if (/(your name|who are you)/.test(s)) return "I'm David 4. In Smart Mode I'm still David, just wearing glasses.";
    if (/thank/.test(s)) return "You're welcome!";
    if (/\b(bye|goodbye|see you|goodnight)\b/.test(s)) return 'Goodbye ' + nm() + '! Come back soon.';
    if (/joke|make me laugh/.test(s)) return pick(SMART_JOKES);
    if (/(flip|toss).*coin|coin (flip|toss)/.test(s)) return 'It landed on ' + (Math.random() < 0.5 ? 'heads.' : 'tails.');
    if (/(roll|throw).*(dice|die)|\bdice\b/.test(s)) return 'You rolled a ' + rnd(1, 6) + '.';
    const rn = s.match(/random number.*?(\d+)\s*(?:and|to|-)\s*(\d+)/);
    if (rn) { const lo = Math.min(+rn[1], +rn[2]), hi = Math.max(+rn[1], +rn[2]); return 'Your random number is ' + rnd(lo, hi) + '.'; }
    if (/\b(time|date|what day|day is it|clock)\b/.test(s)) {
      if (state.mode === 'smart' && findPlace(s))
        return 'In Smart Mode I only know your local time. Switch to Smart Mode 2.0 and I can tell you the time in any country.\n\n' + describeTime(null);
      if (state.mode === 'smart2') {
        const place = findPlace(s);
        if (place) award('time');
        return describeTime(place);
      }
      return describeTime(null);
    }
    if (/\bhelp\b|what can you do/.test(s)) {
      return state.mode === 'smart2'
        ? 'Smart Mode 2.0 can: tell the time and date in any country, give capitals and currencies, convert units, count down to holidays, answer general knowledge, do maths and share real fun facts.'
        : 'Smart Mode can: do maths, tell jokes, flip coins, roll dice and give your local time and date.';
    }
    return null;
  }

  function smart2Reply(raw) {
    const s = raw.toLowerCase().trim();

    if (/(days?|how long|countdown|how far).*(until|till|to|before)|until|till/.test(s)) {
      const c = countdown(s);
      if (c) return c;
    }
    const conv = convert(s);
    if (conv) return conv;

    const sym = s.match(/(?:symbol|abbreviation)\s+(?:for|of)\s+([a-z]+)/);
    if (sym && ELEMENTS[sym[1]]) return 'The chemical symbol for ' + sym[1] + ' is ' + ELEMENTS[sym[1]] + '.';

    if (/(fun fact|random fact|interesting fact|tell me a fact|did you know)/.test(s)) return 'Fun fact: ' + pick(REAL_FACTS);

    const country = findPlace(s, true);
    if (country && /capital/.test(s)) return 'The capital of ' + country.label + ' is ' + country.c.cap + '.';
    if (country && /(currency|money)/.test(s)) return 'The currency of ' + country.label + ': ' + country.c.cur + '.';
    if (country && /time ?zone/.test(s)) return country.label + ' uses the ' + country.tz.replace(/_/g, ' ') + ' time zone.';

    if (/\b(time|date|what day|day is it|clock)\b/.test(s)) {
      const place = findPlace(s);
      if (place) award('time');
      return describeTime(place);
    }

    for (let i = 0; i < KB.length; i++) {
      const ok = KB[i][0].every(re => re.test(s));
      if (ok) return KB[i][1];
    }
    return null;
  }

  function makeReply(raw) {
    const nameSet = raw.match(/^(?:my name is|call me)\s+([\w\- ]{1,20})$/i);
    if (nameSet) {
      state.displayName = nameSet[1].trim();
      if (state.mode === 'dumb') return 'Nice to meet you, ' + state.displayName + '! I will forget that in about four seconds.';
      return 'Nice to meet you, ' + state.displayName + '. I will call you that from now on.';
    }
    if (state.mode === 'dumb') return dumbReply(raw);
    if (state.mode === 'smart') {
      const r = smartReply(raw);
      if (!r) return pick(SMART_FALLBACK);
      return Math.random() < 0.12 ? r + '\n' + pick(SLIPS) : r;
    }
    return smart2Reply(raw) || smartReply(raw) || pick(S2_FALLBACK);
  }

  /* =========================================================
     Daily quote and fact
     ========================================================= */
  function dayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

  function quoteOfDay() {
    if (state.forced.quote !== null) return ALL_QUOTES[state.forced.quote];
    const h = hash('q' + dayKey());
    const list = h % 2 === 1 ? REAL_QUOTES : DUMB_QUOTES;
    return list[Math.floor(h / 2) % list.length];
  }
  function factOfDay() {
    if (state.forced.fact !== null) return FALSE_FACTS[state.forced.fact];
    return FALSE_FACTS[hash('f' + dayKey()) % FALSE_FACTS.length];
  }
  function quoteIntro(q) {
    const list = q.real ? REAL_INTROS : DUMB_INTROS;
    return list[hash('i' + dayKey()) % list.length];
  }

  function renderDaily() {
    const q = quoteOfDay();
    $('#qIntro').textContent = quoteIntro(q);
    $('#qText').textContent = '“' + q.text + '”';
    $('#qBy').textContent = '— ' + q.by;
    $('#fText').textContent = factOfDay();
    $('#fcOut').textContent = '';
    $('#daily').classList.toggle('collapsed', state.dailyHidden);
  }

  /* =========================================================
     Achievements and toast
     ========================================================= */
  const ACH = {
    first: ['👋', 'First words', 'Said something to David'],
    broke: ['💥', 'Broke David', 'Caused a crash'],
    smart: ['🧠', 'Big brain', 'Switched on Smart Mode'],
    smart2: ['🚀', 'Mega brain', 'Switched on Smart Mode 2.0'],
    time: ['🌍', 'Time traveller', 'Asked the time somewhere else'],
    maths: ['➕', 'Maths wizard', 'Got David to do maths'],
    potato: ['🥔', 'Potato person', 'Mentioned potatoes'],
    cat: ['🐱', 'Cat person', 'Mentioned cats'],
    os: ['🖥️', 'Welcome to David OS', 'Tried the David OS theme'],
    quote: ['💬', 'Quote hunter', 'Asked David for a quote'],
    factcheck: ['🔍', 'Fact checker', 'Fact-checked a fact']
  };
  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), 2800);
  }
  function award(id) {
    if (!ACH[id] || state.ach.indexOf(id) > -1) return;
    state.ach.push(id);
    store.set('ach', state.ach);
    toast(ACH[id][0] + ' Achievement: ' + ACH[id][1]);
  }
  function renderAch() {
    const ul = $('#achList');
    ul.innerHTML = '';
    Object.keys(ACH).forEach(id => {
      const li = document.createElement('li');
      const got = state.ach.indexOf(id) > -1;
      if (!got) li.className = 'locked';
      const ic = document.createElement('span');
      ic.className = 'ach-icon';
      ic.textContent = ACH[id][0];
      const box = document.createElement('div');
      const b = document.createElement('b');
      b.textContent = ACH[id][1];
      const sm = document.createElement('small');
      sm.textContent = got ? ACH[id][2] : 'Locked';
      box.appendChild(b);
      box.appendChild(sm);
      li.appendChild(ic);
      li.appendChild(box);
      ul.appendChild(li);
    });
  }

  /* =========================================================
     Chat UI
     ========================================================= */
  const chat = $('#chat');
  function scrollDown() { chat.scrollTop = chat.scrollHeight; }

  function makeRow(who, text) {
    const row = document.createElement('div');
    row.className = 'msg ' + who;
    const b = document.createElement('div');
    b.className = 'bubble';
    b.textContent = text || '';
    row.appendChild(b);
    chat.appendChild(row);
    scrollDown();
    return b;
  }
  function saveMsg(who, text) {
    state.history.push({ w: who, t: text });
    if (state.history.length > 80) state.history = state.history.slice(-80);
    store.set('history', state.history);
  }
  function addMsg(who, text) { makeRow(who, text); saveMsg(who, text); }

  async function typeMsg(text) {
    const b = makeRow('bot', '');
    const step = Math.max(1, Math.ceil(text.length / 90));
    for (let i = 0; i < text.length; i += step) {
      b.textContent = text.slice(0, i + step);
      scrollDown();
      await sleep(16);
    }
    b.textContent = text;
    saveMsg('bot', text);
    scrollDown();
  }

  function addThinking() {
    const row = document.createElement('div');
    row.className = 'msg bot';
    const b = document.createElement('div');
    b.className = 'bubble thinking';
    const label = document.createElement('div');
    label.className = 'label';
    label.textContent = 'Thinking...';
    const bar = document.createElement('div');
    bar.className = 'bar';
    const fill = document.createElement('i');
    bar.appendChild(fill);
    b.appendChild(label);
    b.appendChild(bar);
    row.appendChild(b);
    chat.appendChild(row);
    scrollDown();
    return { row: row, label: label, fill: fill };
  }

  const DUMB_THINK = [
    [[10, 'Loading brain...'], [45, 'Brain not found'], [99, 'Almost there...'], [30, 'Went backwards...'], [100, 'Done (I think)']],
    [[20, 'Thinking...'], [99, 'Thinking harder...'], [5, 'Forgot what I was thinking'], [100, 'Remembered!']],
    [[50, 'Asking a potato...'], [99, 'The potato said nothing'], [100, 'Taking that as a yes']]
  ];
  async function thinkAnim(th, mode) {
    let seq, delay;
    if (mode === 'dumb') { seq = pick(DUMB_THINK); delay = 300; }
    else if (mode === 'smart') { seq = [[40, 'Thinking...'], [100, 'Got it']]; delay = 170; }
    else { seq = [[25, 'Searching my big brain...'], [65, 'Cross-checking facts...'], [100, 'Done']]; delay = 180; }
    for (let i = 0; i < seq.length; i++) {
      th.fill.style.width = seq[i][0] + '%';
      th.label.textContent = seq[i][1];
      await sleep(delay);
    }
  }

  /* =========================================================
     Crash
     ========================================================= */
  async function doCrash() {
    const c = $('#crash');
    const lines = [
      'David has encountered a problem.',
      'Collecting error info... (it was a potato)',
      'Rebooting David...',
      'Reinstalling brain... 0%',
      'David is back!'
    ];
    c.classList.remove('hidden');
    for (let i = 0; i < lines.length; i++) {
      $('#crashMsg').textContent = lines[i];
      $('#crashBar').style.width = ((i + 1) / lines.length * 100) + '%';
      await sleep(700);
    }
    c.classList.add('hidden');
    $('#crashBar').style.width = '0';
    state.stats.crashes++;
    store.set('stats', state.stats);
    award('broke');
    state.displayName = 'Stranger';
    await typeMsg(pick([
      "Hello! Who are you? I've forgotten absolutely everything. Even what a potato is.",
      'Huh? Where am I? Who are you? ...Do you have snacks?'
    ]));
  }

  /* =========================================================
     Sending messages
     ========================================================= */
  async function handleCommand(raw) {
    const cmd = raw.toLowerCase().trim();
    if (cmd === ':admin') {
      if (state.admin) openAdmin();
      else await typeMsg('Nice try. Access denied. (David is also denied access to himself.)');
      return true;
    }
    if (cmd === ':quote') {
      const q = quoteOfDay();
      award('quote');
      await typeMsg(quoteIntro(q) + '\n“' + q.text + '” — ' + q.by);
      return true;
    }
    if (cmd === ':fact') {
      await typeMsg("David's fact of the day: " + factOfDay());
      return true;
    }
    if (cmd === ':clear') { clearChat(); return true; }
    if (cmd === ':help') {
      await typeMsg('Commands: :quote, :fact, :clear, :help\nUse the buttons at the top to switch between Dumb, Smart and Smart 2.0.');
      return true;
    }
    return false;
  }

  async function onSend(raw) {
    raw = raw.trim();
    if (!raw || state.busy) return;
    $('#msgInput').value = '';
    addMsg('user', raw);
    award('first');
    state.busy = true;
    try {
      state.stats.messages++;
      state.stats.modes[state.mode] = (state.stats.modes[state.mode] || 0) + 1;
      store.set('stats', state.stats);

      if (raw.charAt(0) === ':' && await handleCommand(raw)) return;

      if (/\bquote\b/i.test(raw) && /(of the day|daily|today)/i.test(raw)) {
        award('quote');
        const q = quoteOfDay();
        await typeMsg(quoteIntro(q) + '\n“' + q.text + '” — ' + q.by);
        return;
      }

      if (state.mode === 'dumb' && state.randomCrash && Math.random() < 0.04) {
        await doCrash();
        return;
      }

      const th = addThinking();
      await thinkAnim(th, state.mode);
      th.row.remove();
      await typeMsg(makeReply(raw));
    } finally {
      state.busy = false;
      renderChips();
    }
  }

  function clearChat() {
    state.history = [];
    store.set('history', []);
    chat.innerHTML = '';
    greet();
  }

  /* =========================================================
     Modes
     ========================================================= */
  const MODE_INFO = {
    dumb: 'Dumb Mode: David is at his natural level.',
    smart: 'Smart Mode: maths, jokes, coin flips and your local time and date.',
    smart2: 'Smart Mode 2.0: time and date in any country, capitals, currencies, conversions, countdowns and lots of knowledge.'
  };
  const CHIPS = {
    dumb: ['Tell me a joke', "What's 2+2?", 'Are you smart?', 'What time is it?'],
    smart: ['What is 12 * (3 + 4)?', 'Tell me a joke', "What's the date today?", 'Flip a coin'],
    smart2: ['Time in Tokyo', 'Capital of Peru', '10 miles to km', 'Days until Christmas', 'Fun fact']
  };

  function renderChips() {
    const box = $('#chips');
    box.innerHTML = '';
    CHIPS[state.mode].forEach(t => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = t;
      b.addEventListener('click', () => onSend(t));
      box.appendChild(b);
    });
  }

  function renderMode() {
    $$('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === state.mode));
    $('#modeInfo').textContent = MODE_INFO[state.mode];
    renderChips();
  }

  function setMode(m) {
    if (m === state.mode) return;
    state.mode = m;
    store.set('mode', m);
    renderMode();
    if (m === 'smart') award('smart');
    if (m === 'smart2') award('smart2');
    const msg = {
      dumb: 'Back to being dumb. It feels so good.',
      smart: 'Smart Mode on. I can now do maths, jokes and local time. Allegedly.',
      smart2: 'Smart Mode 2.0 online! I know the time in any country, loads of facts, conversions and more. Try: time in Tokyo.'
    }[m];
    addMsg('bot', msg);
  }

  function greet() {
    const msgs = {
      dumb: 'Hello ' + nm() + "! I'm David 4. I got a big upgrade: now I'm even dumber, plus I have two smart modes. Allegedly.",
      smart: 'Hello ' + nm() + '! David 4 here, in Smart Mode.',
      smart2: 'Hello ' + nm() + '! David 4 here, in Smart Mode 2.0. Ask me about time zones, facts or conversions.'
    };
    addMsg('bot', msgs[state.mode]);
  }

  /* =========================================================
     David OS theme
     ========================================================= */
  const OS_DIALOGS = {
    potatoes: ['My Potatoes', 'Potatoes: 14\nLegs per potato: 14\nPotatoes currently awake: 3'],
    cats: ['Cat Folder', 'This folder contains 0 cats.\nThis folder contains 1 very large cat (it is a loaf of bread).'],
    bin: ['Recycle Bin', "Contains: David's last brain cell.\nRestore? Error: it is too small to restore."],
    exe: ['David.exe', 'David.exe is already running. And so is David. Sadly.']
  };
  const OS_ERRORS = [
    ['David.exe', 'David.exe has stopped being smart.'],
    ['Warning', 'Three potatoes detected inside the CPU.'],
    ['Cat.dll', 'Cat.dll is sitting on the keyboard. Please wait.'],
    ['Error', 'Task failed successfully.'],
    ['Disk space', 'Your disk is 100% full of sandwiches.'],
    ['Brain.sys', 'Brain not found. Press OK to ignore this.']
  ];

  function showDialog(title, msg) {
    $('#dlgTitle').textContent = title;
    $('#dlgMsg').textContent = msg;
    $('#dialog').classList.remove('hidden');
  }

  async function runBoot() {
    const boot = $('#boot');
    const msgs = ['Starting David OS...', 'Loading potatoes...', 'Feeding cats...', 'Almost ready...'];
    boot.classList.remove('hidden');
    $('#bootBar').style.width = '0';
    for (let i = 0; i < msgs.length; i++) {
      $('#bootMsg').textContent = msgs[i];
      $('#bootBar').style.width = ((i + 1) / msgs.length * 100) + '%';
      await sleep(600);
    }
    boot.classList.add('hidden');
  }

  function setTheme(t, fromUser) {
    state.theme = t;
    store.set('theme', t);
    document.body.classList.remove('theme-neon', 'theme-os');
    document.body.classList.add('theme-' + t);
    const app = $('#app');
    app.style.left = '';
    app.style.top = '';
    app.style.transform = '';
    $('#startMenu').classList.add('hidden');
    $('#themeBtn').title = t === 'os' ? 'Switch to Neon theme' : 'Switch to David OS theme';
    if (t === 'os') {
      updateClock();
      if (fromUser) { award('os'); runBoot(); }
    }
  }

  function updateClock() {
    $('#clock').textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }

  function initOsBits() {
    $('#themeBtn').addEventListener('click', () => setTheme(state.theme === 'os' ? 'neon' : 'os', true));
    $('#startBtn').addEventListener('click', e => { e.stopPropagation(); $('#startMenu').classList.toggle('hidden'); });
    document.addEventListener('click', e => {
      if (!e.target.closest('#startMenu') && !e.target.closest('#startBtn')) $('#startMenu').classList.add('hidden');
    });
    $$('[data-start]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.start;
      $('#startMenu').classList.add('hidden');
      if (k === 'neon') setTheme('neon', true);
      else if (k === 'shutdown') showDialog('Shut Down', 'David refuses to shut down. He does not know how.');
      else showDialog(OS_DIALOGS[k][0], OS_DIALOGS[k][1]);
    }));
    $$('[data-icon]').forEach(b => b.addEventListener('click', () => {
      const d = OS_DIALOGS[b.dataset.icon];
      showDialog(d[0], d[1]);
    }));
    $$('[data-win]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.win;
      if (k === 'close') showDialog('David 4', 'You cannot close David. He is already gone.');
      else if (k === 'min') showDialog('David 4', 'David is too big to minimise. He ate a lot of potatoes.');
      else showDialog('David 4', 'David is already as big as he gets.');
    }));
    $('#dlgOk').addEventListener('click', () => $('#dialog').classList.add('hidden'));

    /* drag the window by its title bar */
    const app = $('#app'), tb = $('#titlebar');
    let drag = null;
    tb.addEventListener('pointerdown', e => {
      if (state.theme !== 'os' || e.target.closest('.tb-btns')) return;
      const r = app.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      app.style.left = r.left + 'px';
      app.style.top = r.top + 'px';
      app.style.transform = 'none';
      tb.setPointerCapture(e.pointerId);
    });
    tb.addEventListener('pointermove', e => {
      if (!drag) return;
      app.style.left = Math.max(0, Math.min(window.innerWidth - 120, e.clientX - drag.dx)) + 'px';
      app.style.top = Math.max(0, Math.min(window.innerHeight - 90, e.clientY - drag.dy)) + 'px';
    });
    const stop = () => { drag = null; };
    tb.addEventListener('pointerup', stop);
    tb.addEventListener('pointercancel', stop);

    setInterval(updateClock, 20000);
    setInterval(() => {
      if (state.theme === 'os' && !state.busy && $('#dialog').classList.contains('hidden') &&
          $('#nameOverlay').classList.contains('hidden') && Math.random() < 0.5) {
        const e = pick(OS_ERRORS);
        showDialog(e[0], e[1]);
      }
    }, 50000);
  }

  /* =========================================================
     Admin panel (Ollie123)
     ========================================================= */
  function openAdmin() {
    const qs = $('#aQuote'), fs = $('#aFact');
    if (!qs.options.length) {
      ALL_QUOTES.forEach((q, i) => {
        const o = document.createElement('option');
        o.value = i;
        o.textContent = (q.real ? '[real] ' : '[David] ') + q.text.slice(0, 48);
        qs.appendChild(o);
      });
      FALSE_FACTS.forEach((f, i) => {
        const o = document.createElement('option');
        o.value = i;
        o.textContent = f.slice(0, 56);
        fs.appendChild(o);
      });
    }
    $('#aRandomCrash').checked = state.randomCrash;
    refreshStats();
    $('#adminModal').classList.remove('hidden');
  }
  function refreshStats() {
    const s = state.stats;
    $('#aStats').textContent =
      'Messages: ' + s.messages + '\nCrashes: ' + s.crashes +
      '\nDumb / Smart / Smart 2.0: ' + (s.modes.dumb || 0) + ' / ' + (s.modes.smart || 0) + ' / ' + (s.modes.smart2 || 0) +
      '\nAchievements: ' + state.ach.length + ' of ' + Object.keys(ACH).length;
  }
  function initAdmin() {
    $('#aClose').addEventListener('click', () => $('#adminModal').classList.add('hidden'));
    $('#aQuoteSet').addEventListener('click', () => { state.forced.quote = +$('#aQuote').value; renderDaily(); toast('Quote set'); });
    $('#aFactSet').addEventListener('click', () => { state.forced.fact = +$('#aFact').value; renderDaily(); toast('Fact set'); });
    $('#aReset').addEventListener('click', () => { state.forced = { quote: null, fact: null }; renderDaily(); toast('Back to date-based'); });
    $('#aSayBtn').addEventListener('click', () => {
      const t = $('#aSay').value.trim();
      if (!t) return;
      $('#aSay').value = '';
      $('#adminModal').classList.add('hidden');
      typeMsg(t);
    });
    $('#aRandomCrash').addEventListener('change', e => { state.randomCrash = e.target.checked; store.set('randomCrash', state.randomCrash); });
    $('#aCrash').addEventListener('click', async () => {
      $('#adminModal').classList.add('hidden');
      if (state.busy) return;
      state.busy = true;
      try { await doCrash(); } finally { state.busy = false; }
    });
    $('#aAchReset').addEventListener('click', () => { state.ach = []; store.set('ach', []); refreshStats(); toast('Achievements reset'); });
    $('#aClearChat').addEventListener('click', () => { $('#adminModal').classList.add('hidden'); clearChat(); });
  }

  /* =========================================================
     Startup
     ========================================================= */
  function startWithName(name) {
    state.name = name;
    store.set('name', name);
    state.displayName = name;
    state.admin = name.toLowerCase() === 'ollie123';
    $('#nameOverlay').classList.add('hidden');
    if (!state.history.length) greet();
    $('#msgInput').focus();
  }

  function init() {
    state.displayName = state.name;
    state.admin = state.name.toLowerCase() === 'ollie123';

    $$('.mode-btn').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
    $('#composer').addEventListener('submit', e => { e.preventDefault(); onSend($('#msgInput').value); });
    $('#nameForm').addEventListener('submit', e => {
      e.preventDefault();
      const v = $('#nameInput').value.trim();
      if (v) startWithName(v);
    });
    $('#renameBtn').addEventListener('click', () => {
      $('#nameInput').value = state.name;
      $('#nameOverlay').classList.remove('hidden');
      $('#nameInput').focus();
    });
    $('#clearBtn').addEventListener('click', clearChat);
    $('#dailyToggle').addEventListener('click', () => {
      state.dailyHidden = !state.dailyHidden;
      store.set('dailyHidden', state.dailyHidden);
      $('#daily').classList.toggle('collapsed', state.dailyHidden);
    });
    $('#achBtn').addEventListener('click', () => { renderAch(); $('#achModal').classList.remove('hidden'); });
    $('#achClose').addEventListener('click', () => $('#achModal').classList.add('hidden'));
    $('#fcBtn').addEventListener('click', () => { $('#fcOut').textContent = pick(FACT_CHECKS); award('factcheck'); });

    initOsBits();
    initAdmin();

    renderDaily();
    renderMode();
    setTheme(state.theme, false);

    state.history.forEach(m => makeRow(m.w, m.t));

    if (state.name) {
      $('#nameOverlay').classList.add('hidden');
      if (!state.history.length) greet();
    } else {
      $('#nameInput').focus();
    }
  }

  init();
})();
