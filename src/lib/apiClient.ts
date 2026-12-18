import { currentUser } from "@/config/firebaseConfig";

/**
 * fetch autenticado: agrega siempre el token de Firebase (el API lo exige en
 * todas las rutas). Solo pone Content-Type JSON cuando el cuerpo es texto;
 * con FormData el navegador define el boundary del multipart.
 */
export async function authFetch(url: string, options: RequestInit = {}) {
  const user = currentUser();

  if (!user) {
    throw new Error("Usuario no autenticado");
  }

  const token = await user.getIdToken();
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (typeof options.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(url, { ...options, headers });
}
