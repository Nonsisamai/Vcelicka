// ============================================================
// VČELIČKA – Hlavná aplikácia
// ============================================================

import * as FB from './firebase-service.js';
import * as Maps from './maps-service.js';

console.log("APP JS LOADED");

// ---- STAV APLIKÁCIE ----
const state = {
  user:            null,
  userProfile:     null,
  currentScreen:   'splash',
  currentService:  null,
  currentBooking:  null,
  currentChat:     null,
  chatUnsubscribe: null,
  services:        [],
  mapCenter:       { lat: 49.2237, lng: 18.7394 },
  bookingStep:     1,
  selectedSlot:    null,
  selectedPayment: 'card',
};

const CATEGORIES = [
  { key: 'sewing',   label: 'Krajčírstvo', icon: '🧵', query: 'krajčírstvo Žilina' },
  { key: 'cleaning', label: 'Upratovanie', icon: '🧹', query: 'upratovacia služba Žilina' },
  { key: 'digging',  label: 'Výkopové práce', icon: '⛏️', query: 'výkopové práce Žilina' },
  { key: 'delivery', label: 'Donáška', icon: '🚗', query: 'donáška Žilina' },
  { key: 'garden',   label: 'Záhrada', icon: '🌿', query: 'záhradníctvo Žilina' },
  { key: 'repair',   label: 'Opravár', icon: '🔧', query: 'opravovňa Žilina' },
  { key: 'painting', label: 'Maliar', icon: '🎨', query: 'maľovanie bytov Žilina' },
  { key: 'moving',   label: 'Sťahovanie', icon: '📦', query: 'sťahovanie Žilina' },
];

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
  showLoading(true);

  // Auth listener
  FB.onAuth(async user => {
    if (user) {
      state.user = user;
      state.userProfile = await FB.getUserProfile(user.uid);
      if (!state.userProfile?.role) {
        goTo('role-select');
      } else {
        goTo('home');
        loadHomeData();
      }
    } else {
      state.user = null;
      state.userProfile = null;
      goTo('splash');
    }
    showLoading(false);
  });
});

// ============================================================
// NAVIGÁCIA
// ============================================================
window.goTo = function(screen) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(screen);
  if (el) el.classList.add('active');
  state.currentScreen = screen;
  updateNav(screen);
  window.scrollTo(0, 0);
};

function updateNav(screen) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const map = { home: 0, map: 1, chat: 2, profile: 3, dashboard: 3 };
  const idx = map[screen];
  if (idx !== undefined) {
    document.querySelectorAll('.nav-item')[idx]?.classList.add('active');
  }
}

// ============================================================
// AUTH
// ============================================================
window.loginWithGoogle = async function() {
  try {
    showLoading(true);
    await FB.loginWithGoogle();
  } catch(e) {
    showLoading(false);
    showToast('Prihlásenie zlyhalo. Skús znova.');
  }
};

window.logout = async function() {
  if (!confirm('Naozaj sa chceš odhlásiť?')) return;
  await FB.logout();
};

window.setRole = async function(role) {
  if (!state.user) return;
  showLoading(true);
  await FB.updateUserProfile(state.user.uid, { role });
  state.userProfile = await FB.getUserProfile(state.user.uid);
  showLoading(false);
  goTo('home');
  loadHomeData();
};

// ============================================================
// HOME
// ============================================================
async function loadHomeData() {
  renderHomeHeader();
  renderCategories();
  await loadServicesForHome();
}

function renderHomeHeader() {
  const u = state.userProfile;
  if (!u) return;
  el('home-greeting').textContent = getGreeting();
  el('home-name').textContent = u.name?.split(' ')[0] || 'Používateľ';
  el('home-city').textContent = u.city || 'Žilina';
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Dobré ráno 👋';
  if (h < 18) return 'Dobrý deň 👋';
  return 'Dobrý večer 👋';
}

