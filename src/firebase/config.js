import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDip5E5_CZ16qeB3yWSfeowtyw9lXgtQhM",
  authDomain: "alypey.firebaseapp.com",
  projectId: "alypey",
  storageBucket: "alypey.firebasestorage.app",
  messagingSenderId: "838968704192",
  appId: "1:838968704192:web:fbfa3eccedddfe7fabc125",
  measurementId: "G-DGPV3M62BG"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
