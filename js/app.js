/* ============================================================
   VČELIČKA – app.js
   Predpokladá: firebase compat SDK + auth, db, rtdb globálne
   ============================================================ */

'use strict';

/* ---- KONŠTANTY ---- */
const CATS = {
  sewing:   { label:'Krajčírstvo',     icon:'🧵' },
  cleaning: { label:'Upratovanie',     icon:'🧹' },
  digging:  { label:'Výkopové práce', icon:'⛏️' },
  delivery: { label:'Donáška',         icon:'🚗' },
  garden:   { label:'Záhrada',         icon:'🌿' },
  repair:   { label:'Opravár',         icon:'🔧' },
  painting: { label:'Maliar',          icon:'🎨' },
  moving:   { label:'Sťahovanie',      icon:'📦' },
  other:    { label:'Iné',             icon:'📋' },
};

const LOCAL_FIRMS = [
  { id:'lf1', title:'Krajčírstvo Mária – šitie na zákazku', category:'sewing',
    providerName:'Krajčírstvo Mária', price:'od 20€', duration:'1–5 dní', depositAmount:0,
    city:'Žilina', address:'Hviezdoslavova 12, Žilina', phone:'+421 905 123 456',
    description:'Profesionálne šitie dámskych a pánských odevov na zákazku. Opravy, úpravy, svadobné šaty. Konzultácia zdarma. Pôsobím v Žiline-Solinky od roku 2010.',
    rating:4.8, ratingCount:34, isLocal:true, providerId:'lf1', active:true },
  { id:'lf2', title:'Upratovacia Sveta – byty a domy', category:'cleaning',
    providerName:'Upratovacia Sveta', price:'8€/hod', duration:'2–4 hodiny', depositAmount:0,
    city:'Žilina', address:'Žilina a okolie', phone:'+421 911 234 567',
    description:'Profesionálne upratovanie bytov, domov, kancelárií. Ekologické čistiace prostriedky. Flexibilný rozvrh. Referencie k dispozícii.',
    rating:4.9, ratingCount:56, isLocal:true, providerId:'lf2', active:true },
  { id:'lf3', title:'Zemné práce – Ján Horváth', category:'digging',
    providerName:'Ján Horváth', price:'12€/hod', duration:'Podľa rozsahu', depositAmount:10,
    city:'Žilina a okolie', address:'Bytča, Žilina', phone:'+421 944 345 678',
    description:'Výkopové a zemné práce – jamy, priekopy, základy. Vlastné náradie a stroje. 15 rokov skúseností. Pôsobím v Žiline, Bytči a okolí.',
    rating:4.6, ratingCount:21, isLocal:true, providerId:'lf3', active:true },
  { id:'lf4', title:'Záhradníctvo Peter – starostlivosť o záhradu', category:'garden',
    providerName:'Záhradníctvo Peter', price:'10€/hod', duration:'Podľa dohody', depositAmount:0,
    city:'Žilina', address:'Žilina – Trnové, Bánová', phone:'+421 902 456 789',
    description:'Kosenie trávy, strihanie kríkov, výsadba, mulčovanie. Pravidelná starostlivosť aj jednorazové práce.',
    rating:4.7, ratingCount:18, isLocal:true, providerId:'lf4', active:true },
  { id:'lf5', title:'Maliar Tomáš – maľovanie bytov a domov', category:'painting',
    providerName:'Tomáš Maliar', price:'od 5€/m²', duration:'1–3 dni', depositAmount:20,
    city:'Žilina', address:'Žilina a okolie 30km', phone:'+421 918 567 890',
    description:'Maľovanie interiérov, fasád, stropov. Vlastné náradie, materiál na dohodu. Zákazky po celom Žilinskom kraji.',
    rating:4.5, ratingCount:29, isLocal:true, providerId:'lf5', active:true },
  { id:'lf6', title:'Sťahovanie Kysuce – profesionálne sťahovanie', category:'moving',
    providerName:'Sťahovanie Kysuce', price:'od 150€', duration:'Pol dňa – 2 dni', depositAmount:30,
    city:'Žilina, Kysuce', address:'Čadca, Žilina', phone:'+421 903 678 901',
    description:'Profesionálne sťahovanie bytov, domov, kancelárií. Vlastné vozidlo, zabalenie nábytku. Poistenie prepravovaného majetku.',
    rating:4.8, ratingCount:42, isLocal:true, providerId:'lf6', active:true },
  { id:'lf7', title:'Opravár Pavel – opravy a elektroinštalácie', category:'repair',
    providerName:'Pavel Opravár', price:'15€/hod', duration:'1–3 hodiny', depositAmount:0,
    city:'Žilina', address:'Žilina – Vlčince', phone:'+421 907 789 012',
    description:'Opravy domácich spotrebičov, drobné elektroinštalačné práce, opravy nábytku. Rýchly príchod.',
    rating:4.4, ratingCount:15, isLocal:true, providerId:'lf7', active:true },
  { id:'lf8', title:'Donáška Martin – rozvoz a nákupy', category:'delivery',
    providerName:'Martin Donáška', price:'5€/odvoz', duration:'Do 2 hodín', depositAmount:0,
    city:'Žilina a okolie', address:'Žilina', phone:'+421 915 890 123',
    description:'Rýchla donáška a rozvoz po Žiline a okolí. Nákupy, balíky, stahúvanie. Vlastné auto. K dispozícii aj víkendy.',
    rating:4.6, ratingCount:38, isLocal:true, providerId:'lf8', active:true },
];