function renderCategories() {
  const grid = el('cats-grid');
  grid.innerHTML = CATEGORIES.map(c => `
    <div class="cat-card card-clickable" onclick="browseCategory('${c.key}')">
      <div class="cat-icon">${c.icon}</div>
      <div class="cat-name">${c.label}</div>
      <div class="cat-count text-slate text-sm" id="count-${c.key}">Načítavam…</div>
    </div>
  `).join('');
}

async function loadServicesForHome() {
  try {
    state.services = await FB.getAllServices(30);
    renderServiceList(state.services, 'recent-jobs');
    // Update category counts
    CATEGORIES.forEach(c => {
      const count = state.services.filter(s => s.category === c.key).length;
      const cel = el(`count-${c.key}`);
      if (cel) cel.textContent = count + (count === 1 ? ' ponuka' : count < 5 ? ' ponuky' : ' ponúk');
    });
  } catch(e) {
    console.error(e);
  }
}

function renderServiceList(services, containerId) {
  const container = el(containerId);
  if (!container) return;
  if (!services.length) {
    container.innerHTML = `<div class="text-center text-slate" style="padding:32px 0;">
      Zatiaľ žiadne ponuky. Buď prvý! 🐝
    </div>`;
    return;
  }
  container.innerHTML = services.map(s => `
    <div class="job-card card-clickable" onclick="showServiceDetail('${s.id}')">
      <div class="job-icon-wrap">${getCategoryIcon(s.category)}</div>
      <div class="job-info">
        <div class="job-title truncate">${s.title}</div>
        <div class="job-meta text-slate text-sm">${s.city || 'Žilina'} · ${s.providerName || ''}</div>
        ${s.rating ? `<div class="stars text-xs">★ ${s.rating} (${s.ratingCount})</div>` : ''}
      </div>
      <div class="flex-col items-center gap-8">
        <div class="job-price text-gold font-bold">${s.price || '?'}</div>
        ${s.depositAmount ? `<div class="text-xs text-slate">záloha ${s.depositAmount}€</div>` : ''}
      </div>
    </div>
  `).join('');
}

window.browseCategory = async function(categoryKey) {
  const cat = CATEGORIES.find(c => c.key === categoryKey);
  el('category-title').textContent = cat?.icon + ' ' + cat?.label;
  goTo('category');

  const container = el('category-jobs');
  container.innerHTML = `<div class="text-center text-slate" style="padding:32px 0;"><div class="spinner" style="margin:0 auto;"></div></div>`;

  try {
    const services = await FB.getServicesByCategory(categoryKey);
    renderServiceList(services, 'category-jobs');
  } catch(e) {
    container.innerHTML = `<p class="text-slate text-center" style="padding:24px;">Chyba pri načítaní.</p>`;
  }
};

// ============================================================
// SERVICE DETAIL
// ============================================================
window.showServiceDetail = async function(serviceId) {
  showLoading(true);
  try {
    const s = await FB.getServiceById(serviceId);
    if (!s) { showToast('Služba nenájdená.'); showLoading(false); return; }
    state.currentService = s;
    renderServiceDetail(s);
    goTo('service-detail');
  } catch(e) {
    showToast('Chyba pri načítaní služby.');
  }
  showLoading(false);
};

function renderServiceDetail(s) {
  el('sd-icon').textContent       = getCategoryIcon(s.category);
  el('sd-title').textContent      = s.title;
  el('sd-provider-name').textContent = s.providerName || 'Poskytovateľ';
  el('sd-type').textContent       = (CATEGORIES.find(c=>c.key===s.category)?.label || '') + ' · ' + (s.city || 'Žilina');
  el('sd-price').textContent      = s.price || 'Cena na dohodu';
  el('sd-duration').textContent   = s.duration || 'Podľa dohody';
  el('sd-deposit-val').textContent = s.depositAmount ? s.depositAmount + '€' : 'Bez zálohy';
  el('sd-desc').textContent       = s.description || '';
  el('sd-rating-val').textContent = s.rating ? `★ ${s.rating} (${s.ratingCount} hodnotení)` : 'Nové';

  // Deposit info box
  el('sd-deposit-box').style.display = s.depositAmount ? 'block' : 'none';
  if (s.depositAmount) {
    el('sd-deposit-amount').textContent = s.depositAmount + '€';
  }

  // Chat / Book buttons - hide book if own service
  const isOwn = state.user?.uid === s.providerId;
  el('btn-book').style.display = isOwn ? 'none' : 'block';
  el('btn-chat').style.display = isOwn ? 'none' : 'block';

  // Load reviews
  loadServiceReviews(s.id);
}

