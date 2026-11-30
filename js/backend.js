// Data layer: Firebase Authentication + Cloud Firestore.
import { firebaseConfig, PROJECT_TYPES, REFLECTION_BONUS } from "./config.js?v=8";

export function pointsFor(type, reflection) {
  const base = PROJECT_TYPES[type]?.points ?? 0;
  const bonus = (reflection || "").length >= REFLECTION_BONUS.minChars ? REFLECTION_BONUS.points : 0;
  return base + bonus;
}

const V = "10.12.2";

// Add ?emulator to the address (on localhost) to use the local Firebase
// emulators instead of the real project: handy for testing changes safely.
const USE_EMULATOR = new URLSearchParams(location.search).has("emulator") &&
  ["localhost", "127.0.0.1"].includes(location.hostname);

class FirebaseBackend {
  async init(config) {
    const app = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
    this.A = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`);
    this.F = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
    this.app = app.initializeApp(config);
    this.auth = this.A.getAuth(this.app);
    this.db = this.F.getFirestore(this.app);
    if (USE_EMULATOR) {
      this.A.connectAuthEmulator(this.auth, "http://127.0.0.1:9099", { disableWarnings: true });
      this.F.connectFirestoreEmulator(this.db, "127.0.0.1", 8080);
    }
  }
  onAuth(cb) {
    this.A.onAuthStateChanged(this.auth, (u) => cb(u ? { uid: u.uid, email: u.email, displayName: u.displayName } : null));
  }
  signInGoogle() { return this.A.signInWithPopup(this.auth, new this.A.GoogleAuthProvider()); }
  signInEmail(email, pw) { return this.A.signInWithEmailAndPassword(this.auth, email, pw); }
  signUpEmail(email, pw) { return this.A.createUserWithEmailAndPassword(this.auth, email, pw); }
  signOut() { return this.A.signOut(this.auth); }

  async getProfile(uid) {
    const s = await this.F.getDoc(this.F.doc(this.db, "users", uid));
    return s.exists() ? { uid, ...s.data() } : null;
  }
  saveProfile(uid, data) {
    return this.F.setDoc(this.F.doc(this.db, "users", uid), data, { merge: true });
  }
  async listUsers() {
    const s = await this.F.getDocs(this.F.collection(this.db, "users"));
    return s.docs.map((d) => ({ uid: d.id, ...d.data() }));
  }
  // The small thumbnail lives in the project; the full screenshot lives in
  // images/{projectId} and is only downloaded when someone opens it.
  async addProject(user, { title, type, reflection, image, thumb }) {
    const { addDoc, setDoc, doc, collection, serverTimestamp } = this.F;
    const ref = await addDoc(collection(this.db, "projects"), {
      uid: user.uid, name: user.name, title, type, reflection, thumb,
      points: pointsFor(type, reflection),
      folder: "Use for CAS reflections",
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(this.db, "images", ref.id), { uid: user.uid, image });
    return ref;
  }
  async getImage(id) {
    const s = await this.F.getDoc(this.F.doc(this.db, "images", id));
    return s.exists() ? s.data().image : null;
  }
  updateProject(id, type, { title, reflection }) {
    return this.F.updateDoc(this.F.doc(this.db, "projects", id),
      { title, reflection, points: pointsFor(type, reflection) });
  }
  async deleteProject(id) {
    await this.F.deleteDoc(this.F.doc(this.db, "images", id)).catch(() => {});
    return this.F.deleteDoc(this.F.doc(this.db, "projects", id));
  }
  // guestbook: short messages anyone in the club can leave
  signGuestbook(user, { text, color }) {
    const { addDoc, collection, serverTimestamp } = this.F;
    return addDoc(collection(this.db, "guestbook"), { uid: user.uid, name: user.name, text, color, createdAt: serverTimestamp() });
  }
  async listGuestbook() {
    const { getDocs, query, collection, orderBy, limit } = this.F;
    const s = await getDocs(query(collection(this.db, "guestbook"), orderBy("createdAt", "desc"), limit(40)));
    return s.docs.map((d) => { const x = d.data(); return { id: d.id, ...x, createdAt: x.createdAt?.toMillis?.() ?? Date.now() }; });
  }
  async listMyGuestbook(uid) {
    const { getDocs, query, collection, where } = this.F;
    const s = await getDocs(query(collection(this.db, "guestbook"), where("uid", "==", uid)));
    return s.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  deleteGuestbook(id) { return this.F.deleteDoc(this.F.doc(this.db, "guestbook", id)); }
  async listProjects() {
    const { getDocs, query, collection, orderBy } = this.F;
    const s = await getDocs(query(collection(this.db, "projects"), orderBy("createdAt", "desc")));
    return s.docs.map((d) => {
      const x = d.data();
      return { id: d.id, ...x, createdAt: x.createdAt?.toMillis?.() ?? Date.now() };
    });
  }
}

// Returns null when Firebase hasn't been set up yet (config.js still says null).
export async function createBackend() {
  const config = USE_EMULATOR
    ? { apiKey: "demo-key", authDomain: "localhost", projectId: "demo-ibdp-tech-club" }
    : firebaseConfig;
  if (!config) return null;
  const b = new FirebaseBackend();
  await b.init(config);
  return b;
}
