import * as admin from "firebase-admin";
import { memoryFirestore } from "./memoryFirestore";

/**
 * DEMO_MODE=true: Firestore en memoria y autenticación de demostración,
 * para probar la app sin credenciales ni emuladores. Fuera de ese modo, nada cambia.
 */
export const DEMO_MODE = process.env.DEMO_MODE === "true";

// Salvaguarda: el modo demo acepta cualquier token y usa datos en memoria.
// Nunca debe correr en Cloud Functions / Cloud Run ni en producción.
if (DEMO_MODE && (process.env.K_SERVICE || process.env.FUNCTION_TARGET || process.env.NODE_ENV === "production")) {
  throw new Error("DEMO_MODE no está permitido en producción ni en Cloud Functions.");
}

if (!admin.apps.length && !DEMO_MODE) {
  admin.initializeApp({
    projectId: process.env.GCLOUD_PROJECT || "athleek-sys",
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || 'entaltek-manicura.firebasestorage.app',
  });
}

if (DEMO_MODE) {
  // Los controladores llaman admin.auth().verifyIdToken(token): en demo, todo token es del usuario demo.
  const demoAuth = {
    verifyIdToken: async () => ({ uid: "demo", email: "demo@nailchic.local" }),
    listUsers: async () => ({ users: [{ uid: "demo", email: "demo@nailchic.local", displayName: "Demo" }] }),
  };
  // Se parchea el módulo original para que lo vean todos los que importan firebase-admin.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const original = require("firebase-admin");
  for (const target of [original, original.default, admin as any]) {
    if (!target) continue;
    try {
      Object.defineProperty(target, "auth", { value: () => demoAuth, configurable: true, writable: true });
    } catch {
      /* no configurable */
    }
  }
  console.log("🧪 MODO DEMO: Firestore en memoria y usuario de demostración");
}

export const db = (DEMO_MODE ? memoryFirestore : admin.firestore()) as unknown as admin.firestore.Firestore;

// SOLO LOG, NO settings()
if (process.env.FIRESTORE_EMULATOR_HOST) {
  console.log("🧪 Firestore EMULATOR:", process.env.FIRESTORE_EMULATOR_HOST);
}