async function loadServiceReviews(serviceId) {
  try {
    const reviews = await FB.getReviewsFor(serviceId);
    const container = el('sd-reviews');
    if (!reviews.length) {
      container.innerHTML = '<p class="text-slate text-sm">Zatiaľ žiadne hodnotenia.</p>';
      return;
    }
    container.innerHTML = reviews.map(r => `
      <div class="card" style="margin-bottom:10px;">
        <div class="flex items-center gap-10">
          <div class="avatar" style="width:36px;height:36px;font-size:16px;">
            ${r.reviewerPhoto ? `<img src="${r.reviewerPhoto}">` : '👤'}
          </div>
          <div>
            <div class="font-600 text-sm">${r.reviewerName}</div>
            <div class="stars text-xs">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div>
          </div>
        </div>
        ${r.comment ? `<p class="text-slate text-sm mt-8">${r.comment}</p>` : ''}
      </div>
    `).join('');
  } catch(e) {}
}

// ============================================================
// BOOKING FLOW
// ============================================================
window.startBooking = function() {
  if (!state.user) { showToast('Najskôr sa prihlás.'); goTo('splash'); return; }
  state.bookingStep = 1;
  state.selectedSlot = null;
  updateBookingSteps(1);
  el('book-desc').value = '';
  // Set min date to today
  const today = new Date().toISOString().split('T')[0];
  el('book-date').min = today;
  el('book-date').value = today;
  goTo('booking');
};

window.nextBookingStep = function(n) {
  if (n === 2 && !state.selectedSlot) {
    showToast('Vyber termín.');
    return;
  }
  state.bookingStep = n;
  updateBookingSteps(n);
};

function updateBookingSteps(n) {
  document.querySelectorAll('.booking-step').forEach(s => s.classList.remove('active'));
  el('bstep' + n)?.classList.add('active');

  for (let i = 1; i <= 3; i++) {
    const dot = el('step' + i);
    if (!dot) continue;
    dot.classList.remove('active', 'done');
    if (i < n)      { dot.classList.add('done');   dot.textContent = '✓'; }
    else if (i === n){ dot.classList.add('active'); dot.textContent = i; }
    else              { dot.textContent = i; }
  }
  const labels = ['Termín a popis', 'Zabezpeka', 'Platba'];
  el('step-label').textContent = labels[n - 1];

  // Fill deposit step
  if (n === 2) fillDepositStep();
  if (n === 3) fillPaymentStep();
}

function fillDepositStep() {
  const s = state.currentService;
  const dep = s?.depositAmount || 0;
  el('dep-amount').textContent = dep + '€';
  el('dep-fee').textContent    = '1€';
  el('dep-total').textContent  = (dep + 1) + '€';
  el('dep-box').style.display  = dep ? 'block' : 'none';
  el('dep-none-box').style.display = dep ? 'none' : 'block';
}

function fillPaymentStep() {
  const s = state.currentService;
  const dep = s?.depositAmount || 0;
  el('pay-dep').textContent   = dep + '€';
  el('pay-total').textContent = (dep + 1) + '€';
}

window.selectSlot = function(slotEl) {
  document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
  slotEl.classList.add('selected');
  state.selectedSlot = slotEl.textContent;
};

window.selectPayment = function(el_) {
  document.querySelectorAll('.payment-method').forEach(m => m.classList.remove('selected'));
  el_.classList.add('selected');
  state.selectedPayment = el_.dataset.method;
};

