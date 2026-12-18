import { Request, Response, NextFunction } from "express";
import { db } from "../config/firebase";
import { isSuperAdminEmail } from "../config/admin";
import { authUser } from "./auth";

/**
 * Permisos por módulo aplicados en el servidor (antes solo ocultaban el menú).
 *
 * - Super admin: todo.
 * - Cualquier otra cuenta necesita un documento en `userPermissions` con al menos
 *   un módulo activo. Así, quien se registra por su cuenta no ve ni toca nada
 *   hasta que el super admin le da acceso.
 * - Lectura (GET/HEAD): basta con tener algún módulo, porque varias pantallas
 *   leen catálogos compartidos (p. ej. Servicio lee clientas y servicios), salvo
 *   las rutas financieras, que piden su módulo también para leer.
 * - Escritura: hace falta uno de los módulos de la ruta.
 *
 * Los ids son los de APP_MODULES del frontend (los que guarda el panel de permisos).
 */
const WRITE_MODULES: Record<string, string[]> = {
  clientes: ["clientes", "servicio"],
  sesiones: ["servicio"],
  "service-records": ["servicio"],
  services: ["menu-servicios"],
  "inventory-items": ["inventario"],
  "inventory-movements": ["inventario", "servicio"],
  categories: ["categorias", "inventario"],
  "super-categories": ["categorias", "inventario"],
  adicionales: ["extras"],
  disenos: ["catalogo"],
  costos: ["costos-gastos", "configuracion"],
  "costos-fijos": ["costos-gastos", "configuracion"],
  "fondos-ahorro": ["costos-gastos", "configuracion"],
  "tipos-gasto": ["costos-gastos", "configuracion"],
  "team-members": ["configuracion"],
};

const FINANCE = ["dashboard", "reportes", "costos-gastos", "configuracion"];
const READ_MODULES: Record<string, string[]> = {
  costos: FINANCE,
  "costos-fijos": FINANCE,
  "fondos-ahorro": FINANCE,
  "tipos-gasto": FINANCE,
  // GET /sesiones (servicios cobrados) alimenta Dashboard y Reportes.
  sesiones: FINANCE,
};

/** Rutas con su propio control (super admin o el propio usuario). */
const SELF_MANAGED = new Set(["users", "user-permissions"]);

// Caché por instancia: en Cloud Functions, otra instancia puede tardar hasta
// 30 s en notar que se quitaron permisos.
const CACHE_MS = 30_000;
const cache = new Map<string, { modules: Record<string, boolean>; at: number }>();

async function modulesOf(uid: string): Promise<Record<string, boolean>> {
  const hit = cache.get(uid);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.modules;
  const doc = await db.collection("userPermissions").doc(uid).get();
  const modules = (doc.exists && (doc.data()?.modules as Record<string, boolean>)) || {};
  cache.set(uid, { modules, at: Date.now() });
  return modules;
}

/** Olvida los permisos en caché de un usuario (tras editarlos). */
export const forgetPermissions = (uid: string) => cache.delete(uid);

export async function requireModuleAccess(req: Request, res: Response, next: NextFunction) {
  if (req.method === "OPTIONS") return next();
  const user = authUser(res);
  if (isSuperAdminEmail(user?.email)) return next();

  const segment = req.path.split("/").filter(Boolean)[0]?.toLowerCase() ?? "";
  if (SELF_MANAGED.has(segment)) return next();

  try {
    const modules = await modulesOf(user.uid);
    const granted = Object.keys(modules).filter((k) => modules[k] === true);
    if (granted.length === 0) {
      return res.status(403).json({ status: 0, message: "Tu cuenta aún no tiene acceso. Pide permisos al administrador.", data: null });
    }

    const isRead = req.method === "GET" || req.method === "HEAD";
    const needed = isRead ? READ_MODULES[segment] : WRITE_MODULES[segment];
    // Escritura en una ruta sin módulo conocido: se niega por defecto.
    if (!isRead && !needed) return res.status(403).json({ status: 0, message: "No autorizado", data: null });
    if (needed && !needed.some((m) => modules[m] === true)) {
      return res.status(403).json({ status: 0, message: "No tienes permiso para esta sección", data: null });
    }
    return next();
  } catch (error) {
    console.error("[requireModuleAccess]", error);
    return res.status(500).json({ status: 0, message: "No se pudieron verificar los permisos", data: null });
  }
}
