import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBTtv6P7LKMmy_cLuIvoNIgFRggoAFGEWU",
  authDomain: "laslas-d3928.firebaseapp.com",
  projectId: "laslas-d3928",
  storageBucket: "laslas-d3928.firebasestorage.app",
  messagingSenderId: "513683597794",
  appId: "1:513683597794:web:c3a771cad53ce8233eb1bb"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

export {app, db, auth, storage };