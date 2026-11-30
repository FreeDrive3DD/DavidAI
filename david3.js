(function () {
'use strict';
/* ---------- storage (all keys prefixed d3_ so David 1/2 are untouched) ---------- */
const $ = id => document.getElementById(id);
const get = (k, d) => { try { const v = localStorage.getItem('d3_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
const put = (k, v) => { try { localStorage.setItem('d3_' + k, JSON.stringify(v)); } catch (e) {} };
const uid = () => Math.random().toString(36).slice(2, 10);
const pick = a => a[Math.floor(Math.random() * a.length)];

let me = get('me', '');
let users = get('users', {});
let chats = get('chats', []);
let smart = get('smart', false);
let cur = null, busy = false;

const ADMIN_USER = 'ollie123', ADMIN_PASS = ':admin';
const isAdmin = () => sessionStorage.getItem('d3_admin') === '1';

/* ---------- SMART MODE: safe maths (recursive descent, no eval) ---------- */
function calc(src) {
  const tk = src.match(/\d+\.?\d*|\.\d+|[()+\-*/%^]/g) || [];
  if (tk.join('') !== src.replace(/\s+/g, '')) throw new Error('bad');
  let i = 0;
  const peek = () => tk[i], next = () => tk[i++];
  function expr() { let v = term(); while (peek() === '+' || peek() === '-') v = next() === '+' ? v + term() : v - term(); return v; }
  function term() {
    let v = unary();
    while (['*', '/', '%'].includes(peek())) {
      const o = next(), r = unary();
      if ((o === '/' || o === '%') && r === 0) throw new Error('div0');
      v = o === '*' ? v * r : o === '/' ? v / r : v % r;
    }
    return v;
  }
  function unary() { if (peek() === '-') { next(); return -unary(); } if (peek() === '+') { next(); return unary(); } return power(); }
  function power() { const b = prim(); if (peek() === '^') { next(); return Math.pow(b, unary()); } return b; }
  function prim() {
    const t = next();
    if (t === '(') { const v = expr(); if (next() !== ')') throw new Error('paren'); return v; }
    if (t === undefined || isNaN(Number(t))) throw new Error('bad');
    return Number(t);
  }
  const r = expr();
  if (i < tk.length) throw new Error('bad');
  if (!isFinite(r)) throw new Error('inf');
  return r;
}
function findMath(text) {
  let t = ' ' + text.toLowerCase() + ' ';
  t = t.replace(/what'?s|what is|calculate|compute|how much is|whats|equals|=|\?/g, ' ')
    .replace(/multiplied by|times|\bx\b|×/g, '*').replace(/divided by|over|÷/g, '/')
    .replace(/to the power of/g, '^').replace(/\bplus\b/g, '+').replace(/\bminus\b/g, '-')
    .replace(/(\d)\s*x\s*(\d)/g, '$1*$2').replace(/(\d+(?:\.\d+)?)\s*squared/g, '$1^2')
    .replace(/(\d),(\d{3})/g, '$1$2').trim();
  if (/^[\d\s+\-*/().%^]+$/.test(t) && /\d/.test(t) && /[+\-*/%^]/.test(t)) {
    try { return { expr: t.replace(/\s+/g, ' '), val: calc(t) }; } catch (e) { return { err: e.message }; }
  }
  return null;
}
const fmt = n => String(Math.round(n * 1e10) / 1e10);

const CAPITALS = { france: 'Paris', england: 'London', 'united kingdom': 'London', uk: 'London', spain: 'Madrid', italy: 'Rome', germany: 'Berlin', japan: 'Tokyo', china: 'Beijing', india: 'New Delhi', canada: 'Ottawa', australia: 'Canberra', usa: 'Washington, D.C.', 'united states': 'Washington, D.C.', russia: 'Moscow', brazil: 'Brasília', egypt: 'Cairo', ireland: 'Dublin', scotland: 'Edinburgh', wales: 'Cardiff', portugal: 'Lisbon', greece: 'Athens', mexico: 'Mexico City', norway: 'Oslo', sweden: 'Stockholm', netherlands: 'Amsterdam', poland: 'Warsaw', turkey: 'Ankara', argentina: 'Buenos Aires', 'south korea': 'Seoul' };
const JOKES = ['Why did the computer get cold? It left its Windows open.', 'I told my computer I needed a break. Now it won\'t stop sending me Kit-Kat ads.', 'Why do programmers prefer dark mode? Because light attracts bugs.'];

/* ---------- SMART MODE: intent detection ---------- */
function smartReply(raw) {
  const t = raw.toLowerCase().replace(/[^\w\s'?+\-*/().%^=×÷,]/g, ' ').replace(/\s+/g, ' ').trim();
  const has = re => re.test(t);
  const m = findMath(raw);
  if (m) return m.err ? (m.err === 'div0' ? 'That divides by zero, which isn\'t defined.' : 'I couldn\'t work that calculation out.') : m.expr.replace(/\*/g, '×').replace(/\//g, '÷') + ' = ' + fmt(m.val) + '.';
  if (has(/^(hi|hello|hey|hiya|yo|howdy|good (morning|afternoon|evening))\b/)) return pick(['Hello! How can I help?', 'Hi there! What can I do for you?']);
  if (has(/\b(your name|who are you|what are you called|what('s| is) ur name)\b/)) return 'I\'m David 3.';
  if (has(/\bhow are you|how('s| is) it going|how do you do\b/)) return 'I\'m doing well, thanks. How are you?';
  if (has(/\bwho (made|created|built|invented) you\b/)) return 'I was built as a funny chatbot project. David 3 is the third version.';
  if (has(/\bare you (an? )?(ai|robot|bot|real|human)\b/)) return 'I\'m a chatbot running locally in your browser, not a human.';
  if (has(/\bare you (smart|clever|intelligent)\b/)) return 'In Smart Mode, I can handle basic maths, simple facts, the time and date, and small talk. I\'m not a large language model.';
  if (has(/\bwhat (time|is the time)\b|\bcurrent time\b/)) return 'It\'s ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + '.';
  if (has(/\b(what|which)('s| is)? (the )?(date|day)\b|\btoday'?s date\b|what day is it/)) return 'Today is ' + new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '.';
  const cap = t.match(/capital (?:city )?of (?:the )?([a-z ]+?)\??$/);
  if (cap) { const c = CAPITALS[cap[1].trim()]; return c ? c + '.' : 'I don\'t know the capital of ' + cap[1].trim() + '.'; }
  if (has(/\b(thanks|thank you|thx|cheers)\b/)) return 'You\'re welcome!';
  if (has(/\b(bye|goodbye|see you|goodnight|good night)\b/)) return 'Goodbye!';
  if (has(/\b(joke|funny)\b/)) return pick(JOKES);
  if (has(/^(help|what can you do)/)) return 'Try: maths (e.g. 12 * (3 + 4)), capitals ("capital of Spain"), the time, the date, or just say hello.';
  if (has(/^(is|are|do|does|can|will|was|were|did|should|could|would)\b/)) return 'I can\'t verify that, and I\'d rather not guess. I only know basic facts.';
  return 'I don\'t know the answer to that. In Smart Mode I only cover basic maths, a few facts, the time/date, and small talk.';
}

/* ---------- DUMB MODE ---------- */
const recent = [];
function fresh(arr) {
  let c, n = 0;
  do { c = pick(arr); n++; } while (recent.includes(c) && n < 12);
  recent.push(c); if (recent.length > 10) recent.shift();
  return c;
}
const D = {
  greet: ['hello. i have successfully detected a human. unfortunately.', 'oh. you again. i mean, hello.', 'hi. i was just staring at a wall. it won.', 'greetings, carbon-based friend. i forgot the rest.'],
  name: ['david 3. the third attempt. this is going well.', 'i am david 3. david 1 and 2 are in a drawer somewhere.', 'my name is david. the 3 is for "three braincells, shared".'],
  smart: ['i once forgot how to open a door.', 'extremely. i can nearly count to potato.', 'smart? i tried to alt-tab a real window yesterday.'],
  how: ['i am functioning at 3% and emotionally at 400%.', 'great! i think. i forgot what i was asked.', 'well. i found a sock. it was a good day.'],
  thanks: ['no problem. i have no idea what i did.', 'you\'re welcome. i accept payment in cheese.'],
  bye: ['bye. i will forget you in 3... 2... who are you?', 'goodbye. i will wave. *waves at the wrong wall*'],
  joke: ['why did the chicken cross the road? i don\'t know, i was the road.', 'knock knock. who\'s there? me. me who? exactly. i also don\'t know.'],
  time: ['it is currently "later". maybe "earlier". i lost the clock.', 'time is a flat circle. also i can\'t read clocks.'],
  generic: ['i have thought about this for 0.2 seconds. result: sandwich.', 'that sounds like a question. bold of you.', 'my brain just opened 40 tabs. none of them are about this.', 'beep boop. i mean, no.', 'i would answer, but a pigeon is standing on my keyboard.', 'ask me again in a different language. i won\'t understand that either.', 'the answer is probably blue.', 'error 404: opinion not found.', 'i read that twice and understood it zero times.', 'definitely. or the opposite. one of those.', 'processing... processing... oops, i processed a cheese instead.', 'my sources say "ask someone else". my sources are a lamp.', 'good question. terrible david.', 'i\'m going to say yes, purely because it sounds confident.', 'hold on, my brain is on a tea break.', 'what if the real answer was the friends we made along the way. no. it\'s a potato.', 'i have decided that this is tomorrow\'s david\'s problem.', 'wow. words. a lot of them.', 'i\'m not saying i\'m confused, but i just put my own name in the wrong box.', 'that\'s above my pay grade. i am not paid.'],
  echo: w => ['"' + w + '"? i had a cousin named that. he was a toaster.', 'you said "' + w + '". my brain heard "snack".', 'oh, "' + w + '". i have so many thoughts. all of them are wrong.']
};
function dumbReply(raw) {
  const t = raw.toLowerCase();
  const m = findMath(raw);
  if (m && !m.err) {
    const off = pick([1, -1, 2, 10, 7]);
    return pick(['probably ' + fmt(m.val + off) + '. i\'m not a calculator.', 'easy. it\'s ' + fmt(m.val + off) + '. i counted on my fingers. i have none.', fmt(m.val + off) + '? maybe? math is just numbers having arguments.']);
  }
  if (/^(hi|hello|hey|yo|hiya)\b/.test(t)) return fresh(D.greet);
  if (/your name|who are you/.test(t)) return fresh(D.name);
  if (/are you (smart|clever|intelligent)/.test(t)) return fresh(D.smart);
  if (/how are you/.test(t)) return fresh(D.how);
  if (/thank|thx/.test(t)) return fresh(D.thanks);
  if (/\bbye\b|goodbye/.test(t)) return fresh(D.bye);
  if (/joke/.test(t)) return fresh(D.joke);
  if (/what time|the time/.test(t)) return fresh(D.time);
  if (/capital of/.test(t)) return pick(['the capital of that is "capital". obviously.', 'a big city. with buildings. probably.']);
  const words = raw.trim().split(/\s+/);
  if (words.length > 1 && Math.random() < 0.3) return fresh(D.echo(words[Math.floor(Math.random() * words.length)].replace(/[?!.,]/g, '')));
  return fresh(D.generic);
}

/* ---------- chat ---------- */
const store = () => put('chats', chats);
const myChats = () => chats.filter(c => c.user === me).sort((a, b) => b.ts - a.ts);
const curChat = () => chats.find(c => c.id === cur);

function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }

function drawMsg(role, text) {
  const m = el('div', 'msg ' + role);
  m.appendChild(el('div', 'av', role === 'david' ? 'D' : (me[0] || 'U').toUpperCase()));
  m.appendChild(el('div', 'bub', text));
  $('inner').appendChild(m); toBottom(); return m;
}
const toBottom = () => requestAnimationFrame(() => { $('chat').scrollTop = $('chat').scrollHeight; });

function welcome() {
  const w = el('div', 'welcome');
  const bot = el('div', '', '🤖'); bot.style.fontSize = '54px'; w.appendChild(bot);
  w.appendChild(el('h1', '', 'David 3'));
  w.appendChild(el('p', '', smart ? 'Smart Mode is on. Ask me basic maths, facts, or the time.' : 'Ask me anything. I will probably get it wrong.'));
  return w;
}
function render() {
  $('inner').textContent = '';
  const c = curChat();
  if (!c || !c.msgs.length) $('inner').appendChild(welcome());
  else c.msgs.forEach(x => drawMsg(x.r, x.t));
  drawList(); drawMode();
}
function drawList() {
  const box = $('convs'); box.textContent = '';
  myChats().forEach(c => {
    const d = el('div', 'conv' + (c.id === cur ? ' on' : ''), c.title);
    d.onclick = () => { cur = c.id; render(); $('side').classList.remove('open'); };
    box.appendChild(d);
  });
}
function drawMode() {
  $('smartSw').classList.toggle('on', smart);
  $('smartSub').textContent = smart ? 'On: actually helpful' : 'Off: pure chaos';
  const p = $('modePill'); p.textContent = smart ? '● Smart Mode' : 'Dumb Mode';
  p.className = 'pill ' + (smart ? 'smartOn' : 'dumbOn');
}
function newChat() {
  const c = { id: uid(), user: me, title: 'New conversation', msgs: [], ts: Date.now() };
  chats.push(c); cur = c.id; store(); render(); $('in').focus();
}
function isBanned() { return !!(users[me] && users[me].banned); }
function lockIfBanned() {
  const b = isBanned();
  $('in').disabled = b; $('send').disabled = b;
  $('in').placeholder = b ? 'You have been banned from David 3.' : 'Message David 3...';
  return b;
}

function send() {
  users = get('users', users);
  if (lockIfBanned() || busy) return;
  const text = $('in').value.trim();
  if (!text) return;
  if (!curChat()) newChat();
  const c = curChat();
  if (!c.msgs.length) { c.title = text.slice(0, 32); $('inner').textContent = ''; }
  c.msgs.push({ r: 'user', t: text }); c.ts = Date.now();
  users[me].msgs = (users[me].msgs || 0) + 1; users[me].seen = Date.now();
  put('users', users); store();
  drawMsg('user', text);
  $('in').value = ''; $('in').style.height = '44px';
  busy = true;
  const ty = drawMsg('david', ''); const b = ty.querySelector('.bub');
  b.className = 'bub typing'; b.innerHTML = '<span></span><span></span><span></span>';
  setTimeout(() => {
    ty.remove();
    const reply = smart ? smartReply(text) : dumbReply(text);
    c.msgs.push({ r: 'david', t: reply }); store();
    drawMsg('david', reply); drawList(); busy = false; $('in').focus();
  }, 500 + Math.random() * 900);
}

/* ---------- name / users ---------- */
function askName() { $('nameModal').classList.remove('hidden'); $('nameIn').focus(); }
function setName() {
  const n = $('nameIn').value.trim();
  if (!n) { $('nameErr').textContent = 'Please type a name.'; return; }
  if (n.toLowerCase() === ADMIN_USER) { $('nameErr').textContent = 'That name is reserved. Pick another (admin login is in the sidebar).'; return; }
  me = n; put('me', me);
  users = get('users', users);
  if (!users[me]) users[me] = { banned: false, created: Date.now(), seen: Date.now(), msgs: 0 };
  users[me].seen = Date.now(); put('users', users);
  $('nameModal').classList.add('hidden'); $('nameErr').textContent = '';
  startUser();
}
function startUser() {
  const mine = myChats();
  cur = mine.length ? mine[0].id : null;
  if (!cur) newChat(); else render();
  lockIfBanned();
}

/* ---------- admin (frontend-only, see warning in panel) ---------- */
let tab = 'dash', viewChat = null;
function openAdmin() { $('adminModal').classList.remove('hidden'); drawAdmin(); }
function closeAdmin() { $('adminModal').classList.add('hidden'); }
function drawAdmin() {
  const b = $('adminBody'); b.textContent = '';
  if (!isAdmin()) {
    b.classList.remove('wide'); b.appendChild(el('h3', '', 'Admin login')).style.margin = '0';
    const u = el('input'); u.placeholder = 'Username'; u.autocomplete = 'off';
    const p = el('input'); p.type = 'password'; p.placeholder = 'Password';
    const err = el('div', 'err'); const go = el('button', 'btn pri', 'Log in'); const x = el('button', 'btn', 'Cancel');
    const tryLogin = () => {
      if (u.value.trim().toLowerCase() === ADMIN_USER && p.value === ADMIN_PASS) { sessionStorage.setItem('d3_admin', '1'); tab = 'dash'; drawAdmin(); }
      else err.textContent = 'Wrong username or password.';
    };
    go.onclick = tryLogin; p.onkeydown = e => { if (e.key === 'Enter') tryLogin(); }; x.onclick = closeAdmin;
    b.append(u, p, err, go, x); u.focus(); return;
  }
  b.classList.add('wide');
  users = get('users', {}); chats = get('chats', []);
  const head = el('div', 'tabs');
  [['dash', 'Dashboard'], ['users', 'Users'], ['chats', 'Chats'], ['sys', 'System']].forEach(([k, l]) => {
    const t = el('button', 'btn' + (tab === k ? ' on' : ''), l); t.onclick = () => { tab = k; viewChat = null; drawAdmin(); }; head.appendChild(t);
  });
  const sp = el('span', 'sp'); sp.style.flex = '1'; head.appendChild(sp);
  const lo = el('button', 'btn danger', 'Log out'); lo.onclick = () => { sessionStorage.removeItem('d3_admin'); drawAdmin(); };
  const cl = el('button', 'btn', 'Close'); cl.onclick = closeAdmin; head.append(lo, cl);
  b.appendChild(head);
  const names = Object.keys(users);
  if (tab === 'dash') {
    const s = el('div', 'stats');
    [[names.length, 'Users'], [names.filter(n => users[n].banned).length, 'Banned'], [chats.length, 'Conversations'], [chats.reduce((a, c) => a + c.msgs.length, 0), 'Messages']].forEach(([v, l]) => { const d = el('div', 'stat'); d.appendChild(el('b', '', v)); d.appendChild(el('small', '', l)); s.appendChild(d); });
    b.appendChild(s);
    b.appendChild(el('div', 'warn', 'Security note: this admin login runs entirely in your browser. The username and password are visible to anyone who views the page source, and the data lives in this browser\'s localStorage only, so it can only see users and chats from this device. It is fine for a joke site, but it is not real security. Real admin control needs a server or database that checks the login.'));
  }
  if (tab === 'users') {
    const t = el('table'); const tr = el('tr'); ['User', 'Status', 'Messages', 'Last seen', 'Actions'].forEach(h => tr.appendChild(el('th', '', h))); t.appendChild(tr);
    names.forEach(n => {
      const r = el('tr'); const u = users[n];
      r.appendChild(el('td', '', n));
      const st = el('td'); st.appendChild(el('span', 'tag ' + (u.banned ? 'no' : 'ok'), u.banned ? 'Banned' : 'Active')); r.appendChild(st);
      r.appendChild(el('td', '', u.msgs || 0)); r.appendChild(el('td', '', new Date(u.seen).toLocaleString('en-GB')));
      const a = el('td');
      const bb = el('button', 'btn small', u.banned ? 'Unban' : 'Ban'); bb.onclick = () => { users[n].banned = !users[n].banned; put('users', users); if (n === me) lockIfBanned(); drawAdmin(); };
      const dd = el('button', 'btn small danger', 'Delete'); dd.onclick = () => { if (!confirm('Delete user "' + n + '" and their chats?')) return; delete users[n]; chats = chats.filter(c => c.user !== n); put('users', users); store(); if (n === me) { me = ''; put('me', ''); closeAdmin(); askName(); } drawAdmin(); };
      a.append(bb, dd); r.appendChild(a); t.appendChild(r);
    });
    const w = el('div', 'tscroll'); w.appendChild(t); b.appendChild(w);
    if (!names.length) b.appendChild(el('p', '', 'No users yet.'));
  }
  if (tab === 'chats') {
    if (viewChat) {
      const c = chats.find(x => x.id === viewChat);
      const back = el('button', 'btn small', '← Back'); back.onclick = () => { viewChat = null; drawAdmin(); }; b.appendChild(back);
      b.appendChild(el('b', '', (c ? c.user + ' — ' + c.title : 'Missing chat')));
      if (c) c.msgs.forEach(m => b.appendChild(el('div', '', (m.r === 'user' ? c.user : 'David') + ': ' + m.t)));
    } else {
      const t = el('table'); const tr = el('tr'); ['User', 'Title', 'Msgs', 'Actions'].forEach(h => tr.appendChild(el('th', '', h))); t.appendChild(tr);
      chats.slice().sort((a, b) => b.ts - a.ts).forEach(c => {
        const r = el('tr'); r.appendChild(el('td', '', c.user)); r.appendChild(el('td', '', c.title)); r.appendChild(el('td', '', c.msgs.length));
        const a = el('td'); const v = el('button', 'btn small', 'View'); v.onclick = () => { viewChat = c.id; drawAdmin(); };
        const d = el('button', 'btn small danger', 'Delete'); d.onclick = () => { chats = chats.filter(x => x.id !== c.id); store(); if (cur === c.id) { cur = null; startUser(); } drawAdmin(); };
        a.append(v, d); r.appendChild(a); t.appendChild(r);
      });
      const w = el('div', 'tscroll'); w.appendChild(t); b.appendChild(w);
      if (!chats.length) b.appendChild(el('p', '', 'No chats yet.'));
      const all = el('button', 'btn danger', 'Delete ALL chats'); all.onclick = () => { if (!confirm('Delete every chat?')) return; chats = []; store(); cur = null; startUser(); drawAdmin(); }; b.appendChild(all);
    }
  }
  if (tab === 'sys') {
    const bytes = Object.keys(localStorage).filter(k => k.startsWith('d3_')).reduce((a, k) => a + (localStorage.getItem(k) || '').length, 0);
    const rows = [['Version', 'David 3 (local build)'], ['Smart Mode', smart ? 'On' : 'Off'], ['Storage used', (bytes / 1024).toFixed(1) + ' KB (browser localStorage)'], ['Database', 'None (no server)'], ['Browser', navigator.userAgent], ['Time', new Date().toLocaleString('en-GB')]];
    const t = el('table'); rows.forEach(([k, v]) => { const r = el('tr'); r.appendChild(el('th', '', k)); r.appendChild(el('td', '', v)); t.appendChild(r); });
    const w = el('div', 'tscroll'); w.appendChild(t); b.appendChild(w);
  }
}

/* ---------- wiring ---------- */
function init() {
  $('send').onclick = send;
  $('in').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  $('in').addEventListener('input', function () { this.style.height = '44px'; this.style.height = Math.min(this.scrollHeight, 130) + 'px'; });
  $('newChat').onclick = () => { newChat(); $('side').classList.remove('open'); };
  $('clearBtn').onclick = () => { const c = curChat(); if (!c) return; c.msgs = []; c.title = 'New conversation'; store(); render(); };
  $('smartSw').onclick = () => { smart = !smart; put('smart', smart); render(); };
  $('menuBtn').onclick = () => $('side').classList.toggle('open');
  $('settingsBtn').onclick = () => { $('whoami').textContent = 'Signed in as ' + me; $('settingsModal').classList.remove('hidden'); };
  $('adminBtn').onclick = openAdmin;
  $('nameOk').onclick = setName;
  $('nameIn').addEventListener('keydown', e => { if (e.key === 'Enter') setName(); });
  $('changeName').onclick = () => { $('settingsModal').classList.add('hidden'); $('nameIn').value = ''; askName(); };
  $('wipeMine').onclick = () => { if (!confirm('Delete all your chats?')) return; chats = chats.filter(c => c.user !== me); store(); $('settingsModal').classList.add('hidden'); startUser(); };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).classList.add('hidden'));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') ['settingsModal', 'adminModal'].forEach(i => $(i).classList.add('hidden')); });
  setTimeout(() => { $('loader').classList.add('done'); setTimeout(() => $('loader').remove(), 600); }, 1700);
  if (me) { if (!users[me]) users[me] = { banned: false, created: Date.now(), seen: Date.now(), msgs: 0 }; put('users', users); startUser(); } else { drawMode(); askName(); }
}
init();
})();