window.confirmBooking = async function() {
  if (!state.user || !state.currentService) return;
  showLoading(true);
  try {
    const s = state.currentService;
    const bookingId = await FB.createBooking({
      serviceId:    s.id,
      serviceTitle: s.title,
      providerId:   s.providerId,
      providerName: s.providerName,
      date:         el('book-date').value,
      time:         state.selectedSlot,
      description:  el('book-desc').value,
      price:        s.priceValue || 0,
      depositAmount: s.depositAmount || 0,
      paymentMethod: state.selectedPayment,
      city:         s.city,
    });
    state.currentBooking = bookingId;

    // Init chat
    const chatId = FB.getChatId(state.user.uid, s.providerId);
    await FB.ensureChatMeta(chatId, state.user.uid, s.providerId, s.title);

    goTo('booking-success');
    el('succ-service').textContent = s.title;
    el('succ-date').textContent    = formatDate(el('book-date').value) + ', ' + state.selectedSlot;
    el('succ-dep').textContent     = (s.depositAmount || 0) + '€';
    el('succ-total').textContent   = ((s.depositAmount || 0) + 1) + '€';
  } catch(e) {
    showToast('Chyba pri rezervácii. Skús znova.');
    console.error(e);
  }
  showLoading(false);
};

// ============================================================
// CHAT
// ============================================================
window.openChat = function(otherUid, otherName, otherPhoto, serviceTitle) {
  if (!state.user) return;
  state.currentChat = {
    chatId:    FB.getChatId(state.user.uid, otherUid),
    otherUid, otherName, otherPhoto, serviceTitle,
  };
  el('chat-title').textContent = otherName;
  el('chat-input').value = '';
  loadChat();
  goTo('chat');
};

window.openChatFromDetail = function() {
  const s = state.currentService;
  if (!s) return;
  openChat(s.providerId, s.providerName, s.providerPhoto, s.title);
};

async function loadChat() {
  const { chatId, otherUid, serviceTitle } = state.currentChat;
  await FB.ensureChatMeta(chatId, state.user.uid, otherUid, serviceTitle);

  if (state.chatUnsubscribe) state.chatUnsubscribe();
  state.chatUnsubscribe = FB.listenMessages(chatId, msgs => {
    renderMessages(msgs);
  });
}

function renderMessages(msgs) {
  const container = el('chat-messages');
  if (!msgs.length) {
    container.innerHTML = `<div class="text-center text-slate text-sm" style="padding:40px 0;">
      Začni konverzáciu! Pošli správu. 💬
    </div>`;
    return;
  }
  const myUid = state.user?.uid;
  container.innerHTML = msgs.map(m => {
    const isMe = m.senderId === myUid;
    return `
      <div class="msg-row ${isMe ? 'msg-mine' : 'msg-theirs'}">
        ${!isMe ? `<div class="msg-avatar">${m.senderPhoto ? `<img src="${m.senderPhoto}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">` : '👤'}</div>` : ''}
        <div class="msg-bubble ${isMe ? 'bubble-mine' : 'bubble-theirs'}">
          <div class="msg-text">${escapeHtml(m.text)}</div>
          <div class="msg-time">${formatTime(m.timestamp)}</div>
        </div>
      </div>
    `;
  }).join('');
  container.scrollTop = container.scrollHeight;
}

window.sendChatMessage = async function() {
  const input = el('chat-input');
  const text  = input.value.trim();
  if (!text || !state.currentChat) return;
  input.value = '';
  try {
    await FB.sendMessage(state.currentChat.chatId, text);
    await FB.updateChatMeta(state.currentChat.chatId, text, state.user.uid);
  } catch(e) {
    showToast('Správu sa nepodarilo odoslať.');
  }
};

window.chatKeyDown = function(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendChatMessage();
  }
};