/* ---- STAV ---- */
const S = {
  user: null,
  profile: null,
  service: null,
  allJobs: [],
  catFilter: '',
  searchQ: '',
  bookSlot: null,
  bookPay: 'card',
  chatId: null,
  chatUnsub: null,
  ratingVal: 0,
  ratingBookingId: null,
  ratingCustomerId: null,
};

/* ---- UTILS ---- */
const g = id => document.getElementById(id);
const TS = firebase.firestore.FieldValue.serverTimestamp;
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

function fmtDate(s) {
  if (!s) return '';
  try { return new Date(s).toLocaleDateString('sk-SK', { day:'numeric', month:'long', year:'numeric' }); }
  catch { return s; }
}
function fmtTime(ts) {
  if (!ts) return '';
  try { return new Date(ts).toLocaleTimeString('sk-SK', { hour:'2-digit', minute:'2-digit' }); }
  catch { return ''; }
}

let toastTimer;
function toast(msg, isErr = false) {
  const t = g('toast');
  t.textContent = msg;
  t.className = 'show' + (isErr ? ' err' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = ''; }, 3500);
}

function showLoad(text = '') {
  g('loading').style.display = 'flex';
  const lt = g('loading-text');
  if (lt) lt.textContent = text;
}
function hideLoad() { g('loading').style.display = 'none'; }

function goTo(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const sc = g(id);
  if (sc) sc.classList.add('active');
  window.scrollTo(0, 0);
  // Side effects
  if (id === 'chats-list') loadChatsList();
  if (id === 'browse') applyFilters();
}
window.goTo = goTo;

function stBadge(s) {
  const map = {
    pending:   '<span class="badge badge-gold">⏳ Čaká</span>',
    confirmed: '<span class="badge badge-ok">✓ Potvrdené</span>',
    completed: '<span class="badge badge-ok">✓ Hotovo</span>',
    cancelled: '<span class="badge badge-err">✕ Zrušené</span>',
  };
  return map[s] || `<span class="badge badge-blue">${s}</span>`;
}

/* ============================================================
   AUTH
   ============================================================ */
auth.onAuthStateChanged(async user => {
  if (user) {
    S.user = user;
    showLoad('Načítavam profil…');
    S.profile = await ensureProfile(user);
    hideLoad();
    if (!S.profile.role) { goTo('role'); }
    else { goTo('home'); initHome(); }
  } else {
    S.user = null; S.profile = null;
    hideLoad();
    goTo('splash');
  }
});

async function ensureProfile(user) {
  const ref = db.collection('users').doc(user.uid);
  const snap = await ref.get();
  if (!snap.exists) {
    const data = {
      uid: user.uid, name: user.displayName || 'Používateľ',
      email: user.email, photo: user.photoURL || null,
      role: null, city: 'Žilina',
      rating: 0, ratingCount: 0,
      createdAt: TS(),
    };
    await ref.set(data);
    return data;
  }
  return snap.data();
}

window.loginGoogle = async function () {
  showLoad('Prihlasovanie…');
  try {
    const p = new firebase.auth.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    await auth.signInWithPopup(p);
  } catch (e) {
    hideLoad();
    toast('Prihlásenie zlyhalo: ' + e.message, true);
  }
};

window.doLogout = async function () {
  if (!confirm('Odhlásiť sa?')) return;
  await auth.signOut();
};

window.setRole = async function (role) {
  showLoad('Ukladám…');
  await db.collection('users').doc(S.user.uid).update({ role });
  S.profile.role = role;
  hideLoad();
  goTo('home');
  initHome();
};

/* ============================================================
   HOME
   ============================================================ */
