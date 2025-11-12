
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, initializeFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

export const firebaseConfig = {
  apiKey: "AIzaSyCaRWq7eo4Ozad3bMZalSsxXtzBBhHYSNU",
  authDomain: "soil-nutrition-monitoring.firebaseapp.com",
  projectId: "soil-nutrition-monitoring",
  storageBucket: "soil-nutrition-monitoring.appspot.com",
  messagingSenderId: "637526378151",
  appId: "1:637526378151:web:415809474ac65ce6647d82",
  measurementId: "G-HKB5FRLZ6T"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(app, {
  experimentalAutoDetectLongPolling: true,
  experimentalForceLongPolling: false,
  useFetchStreams: false,
});

try { getAnalytics(app); } catch (_) {}