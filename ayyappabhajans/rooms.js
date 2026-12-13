import { firebaseConfig } from "./firebase-config.js";

export const isLiveConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.databaseURL);

export function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function openRoom(id, hostRequested) {
  if (!isLiveConfigured) {
    const key = "ayyappa-room:" + id;
    const hostKey = "ayyappa-host:" + id;
    if (hostRequested) sessionStorage.setItem(hostKey, "yes");
    const owner = sessionStorage.getItem(hostKey) === "yes" ? "local-host" : "follower";
    return {
      owner,
      watch(callback) {
        const emit = () => callback(JSON.parse(localStorage.getItem(key) ?? "null"));
        window.addEventListener("storage", event => { if (event.key === key) emit(); });
        emit();
      },
      async write(value) {
        localStorage.setItem(key, JSON.stringify(value));
      }
    };
  }
  const base = "https://www.gstatic.com/firebasejs/12.7.0/";
  const [{ initializeApp }, { getAuth, signInAnonymously }, db] = await Promise.all([
    import(base + "firebase-app.js"), import(base + "firebase-auth.js"),
    import(base + "firebase-database.js")
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  await auth.authStateReady();
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
  const ref = db.ref(db.getDatabase(app), "ayyappaBhajans/rooms/" + id);
  return {
    owner: user.uid,
    watch(callback, onError) {
      db.onValue(ref, snapshot => callback(snapshot.val()), onError);
    },
    async write(value) {
      await db.set(ref, value);
    }
  };
}