function initHome() {
  const h = new Date().getHours();
  g('h-greet').textContent = h < 12 ? 'Dobré ráno 👋' : h < 18 ? 'Dobrý deň 👋' : 'Dobrý večer 👋';
  g('h-name').textContent  = (S.profile?.name || '').split(' ')[0] || 'Používateľ';
  g('h-city').textContent  = S.profile?.city || 'Žilina';
  renderCats();
  loadAllJobs();
}

function renderCats() {
  const keys = ['sewing','cleaning','digging','delivery','garden','repair','painting','moving'];
  g('cats-grid').innerHTML = keys.map(k => `
    <div class="cat-c" onclick="browseBy('${k}')">
      <span class="cat-icon">${CATS[k].icon}</span>
      <div class="sb" style="font-size:14px">${CATS[k].label}</div>
      <div class="ts sm" id="cc-${k}" style="margin-top:3px">…</div>
    </div>`).join('');
}

async function loadAllJobs() {
  g('home-jobs').innerHTML = `<div class="empty"><div class="spin" style="margin:0 auto 12px"></div>Načítavam ponuky…</div>`;
  try {
    const snap = await db.collection('services')
      .where('active', '==', true)
      .orderBy('createdAt', 'desc')
      .limit(60).get();
    const fbJobs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    S.allJobs = [...fbJobs, ...LOCAL_FIRMS];
  } catch (e) {
    console.warn('Firestore load failed, using local only:', e.message);
    S.allJobs = [...LOCAL_FIRMS];
  }
  renderJobList(S.allJobs, 'home-jobs');
  // category counts
  Object.keys(CATS).forEach(k => {
    const el = g('cc-' + k);
    if (!el) return;
    const cnt = S.allJobs.filter(j => j.category === k).length;
    el.textContent = cnt + (cnt === 1 ? ' ponuka' : cnt < 5 ? ' ponuky' : ' ponúk');
  });
}

function renderJobList(jobs, containerId) {
  const el = g(containerId);
  if (!el) return;
  if (!jobs.length) {
    el.innerHTML = `<div class="empty">
      <div class="empty-icon">🐝</div>
      <div class="empty-text">Žiadne ponuky nenájdené.</div>
      <button class="btn btn-sm" style="width:auto;margin-top:16px" onclick="goTo('add-service')">➕ Pridaj prvú ponuku</button>
    </div>`;
    return;
  }
  el.innerHTML = jobs.map(j => {
    const cat = CATS[j.category] || CATS.other;
    return `<div class="jcard" onclick="showDetail('${j.id}')">
      <div class="j-ico">${cat.icon}</div>
      <div style="flex:1;min-width:0">
        <div class="j-title">${esc(j.title)}</div>
        <div class="j-meta">📍 ${esc(j.city || 'Žilina')} · ${j.incognito ? '🕵️ Inkognito' : esc(j.providerName || '')}</div>
        ${j.rating ? `<div style="color:var(--gold);font-size:12px;margin-top:2px">★ ${j.rating} (${j.ratingCount})</div>` : ''}
      </div>
      <div style="text-align:right;flex-shrink:0;margin-left:8px">
        <div class="j-price">${esc(j.price || '?')}</div>
        ${j.depositAmount ? `<div class="xs ts">záloha ${j.depositAmount}€</div>` : ''}
        ${j.isLocal ? '<div class="xs tok mt8">✓ overená</div>' : ''}
      </div>
    </div>`;
  }).join('');
}

/* ============================================================
   BROWSE / FILTER
   ============================================================ */
window.browseBy = function (cat) {
  S.catFilter = cat;
  document.querySelectorAll('.fpill').forEach(p => p.classList.remove('active'));
  const pill = document.querySelector(`.fpill[data-cat="${cat}"]`);
  if (pill) pill.classList.add('active');
  goTo('browse');
};

window.filterCat = function (el, cat) {
  S.catFilter = cat;
  document.querySelectorAll('.fpill').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  applyFilters();
};

window.filterJobs = function () {
  S.searchQ = g('search-input').value.toLowerCase().trim();
  applyFilters();
};

function applyFilters() {
  let jobs = [...S.allJobs];
  if (S.catFilter) jobs = jobs.filter(j => j.category === S.catFilter);
  if (S.searchQ)   jobs = jobs.filter(j =>
    (j.title || '').toLowerCase().includes(S.searchQ) ||
    (j.description || '').toLowerCase().includes(S.searchQ) ||
    (j.city || '').toLowerCase().includes(S.searchQ) ||
    (j.providerName || '').toLowerCase().includes(S.searchQ)
  );
  renderJobList(jobs, 'browse-jobs');
}

