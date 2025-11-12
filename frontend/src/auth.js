import { auth, db } from "./firebase.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";


export async function registerUser(username, email, password) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const uid = cred.user.uid;
  const userRef = doc(db, "users", uid);
  await setDoc(userRef, {
    username,
    email,
    createdAt: serverTimestamp(),
  }, { merge: true });
  return { uid, username, email };
}


export async function loginUser(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const uid = cred.user.uid;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    const data = snap.exists() ? snap.data() : {};
    return { uid, username: data.username || null, email: cred.user.email };
  } catch (_) {
    // If Firestore is temporarily unreachable (e.g., WebChannel 400), do not block login
    return { uid, username: null, email: cred.user.email };
  }
}
