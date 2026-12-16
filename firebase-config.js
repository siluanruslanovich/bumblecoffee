import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyC9LYD9-EZfZMd7-DKsHbWsJUtkoT7boYI",
    authDomain: "bumble-coffee.firebaseapp.com",
    projectId: "bumble-coffee",
    storageBucket: "bumble-coffee.firebasestorage.app",
    messagingSenderId: "1042234975818",
    appId: "1:1042234975818:web:a52f5ef5f121a472f028b3",
    measurementId: "G-D959NVDM6Z"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