/* ============================================================
   SERVICE DETAIL
   ============================================================ */
window.showDetail = async function (id) {
  showLoad('Načítavam detail…');
  let job = S.allJobs.find(j => j.id === id);
  if (!job) {
    try {
      const d = await db.collection('services').doc(id).get();
      if (d.exists) job = { id: d.id, ...d.data() };
    } catch (e) {}
  }
  if (!job) { hideLoad(); toast('Ponuka nenájdená.', true); return; }
  S.service = job;

  const cat = CATS[job.category] || CATS.other;
  g('d-icon').textContent = cat.icon;
  g('d-title').textContent = job.title;
  g('d-sub').textContent   = cat.label + ' · ' + (job.city || 'Žilina');
  g('d-prov').textContent  = job.incognito ? '🕵️ Inkognito' : (job.providerName || 'Poskytovateľ');
  g('d-rating').textContent = job.rating ? `★ ${job.rating} (${job.ratingCount} hodnotení)` : 'Nové';
  g('d-source').innerHTML  = job.isLocal
    ? '<span class="badge badge-ok">✓ Overená lokálna firma</span>'
    : '<span class="badge badge-blue">Používateľ platformy</span>';
  g('d-price').textContent = job.price || 'Na dohodu';
  g('d-dur').textContent   = job.duration || 'Podľa dohody';
  g('d-dep').textContent   = job.depositAmount ? job.depositAmount + '€' : 'Bez zálohy';
  g('d-city-v').textContent = job.city || 'Žilina';
  g('d-desc').textContent  = job.description || '';

  // Deposit box
  g('d-dep-box').style.display = job.depositAmount ? 'block' : 'none';
  if (job.depositAmount) g('d-dep-amt').textContent = job.depositAmount + '€';

  // Contact
  const hasContact = job.address || job.phone;
  g('d-contact-sec').style.display = hasContact ? 'block' : 'none';
  if (hasContact) {
    g('d-contact').innerHTML = [
      job.address ? `📍 ${esc(job.address)}` : '',
      job.phone   ? `📞 <a href="tel:${job.phone}" style="color:var(--goldf)">${esc(job.phone)}</a>` : '',
    ].filter(Boolean).join('<br>');
  }

  // Buttons
  const isOwn    = S.user?.uid === job.providerId;
  const isLocal  = !!job.isLocal;
  const showChat = !isOwn && !isLocal;
  g('d-chat-btn').style.display  = showChat ? 'flex' : 'none';
  g('d-chat-bot').style.display  = showChat ? 'flex' : 'none';
  g('d-book-btn').textContent    = isLocal ? '📞 Kontaktovať' : (isOwn ? '✏️ Moja ponuka' : 'Rezervovať termín');
  if (isLocal) {
    g('d-book-btn').onclick = () => { if (job.phone) window.location.href = 'tel:' + job.phone; };
  } else if (isOwn) {
    g('d-book-btn').onclick = () => toast('Toto je tvoja vlastná ponuka.');
  } else {
    g('d-book-btn').onclick = startBooking;
  }

  // Reviews
  try {
    const rv = await db.collection('reviews')
      .where('targetId', '==', id).orderBy('createdAt', 'desc').limit(5).get();
    g('d-reviews').innerHTML = rv.empty
      ? '<div class="ts sm">Zatiaľ žiadne hodnotenia.</div>'
      : rv.docs.map(r => {
          const d = r.data();
          return `<div class="card" style="margin-bottom:10px">
            <div class="flex ac g10">
              <div class="av" style="width:36px;height:36px;font-size:16px">${d.reviewerPhoto ? `<img src="${esc(d.reviewerPhoto)}">` : '👤'}</div>
              <div>
                <div class="sb sm">${esc(d.reviewerName || 'Anonym')}</div>
                <div style="color:var(--gold);font-size:12px">${'★'.repeat(d.rating || 0)}${'☆'.repeat(5 - (d.rating || 0))}</div>
              </div>
            </div>
            ${d.comment ? `<p class="ts sm mt8">${esc(d.comment)}</p>` : ''}
          </div>`;
        }).join('');
  } catch {
    g('d-reviews').innerHTML = '<div class="ts sm">Hodnotenia sa nedali načítať.</div>';
  }

  hideLoad();
  goTo('sdetail');
};

/* ============================================================
   BOOKING
   ============================================================ */