// ============================================================
// MAPA
// ============================================================
window.initMapScreen = async function() {
  showLoading(true);
  try {
    await Maps.loadGoogleMaps();
    state.mapCenter = await Maps.getUserLocation();
    await Maps.initMap('map-container', state.mapCenter);
    showProvidersOnMap();
    setupMapSearch();
  } catch(e) {
    el('map-container').innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;height:100%;color:#64748b;flex-direction:column;gap:12px;">
        <div style="font-size:48px;">🗺️</div>
        <div>Mapa nie je dostupná.<br>Skontroluj API kľúč.</div>
      </div>`;
    console.error('Map error:', e);
  }
  showLoading(false);
};

async function showProvidersOnMap() {
  // Služby z Firestore
  const services = await FB.getAllServices(50);
  Maps.showProvidersOnMap(services, s => {
    state.currentService = s;
  });
  window._mapCardClick = (id) => showServiceDetail(id);
}

function setupMapSearch() {
  const input = el('map-search');
  if (!input || !window.google) return;
  const autocomplete = new google.maps.places.Autocomplete(input, {
    componentRestrictions: { country: 'sk' },
    fields: ['geometry', 'name'],
  });
  autocomplete.addListener('place_changed', () => {
    const place = autocomplete.getPlace();
    if (place.geometry) {
      state.mapCenter = {
        lat: place.geometry.location.lat(),
        lng: place.geometry.location.lng(),
      };
      Maps.initMap('map-container', state.mapCenter).then(() => showProvidersOnMap());
    }
  });
}

window.searchOnMap = async function(query) {
  if (!query || !window.google) return;
  showLoading(true);
  try {
    const results = await Maps.textSearchPlaces(query + ' Žilina', state.mapCenter);
    Maps.clearMarkers();
    Maps.showProvidersOnMap(results, null);
  } catch(e) {}
  showLoading(false);
};

// ============================================================
// PROFIL & DASHBOARD
// ============================================================
window.loadProfile = async function() {
  if (!state.user) return;
  const u = state.userProfile;
  if (!u) return;
  el('prof-name').textContent   = u.name;
  el('prof-email').textContent  = u.email;
  el('prof-city').textContent   = u.city || 'Nenastavené';
  el('prof-rating').textContent = u.rating ? `★ ${u.rating}` : 'Nové';
  if (u.photo) {
    el('prof-photo').innerHTML = `<img src="${u.photo}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
  }
};

window.saveCity = async function() {
  const city = el('prof-city-input').value.trim();
  if (!city) return;
  await FB.updateUserProfile(state.user.uid, { city });
  state.userProfile.city = city;
  el('prof-city').textContent = city;
  showToast('Mesto uložené ✓');
};

window.loadDashboard = async function() {
  if (!state.user) return;
  showLoading(true);
  try {
    const stats = await FB.getProviderStats(state.user.uid);
    el('dash-total').textContent       = stats.total;
    el('dash-completed').textContent   = stats.completed;
    el('dash-earned').textContent      = stats.totalEarned + '€';
    el('dash-rating').textContent      = stats.avgRating || '—';
    el('dash-success').textContent     = stats.successRate + '%';
    el('dash-pending').textContent     = stats.pending;

    const bookings = await FB.getProviderBookings(state.user.uid);
    renderDashboardBookings(bookings);
  } catch(e) {}
  showLoading(false);
};

function renderDashboardBookings(bookings) {
  const container = el('dash-bookings');
  if (!bookings.length) {
    container.innerHTML = '<p class="text-slate text-sm text-center" style="padding:24px 0;">Zatiaľ žiadne zákazky.</p>';
    return;
  }
  container.innerHTML = bookings.map(b => `
    <div class="card" style="margin-bottom:10px;">
      <div class="flex justify-between items-center">
        <div>
          <div class="font-600">${b.serviceTitle}</div>
          <div class="text-slate text-sm mt-8">${b.customerName} · ${formatDate(b.date)}</div>
        </div>
        <div>${statusBadge(b.status)}</div>
      </div>
      ${b.status === 'confirmed' ? `
        <button class="btn-primary" style="margin-top:12px;padding:10px;font-size:13px;"
          onclick="completeBooking('${b.id}','${b.customerId}')">
          ✅ Označiť ako dokončené
        </button>` : ''}
    </div>
  `).join('');
}

