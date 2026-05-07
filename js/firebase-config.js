// ============================================================
// VČELIČKA - Firebase konfigurácia
// VYPLŇ tieto hodnoty po vytvorení Firebase projektu!
// Návod: pozri SETUP.md
// ============================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// Import the functions you need from the SDKs you need
//import { initializeApp } from "firebase/app"; toto bolo zakomentovane
//import { getAnalytics } from "firebase/analytics"; toto bolo zakomentovane 
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAx4BeP6a-dGTzC_t6LFuWyJFIe0CxFIsA",
  authDomain: "vcelicka-d8a24.firebaseapp.com",
  projectId: "vcelicka-d8a24",
  storageBucket: "vcelicka-d8a24.firebasestorage.app",
  messagingSenderId: "600519261868",
  appId: "1:600519261868:web:b25700846ac23b543da909",
  measurementId: "G-054Y5XR54Y"
};
const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const provider = new GoogleAuthProvider();

// Initialize Firebase
//const app = initializeApp(firebaseConfig);
//const analytics = getAnalytics(app);

const GOOGLE_MAPS_API_KEY = "";

// Exporty pre ostatné súbory
window.FIREBASE_CONFIG = FIREBASE_CONFIG;
window.GOOGLE_MAPS_API_KEY = GOOGLE_MAPS_API_KEY;

async function loginWithGoogle() {

    const result = await signInWithPopup(auth, provider);

    return result.user;
}
window.FB = {
    loginWithGoogle
};