function startBooking() {
  if (!S.user) { toast('Najskôr sa prihlás.'); goTo('splash'); return; }
  if (!S.service) return;
  S.bookSlot = null;
  S.bookPay  = 'card';
  g('b-date').min   = new Date().toISOString().split('T')[0];
  g('b-date').value = new Date().toISOString().split('T')[0];
  g('b-desc').value = '';
  document.querySelectorAll('.ts').forEach(t => t.classList.remove('sel'));
  document.querySelectorAll('.pm').forEach(m => {
    m.classList.toggle('sel', m.dataset.m === 'card');
  });
  gotoStep(1);
  goTo('booking');
}
window.startBooking = startBooking;

function gotoStep(n) {
  document.querySelectorAll('.bstep').forEach(s => s.classList.remove('active'));
  g('bs' + n)?.classList.add('active');
  for (let i = 1; i <= 3; i++) {
    const d = g('s' + i);
    if (!d) continue;
    d.classList.remove('active', 'done');
    if      (i < n)  { d.classList.add('done');   d.textContent = '✓'; }
    else if (i === n){ d.classList.add('active');  d.textContent = i; }
    else               { d.textContent = i; }
  }
  g('s-label').textContent = ['Termín a popis', 'Zabezpeka', 'Platba'][n - 1];
  if (n === 2) fillDepStep();
  if (n === 3) fillPayStep();
}

function fillDepStep() {
  const dep = S.service?.depositAmount || 0;
  g('bs2-dep').style.display   = dep ? 'block' : 'none';
  g('bs2-nodep').style.display = dep ? 'none'  : 'block';
  if (dep) {
    g('b-dep-v').textContent = dep + '€';
    g('b-tot-v').textContent = (dep + 1) + '€';
  }
}
function fillPayStep() {
  const dep = S.service?.depositAmount || 0;
  g('p-dep').textContent = dep + '€';
  g('p-tot').textContent = (dep + 1) + '€';
}

window.nextStep = function (n) {
  if (n === 2 && !S.bookSlot) { toast('Vyber čas termínu.'); return; }
  gotoStep(n);
};

window.selSlot = function (el) {
  document.querySelectorAll('.ts').forEach(t => t.classList.remove('sel'));
  el.classList.add('sel');
  S.bookSlot = el.textContent.trim();
};

window.selPay = function (el) {
  document.querySelectorAll('.pm').forEach(m => m.classList.remove('sel'));
  el.classList.add('sel');
  S.bookPay = el.dataset.m;
};

window.confirmBooking = async function () {
  const btn = g('confirm-book-btn');
  if (btn) btn.disabled = true;
  showLoad('Vytváram rezerváciu…');
  try {
    const dep = S.service.depositAmount || 0;
    await db.collection('bookings').add({
      serviceId:     S.service.id,
      serviceTitle:  S.service.title,
      providerId:    S.service.providerId,
      providerName:  S.service.incognito ? 'Inkognito' : (S.service.providerName || ''),
      customerId:    S.user.uid,
      customerName:  S.user.displayName,
      customerPhoto: S.user.photoURL || null,
      date:          g('b-date').value,
      time:          S.bookSlot,
      description:   g('b-desc').value.trim(),
      depositAmount: dep,
      platformFee:   1,
      paymentMethod: S.bookPay,
      status:        'pending',
      city:          S.service.city || 'Žilina',
      createdAt:     TS(),
    });

    // Init chat meta
    if (!S.service.isLocal) {
      const cid = [S.user.uid, S.service.providerId].sort().join('_');
      await db.collection('chatMeta').doc(cid).set({
        participants:  [S.user.uid, S.service.providerId],
        serviceTitle:  S.service.title,
        lastMessage:   '',
        lastMessageAt: TS(),
      }, { merge: true });
    }

    g('suc-s').textContent   = S.service.title;
    g('suc-d').textContent   = fmtDate(g('b-date').value) + ', ' + S.bookSlot;
    g('suc-dep').textContent = dep ? dep + '€ (bude vrátená)' : 'Bez zálohy';
    g('suc-t').textContent   = (dep + 1) + '€';
    hideLoad();
    goTo('bsuccess');
  } catch (e) {
    hideLoad();
    toast('Chyba: ' + e.message, true);
    console.error(e);
  }
  if (btn) btn.disabled = false;
};

/* ============================================================
   CHAT
   ============================================================ */
window.openChatFromDetail = function () {
  if (!S.service || !S.user) return;
  const s = S.service;
  openChat(s.providerId, s.incognito ? 'Poskytovateľ' : (s.providerName || 'Chat'), s.title);
};