window.completeBooking = function(bookingId, customerId) {
  state.currentBooking = { bookingId, customerId };
  el('rating-booking-id').value  = bookingId;
  el('rating-customer-id').value = customerId;
  document.querySelectorAll('.star-btn').forEach(s => { s.classList.remove('active'); });
  el('rating-comment').value = '';
  goTo('rating-screen');
};

let selectedRating = 0;
window.setRating = function(n) {
  selectedRating = n;
  document.querySelectorAll('.star-btn').forEach((s, i) => {
    s.classList.toggle('active', i < n);
  });
};

window.submitRating = async function() {
  if (!selectedRating) { showToast('Vyber hodnotenie.'); return; }
  const bookingId  = el('rating-booking-id').value;
  const customerId = el('rating-customer-id').value;
  const comment    = el('rating-comment').value.trim();
  showLoading(true);
  try {
    await FB.confirmBookingComplete(bookingId, customerId, selectedRating, comment);
    await FB.addReview(customerId, bookingId, selectedRating, comment);
    showToast('Zákazka dokončená! Záloha bola vrátená zákazníkovi. ✓');
    goTo('dashboard');
    loadDashboard();
  } catch(e) {
    showToast('Chyba. Skús znova.');
  }
  showLoading(false);
};

// ============================================================
// PRIDANIE NOVEJ PONUKY
// ============================================================
window.renderAddCategoryOptions = function() {
  const sel = el('add-category');
  sel.innerHTML = CATEGORIES.map(c =>
    `<option value="${c.key}">${c.icon} ${c.label}</option>`
  ).join('');
};

window.submitNewService = async function() {
  const title       = el('add-title').value.trim();
  const category    = el('add-category').value;
  const price       = el('add-price').value.trim();
  const duration    = el('add-duration').value.trim();
  const description = el('add-description').value.trim();
  const city        = el('add-city').value.trim() || state.userProfile?.city || 'Žilina';
  const depositAmt  = parseInt(el('add-deposit').value) || 0;
  const hasDeposit  = el('add-has-deposit').checked;

  if (!title || !price) { showToast('Vyplň aspoň názov a cenu.'); return; }

  showLoading(true);
  try {
    await FB.createService({
      title, category, price, duration, description, city,
      depositAmount: hasDeposit ? depositAmt : 0,
      priceValue:    parseFloat(price.replace(/[^0-9.]/g, '')) || 0,
    });
    showToast('Ponuka pridaná! 🐝');
    goTo('dashboard');
    loadDashboard();
  } catch(e) {
    showToast('Chyba pri pridávaní. Skús znova.');
    console.error(e);
  }
  showLoading(false);
};

window.toggleDepositInput = function() {
  el('deposit-input-wrap').style.display =
    el('add-has-deposit').checked ? 'block' : 'none';
};

// ============================================================
// UTILITY
// ============================================================
function el(id) { return document.getElementById(id); }

function showLoading(show) {
  const ov = el('loading-overlay');
  if (ov) ov.style.display = show ? 'flex' : 'none';
}

let toastTimer;
window.showToast = function(msg) {
  const t = el('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
};

function getCategoryIcon(key) {
  const icons = {
    sewing: '🧵', cleaning: '🧹', digging: '⛏️',
    delivery: '🚗', garden: '🌿', repair: '🔧',
    painting: '🎨', moving: '📦',
  };
  return icons[key] || '📋';
}

function statusBadge(status) {
  const map = {
    pending:   '<span class="badge-gold">Čaká</span>',
    confirmed: '<span class="badge-success">Potvrdené</span>',
    completed: '<span class="badge-success">Hotovo</span>',
    cancelled: '<span class="badge-danger">Zrušené</span>',
  };
  return map[status] || status;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('sk-SK', { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatTime(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
