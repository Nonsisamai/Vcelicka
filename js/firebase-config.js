import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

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

// DÔLEŽITÉ:
window.auth = auth;
window.provider = provider;