function openChat(uid2, name, serviceTitle) {
  if (!S.user || !uid2) return;
  const cid = [S.user.uid, uid2].sort().join('_');
  S.chatId = cid;

  g('chat-title').textContent = name || 'Chat';
  g('chat-in').value = '';
  g('chat-msgs').innerHTML = '<div class="empty"><div class="spin" style="margin:0 auto"></div></div>';

  if (S.chatUnsub) { S.chatUnsub(); S.chatUnsub = null; }

  const ref = rtdb.ref('chats/' + cid + '/messages');
  const handler = snap => {
    const msgs = [];
    snap.forEach(c => msgs.push({ id: c.key, ...c.val() }));
    renderMsgs(msgs);
  };
  ref.on('value', handler);
  S.chatUnsub = () => ref.off('value', handler);

  db.collection('chatMeta').doc(cid).set({
    participants: [S.user.uid, uid2],
    serviceTitle: serviceTitle || '',
    lastMessage:  '',
    lastMessageAt: TS(),
  }, { merge: true });

  goTo('chat');
}
window.openChat = openChat;

function renderMsgs(msgs) {
  const c = g('chat-msgs');
  if (!msgs.length) {
    c.innerHTML = '<div class="empty ts sm" style="padding:40px 0">Začni konverzáciu! 💬</div>';
    return;
  }
  const me = S.user?.uid;
  c.innerHTML = msgs.map(m => {
    const mine = m.senderId === me;
    return `<div class="msg-row ${mine ? 'msg-mine' : ''}">
      ${!mine ? `<div class="msg-av">${m.senderPhoto ? `<img src="${esc(m.senderPhoto)}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">` : '👤'}</div>` : ''}
      <div class="bub ${mine ? 'bub-m' : 'bub-t'}">
        <div>${esc(m.text)}</div>
        <div class="msg-time">${fmtTime(m.timestamp)}</div>
      </div>
    </div>`;
  }).join('');
  c.scrollTop = c.scrollHeight;
}

window.sendMsg = async function () {
  const txt = g('chat-in').value.trim();
  if (!txt || !S.chatId) return;
  g('chat-in').value = '';
  try {
    await rtdb.ref('chats/' + S.chatId + '/messages').push({
      text:        txt,
      senderId:    S.user.uid,
      senderName:  S.user.displayName,
      senderPhoto: S.user.photoURL || null,
      timestamp:   Date.now(),
    });
    await db.collection('chatMeta').doc(S.chatId).update({
      lastMessage:   txt.substring(0, 60),
      lastMessageAt: TS(),
    });
  } catch (e) {
    toast('Správu sa nepodarilo odoslať.', true);
  }
};

window.chatKey = function (e) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); }
};

async function loadChatsList() {
  if (!S.user) return;
  const c = g('chats-list-inner');
  c.innerHTML = '<div class="empty"><div class="spin" style="margin:0 auto 12px"></div>Načítavam…</div>';
  try {
    const snap = await db.collection('chatMeta')
      .where('participants', 'array-contains', S.user.uid)
      .orderBy('lastMessageAt', 'desc').get();
    if (snap.empty) {
      c.innerHTML = '<div class="empty"><div class="empty-icon">💬</div><div class="empty-text">Zatiaľ žiadne konverzácie.<br>Rezervuj službu a začni chatovať!</div></div>';
      return;
    }
    c.innerHTML = snap.docs.map(d => {
      const data = d.data();
      const other = (data.participants || []).find(p => p !== S.user.uid) || '';
      return `<div class="jcard" onclick="openChat('${other}','${esc(data.serviceTitle || 'Chat')}','${esc(data.serviceTitle || '')}')">
        <div class="j-ico" style="background:rgba(245,158,11,.1);font-size:28px">💬</div>
        <div style="flex:1;min-width:0">
          <div class="j-title">${esc(data.serviceTitle || 'Konverzácia')}</div>
          <div class="j-meta">${esc(data.lastMessage || 'Bez správ')}</div>
        </div>
      </div>`;
    }).join('');
  } catch (e) {
    c.innerHTML = '<div class="ts sm tc" style="padding:24px">Chyba pri načítaní.</div>';
  }
}

/* ============================================================
   PROFIL
   ============================================================ */
window.loadProfile = async function () {
  if (!S.user) return;
  S.profile = (await db.collection('users').doc(S.user.uid).get()).data() || S.profile;
  g('p-av').innerHTML = S.user.photoURL
    ? `<img src="${esc(S.user.photoURL)}" style="width:100%;height:100%;object-fit:cover">`
    : '👤';
  g('p-name').textContent  = S.user.displayName || 'Používateľ';
  g('p-email').textContent = S.user.email || '';
  g('p-city-i').value      = S.profile?.city || '';
  g('p-city').textContent  = S.profile?.city || 'Nenastavené';
};

