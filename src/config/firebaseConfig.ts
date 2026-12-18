/// <reference types="vite/client" />
import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth, type User } from "firebase/auth";
import { initializeFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";

/**
 * Modo demo: la app corre sin credenciales de Firebase, con un usuario de
 * demostración contra el backend local en DEMO_MODE. Solo se activa de forma
 * explícita: VITE_DEMO_MODE=true Y build/servidor en modo "demo"
 * (`vite --mode demo`, que lee .env.demo). Nunca se activa por falta de credenciales.
 */
export const DEMO_MODE =
  import.meta.env.VITE_DEMO_MODE === "true" && import.meta.env.MODE === "demo";

if (!DEMO_MODE && !import.meta.env.VITE_FIREBASE_API_KEY) {
  // Sin credenciales fuera de demo la app no puede autenticar: se avisa claramente.
  const msg = "Falta VITE_FIREBASE_API_KEY. Configura .env.development/.env.production o usa `npm run demo:web`.";
  console.error(msg);
  // También en la página, para que quien despliegue no vea una pantalla en blanco.
  if (typeof document !== "undefined") {
    const box = document.createElement("div");
    box.setAttribute("role", "alert");
    box.style.cssText =
      "max-width:32rem;margin:15vh auto;padding:1.5rem;font:16px/1.5 system-ui,sans-serif;color:#7f1d1d;background:#fef2f2;border:1px solid #fecaca;border-radius:12px";
    const title = document.createElement("strong");
    title.textContent = "La app no está configurada";
    const text = document.createElement("p");
    text.textContent = msg;
    box.append(title, text);
    document.body.prepend(box);
  }
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = (DEMO_MODE ? null : initializeApp(firebaseConfig)) as FirebaseApp;

// En modo demo estos objetos no existen; el código que los use debe revisar DEMO_MODE.
export const auth = (DEMO_MODE ? null : getAuth(app)) as Auth;
export const db = (DEMO_MODE
  ? null
  : initializeFirestore(app, {
      experimentalForceLongPolling: false,
      experimentalAutoDetectLongPolling: false,
    })) as Firestore;
export const storage = (DEMO_MODE ? null : getStorage(app)) as FirebaseStorage;

export default app;

/** Usuario de demostración (sin Firebase). Su token lo acepta el backend en DEMO_MODE. */
export const demoUser = {
  uid: "demo",
  email: "demo@nailchic.local",
  displayName: "Demo",
  getIdToken: async () => "demo-token",
} as unknown as User;

/** Usuario actual, también en modo demo. Sustituye a getAuth().currentUser. */
export function currentUser(): User | null {
  return DEMO_MODE ? demoUser : auth.currentUser;
}
