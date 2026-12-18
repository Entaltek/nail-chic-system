import { Request, Response, NextFunction } from "express";
import * as admin from "firebase-admin";
import { isSuperAdminEmail } from "../config/admin";

export interface AuthUser {
  uid: string;
  email?: string;
}

/** Usuario autenticado de la petición (lo deja requireAuth). */
export const authUser = (res: Response): AuthUser => res.locals.user as AuthUser;

/**
 * Exige un token de Firebase válido en `Authorization: Bearer <token>`.
 * Responde 401 si falta o no es válido. Deja el usuario en res.locals.user.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (req.method === "OPTIONS") return next();

  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ status: 0, message: "No autenticado", data: null });
  }

  try {
    const decoded = await admin.auth().verifyIdToken(header.slice("Bearer ".length));
    res.locals.user = { uid: decoded.uid, email: decoded.email } satisfies AuthUser;
    return next();
  } catch {
    return res.status(401).json({ status: 0, message: "Sesión inválida o expirada", data: null });
  }
}

/** Solo el super admin. Debe ir después de requireAuth. */
export function requireSuperAdmin(_req: Request, res: Response, next: NextFunction) {
  if (!isSuperAdminEmail(authUser(res)?.email)) {
    return res.status(403).json({ status: 0, message: "No autorizado", data: null });
  }
  return next();
}

/** El propio usuario (por :userId) o el super admin. Debe ir después de requireAuth. */
export function requireSelfOrSuperAdmin(req: Request, res: Response, next: NextFunction) {
  const user = authUser(res);
  if (user?.uid === req.params.userId || isSuperAdminEmail(user?.email)) return next();
  return res.status(403).json({ status: 0, message: "No autorizado", data: null });
}