window.saveCity = async function () {
  const city = g('p-city-i').value.trim();
  if (!city) { toast('Zadaj mesto.'); return; }
  await db.collection('users').doc(S.user.uid).update({ city });
  S.profile.city = city;
  g('p-city').textContent = city;
  const hc = g('h-city'); if (hc) hc.textContent = city;
  toast('Mesto uložené ✓');
};

/* ============================================================
   DASHBOARD
   ============================================================ */
window.loadDash = async function () {
  if (!S.user) return;
  showLoad('Načítavam dashboard…');
  try {
    const [bSnap, sSnap] = await Promise.all([
      db.collection('bookings').where('providerId', '==', S.user.uid).orderBy('createdAt', 'desc').get(),
      db.collection('services').where('providerId', '==', S.user.uid).orderBy('createdAt', 'desc').get(),
    ]);

    const bookings = bSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const done     = bookings.filter(b => b.status === 'completed');
    const earned   = done.reduce((s, b) => s + (b.depositAmount || 0), 0);

    g('d-total').textContent = bookings.length;
    g('d-done').textContent  = done.length;
    g('d-earn').textContent  = earned + '€';
    g('d-rat').textContent   = S.profile?.rating ? `★ ${S.profile.rating}` : '—';

    // Bookings list
    g('d-bookings').innerHTML = bookings.length
      ? bookings.map(b => `
          <div class="card" style="margin-bottom:10px">
            <div class="flex jb ac">
              <div style="flex:1;min-width:0">
                <div class="sb trunc">${esc(b.serviceTitle)}</div>
                <div class="ts sm mt8">${esc(b.customerName || '')} · ${fmtDate(b.date)} ${b.time || ''}</div>
              </div>
              <div style="margin-left:10px">${stBadge(b.status)}</div>
            </div>
            ${b.status === 'pending' ? `
              <div class="flex g10" style="margin-top:12px">
                <button class="btn btn-sm" style="flex:1" onclick="completeBook('${b.id}','${b.customerId}')">✅ Dokončené</button>
                <button class="btn2 btn-sm" style="flex:1" onclick="cancelBook('${b.id}')">✕ Zrušiť</button>
              </div>` : ''}
          </div>`).join('')
      : '<div class="ts sm tc" style="padding:24px 0">Zatiaľ žiadne zákazky.</div>';

    // Services list
    const svcs = sSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    g('d-services').innerHTML = svcs.length
      ? svcs.map(s => {
          const cat = CATS[s.category] || CATS.other;
          return `<div class="card" style="margin-bottom:10px">
            <div class="flex jb ac">
              <div style="flex:1;min-width:0">
                <div class="sb trunc">${cat.icon} ${esc(s.title)}</div>
                <div class="ts sm mt8">${cat.label} · ${esc(s.price || '')}</div>
              </div>
              <div class="badge ${s.active ? 'badge-ok' : 'badge-err'}" style="margin-left:10px">${s.active ? 'Aktívna' : 'Neaktívna'}</div>
            </div>
            <div class="flex g10" style="margin-top:12px">
              <button class="btn2 btn-sm" style="flex:1" onclick="toggleSvc('${s.id}',${!!s.active})">${s.active ? 'Deaktivovať' : 'Aktivovať'}</button>
              <button class="btn btn-danger btn-sm" style="flex:1" onclick="deleteSvc('${s.id}')">Odstrániť</button>
            </div>
          </div>`;
        }).join('')
      : '<div class="ts sm tc" style="padding:16px 0">Žiadne ponuky.</div>';
  } catch (e) {
    toast('Chyba pri načítaní: ' + e.message, true);
    console.error(e);
  }
  hideLoad();
};

window.cancelBook = async function (bid) {
  if (!confirm('Zrušiť zákazku?')) return;
  await db.collection('bookings').doc(bid).update({ status: 'cancelled' });
  toast('Zákazka zrušená.');
  loadDash();
};

window.toggleSvc = async function (id, active) {
  await db.collection('services').doc(id).update({ active: !active });
  toast(active ? 'Ponuka deaktivovaná.' : 'Ponuka aktivovaná. ✓');
  loadDash();
  loadAllJobs();
};

window.deleteSvc = async function (id) {
  if (!confirm('Natrvalo odstrániť ponuku?')) return;
  await db.collection('services').doc(id).delete();
  toast('Ponuka odstránená.');
  loadDash();
  loadAllJobs();
};

window.completeBook = function (bid, cid) {
  S.ratingBookingId  = bid;
  S.ratingCustomerId = cid;
  S.ratingVal = 0;
  document.querySelectorAll('.star-b').forEach(s => { s.classList.remove('active'); s.textContent = '☆'; });
  g('r-comment').value = '';
  goTo('rating');
};

