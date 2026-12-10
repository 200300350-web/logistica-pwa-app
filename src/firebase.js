import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// La configuración de tu proyecto
const firebaseConfig = {
  apiKey: "AIzaSyCdyBX-EhGow2LRImr_zZTuCrktDkjEcc8",
  authDomain: "logistica-pwa-9de54.firebaseapp.com",
  projectId: "logistica-pwa-9de54",
  storageBucket: "logistica-pwa-9de54.firebasestorage.app",
  messagingSenderId: "1037947289096",
  appId: "1:1037947289096:web:4bd3c5417708260f6c9bbd"
};

// Inicializar Firebase y Firestore
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);