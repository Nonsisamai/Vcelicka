# 🐝 Včelička – Návod na nasadenie (od nuly)

Čas: ~25 minút | Cena: zdarma (do limitu)

---

## KROK 1 – Firebase projekt (10 min)

### 1.1 Vytvor Firebase projekt
1. Choď na **https://console.firebase.google.com**
2. Klikni **"Add project"**
3. Názov: `vcelicka` → Continue
4. Google Analytics: môžeš povoliť alebo preskočiť
5. Počkaj na vytvorenie (~30 sec)

### 1.2 Pridaj Web App
1. V projekte klikni ikonu **`</>`** (Web)
2. App nickname: `Včelička PWA`
3. ✅ **Zaškrtni "Also set up Firebase Hosting"**
4. Klikni **Register app**
5. **SKOPÍRUJ** hodnoty z `firebaseConfig` – budeš ich potrebovať!

```javascript
// Toto uvidíš – skopíruj VŠETKY hodnoty:
const firebaseConfig = {
  apiKey: "AIza...",           // ← toto
  authDomain: "...",           // ← toto
  projectId: "...",            // ← toto
  storageBucket: "...",        // ← toto
  messagingSenderId: "...",    // ← toto
  appId: "..."                 // ← toto
};
```

### 1.3 Vlož hodnoty do firebase-config.js
Otvor súbor `js/firebase-config.js` a vyplň:
```javascript
const FIREBASE_CONFIG = {
  apiKey: "SEM_VLOZ_TVOJ_API_KEY",
  authDomain: "SEM_VLOZ_TVOJ_AUTH_DOMAIN",
  projectId: "SEM_VLOZ_TVOJ_PROJECT_ID",
  storageBucket: "SEM_VLOZ_TVOJ_STORAGE_BUCKET",
  messagingSenderId: "SEM_VLOZ_TVOJ_SENDER_ID",
  appId: "SEM_VLOZ_TVOJE_APP_ID",
  databaseURL: "https://SEM_VLOZ_PROJECT_ID-default-rtdb.europe-west1.firebasedatabase.app"
};
```

---

## KROK 2 – Zapni Firebase služby (5 min)

### 2.1 Authentication
1. V Firebase Console: **Authentication → Get started**
2. **Sign-in method → Google → Enable**
3. Support email: tvoj email
4. Ulož

### 2.2 Firestore Database
1. **Firestore Database → Create database**
2. Vyber **"Start in test mode"** (neskôr zmeníme na production)
3. Location: **europe-west1** (Frankfurt – najbližšie k SK)
4. Done

Po vytvorení:
1. Choď na **Rules** tab
2. Skopíruj obsah súboru `firestore.rules` a vlož ho tam
3. **Publish**

### 2.3 Realtime Database (pre chat)
1. **Realtime Database → Create database**
2. Location: **europe-west1**
3. Start in test mode
4. Done

Po vytvorení:
1. **Rules** tab
2. Skopíruj obsah `database.rules.json` a vlož
3. Publish

---

## KROK 3 – Google Maps API (5 min)

1. Choď na **https://console.cloud.google.com**
2. Vyber projekt `vcelicka` (ten istý ako Firebase!)
3. **APIs & Services → Enable APIs**
4. Aktivuj tieto 3:
   - **Maps JavaScript API**
   - **Places API**
   - **Geocoding API**
5. **APIs & Services → Credentials → Create Credentials → API Key**
6. Skopíruj kľúč
7. Vlož do `js/firebase-config.js`:
```javascript
const GOOGLE_MAPS_API_KEY = "SEM_VLOZ_MAPS_API_KEY";
```

### Obmedzenie API kľúča (dôležité!)
1. Klikni na kľúč → Edit
2. **Application restrictions → HTTP referrers**
3. Pridaj: `https://vcelicka.vercel.app/*` (alebo tvoja doména)
4. **API restrictions → Restrict key** → vyber len Maps/Places/Geocoding
5. Save

---

## KROK 4 – Nasadenie na Vercel (3 min)

### Možnosť A: Vercel (najjednoduchšie)
1. Choď na **https://vercel.com** → Sign up (cez GitHub)
2. **New Project → Upload folder** (nahraj priečinok `vcelicka`)
3. Deploy → hotovo!
4. Dostaneš URL: `https://vcelicka-xxx.vercel.app`

### Možnosť B: Firebase Hosting (ak si to aktivoval v kroku 1.2)
1. Nainštaluj Firebase CLI:
```bash
npm install -g firebase-tools
firebase login
cd vcelicka
firebase init hosting
firebase deploy
```

---

## KROK 5 – Inštalácia ako PWA na telefón

### Na Android (Chrome):
1. Otvor appku v Chrome
2. Menu (3 bodky) → **"Pridať na domovskú obrazovku"**
3. Potvrď → ikona sa objaví na ploche

### Na iPhone (Safari):
1. Otvor appku v Safari
2. Ikona zdieľania (štvorec so šípkou) → **"Pridať na plochu"**
3. Potvrď → ikona na ploche

---

## KROK 6 – Autorizované domény pre Google Login

1. Firebase Console → **Authentication → Settings → Authorized domains**
2. Klikni **Add domain**
3. Pridaj tvoju Vercel URL: `vcelicka-xxx.vercel.app`
4. Save

---

## Hotovo! 🎉

Tvoja aplikácia je naživo. Teraz môžeš:
- Prihlásiť sa cez Google
- Pridávať služby a brigády
- Rezervovať termíny
- Chatovať so zákazníkmi

---

## Čo ďalej (voliteľné)

### Stripe platby (reálne platenie)
1. Vytvor účet na **https://stripe.com**
2. Použi **Stripe Checkout** alebo **Payment Links**
3. Integruj cez Firebase Cloud Functions

### Push notifikácie
- Firebase Cloud Messaging (FCM) – keď príde nová správa

### Vlastná doména (.sk)
- Vercel: Settings → Domains → Add
- Cena: ~10€/rok za .sk doménu

---

## Pomoc & kontakt

Ak čokoľvek nefunguje, skontroluj:
1. `firebase-config.js` – sú tam správne hodnoty?
2. Firebase Console → Authentication → Authorized domains
3. Google Maps API – sú aktivované všetky 3 API?
4. Browser Console (F12) – aká je chybová hláška?