window.setR = function (n) {
  S.ratingVal = n;
  document.querySelectorAll('.star-b').forEach((s, i) => {
    s.classList.toggle('active', i < n);
    s.textContent = i < n ? '★' : '☆';
  });
};

window.submitRating = async function () {
  if (!S.ratingVal) { toast('Vyber hodnotenie (1–5 hviezd).'); return; }
  showLoad('Ukladám…');
  try {
    const bid = S.ratingBookingId;
    const cid = S.ratingCustomerId;
    await db.collection('bookings').doc(bid).update({
      status: 'completed',
      providerRating: S.ratingVal,
      completedAt: TS(),
    });
    await db.collection('reviews').add({
      targetId:      cid,
      bookingId:     bid,
      reviewerId:    S.user.uid,
      reviewerName:  S.user.displayName,
      reviewerPhoto: S.user.photoURL || null,
      rating:        S.ratingVal,
      comment:       g('r-comment').value.trim(),
      createdAt:     TS(),
    });
    // Update customer rating
    try {
      const uSnap = await db.collection('users').doc(cid).get();
      if (uSnap.exists) {
        const u = uSnap.data();
        const nc = (u.ratingCount || 0) + 1;
        const nr = ((u.rating || 0) * (nc - 1) + S.ratingVal) / nc;
        await db.collection('users').doc(cid).update({
          rating: Math.round(nr * 10) / 10, ratingCount: nc,
        });
      }
    } catch {}
    hideLoad();
    toast('Zákazka dokončená! Záloha vrátená zákazníkovi. ✓');
    goTo('dashboard');
    loadDash();
  } catch (e) {
    hideLoad();
    toast('Chyba: ' + e.message, true);
  }
};

/* ============================================================
   PRIDANIE PONUKY
   ============================================================ */
window.togDep = function () {
  g('dep-wrap').style.display = g('a-has-dep').checked ? 'block' : 'none';
};

window.submitService = async function () {
  // Validácia
  const title = g('a-title').value.trim();
  const price = g('a-price').value.trim();
  const category = g('a-cat').value;

  g('a-title').classList.toggle('err', !title);
  g('a-price').classList.toggle('err', !price);

  if (!title) { toast('Zadaj názov ponuky.', true); g('a-title').focus(); return; }
  if (!price) { toast('Zadaj cenu.', true); g('a-price').focus(); return; }
  if (!S.user) { toast('Nie si prihlásený.', true); return; }

  const btn = g('submit-svc-btn');
  if (btn) btn.disabled = true;
  showLoad('Zverejňujem ponuku…');

  try {
    const hasDeposit = g('a-has-dep').checked;
    const dep = hasDeposit ? (parseInt(g('a-dep').value) || 0) : 0;
    const incognito = g('a-incognito').checked;

    const data = {
      title,
      category,
      price,
      duration:     g('a-dur').value.trim() || null,
      city:         g('a-city').value.trim() || S.profile?.city || 'Žilina',
      address:      g('a-addr').value.trim() || null,
      phone:        g('a-phone').value.trim() || null,
      description:  g('a-desc').value.trim() || null,
      depositAmount: dep,
      incognito,
      providerId:   S.user.uid,
      providerName: S.user.displayName,
      providerPhoto: S.user.photoURL || null,
      active:       true,
      rating:       0,
      ratingCount:  0,
      createdAt:    TS(),
    };

    // Odstráň null hodnoty
    Object.keys(data).forEach(k => { if (data[k] === null) delete data[k]; });

    const ref = await db.collection('services').add(data);
    console.log('Service created:', ref.id);

    // Reset formulára
    ['a-title','a-price','a-dur','a-city','a-addr','a-phone','a-desc','a-dep']
      .forEach(id => { const el = g(id); if (el) { el.value = ''; el.classList.remove('err'); } });
    if (g('a-has-dep'))   { g('a-has-dep').checked   = false; g('dep-wrap').style.display = 'none'; }
    if (g('a-incognito')) { g('a-incognito').checked  = false; }

    await loadAllJobs();
    hideLoad();
    toast('Ponuka zverejnená! 🐝');
    goTo('dashboard');
    loadDash();
  } catch (e) {
    hideLoad();
    toast('Chyba pri ukladaní: ' + e.message, true);
    console.error('submitService error:', e);
  }
  if (btn) btn.disabled = false;
};

/* ============================================================
   PWA
   ============================================================ */
if ('serviceWorker' in navigator) {
   // navigator.serviceWorker.register('/sw.js').catch(() => {});
}
