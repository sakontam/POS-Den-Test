import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, Timestamp, collection, query, where, getDocs } from 'firebase/firestore';

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
});

const auth = getAuth(app);
const db = getFirestore(app);

window.cloud = {
  user: null,
  login: (email, pw) => signInWithEmailAndPassword(auth, email, pw),
  async range(from, to) {
    const snap = await getDocs(query(collection(db, 'orders'), where('day', '>=', from), where('day', '<=', to)));
    return snap.docs.map(x => x.data());
  },
  write(o) {
    const at = new Date(o.at);
    const d = {
      at: Timestamp.fromDate(at),
      day: at.toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' }),
      pay: o.pay,
      total: o.total,
      items: o.items.map(i => ({ name: i.name, price: i.price, qty: i.qty }))
    };
    if (o.pay === 'cash') { d.received = o.received; d.change = Math.round((o.received - o.total) * 100) / 100; }
    return setDoc(doc(db, 'orders', o.id), d);   // same id again = same bill, never doubled
  }
};

onAuthStateChanged(auth, u => { window.cloud.user = u; window.dispatchEvent(new Event('cloud-auth')); },
  err => { window.cloudError = String((err && err.code) || err); window.dispatchEvent(new Event('cloud-auth')); });