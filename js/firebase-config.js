// ============================================================
// VČELIČKA - Firebase konfigurácia
// VYPLŇ tieto hodnoty po vytvorení Firebase projektu!
// Návod: pozri SETUP.md
// ============================================================

// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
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

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

const GOOGLE_MAPS_API_KEY = "";

// Exporty pre ostatné súbory
window.FIREBASE_CONFIG = FIREBASE_CONFIG;
window.GOOGLE_MAPS_API_KEY = GOOGLE_MAPS_API_KEY;


