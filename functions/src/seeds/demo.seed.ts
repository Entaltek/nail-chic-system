/**
 * Datos de demostración para el MODO DEMO (Firestore en memoria).
 * Todos los nombres, teléfonos y precios son ficticios.
 */
import * as admin from "firebase-admin";
import { db } from "../config/firebase";
import { seedCategories } from "./categories.seed";
import { seedInventory } from "./inventory.seed";

const now = () => admin.firestore.Timestamp.now();
const iso = () => new Date().toISOString();

const superCategories = [
  { id: "CONSUMIBLES_BASICOS", name: "Consumibles básicos", color: "bg-blue-500", icon: { bgClass: "bg-blue-100" } },
  { id: "QUIMICOS_GELES", name: "Químicos y geles", color: "bg-pink-500", icon: { bgClass: "bg-pink-100" } },
  { id: "DECORACION_CONTABLE", name: "Decoración contable", color: "bg-purple-500", icon: { bgClass: "bg-purple-100" } },
  { id: "DECORACION_GRANEL", name: "Decoración a granel", color: "bg-amber-500", icon: { bgClass: "bg-amber-100" } },
  { id: "EQUIPO_HERRAMIENTAS", name: "Equipo y herramientas", color: "bg-slate-500", icon: { bgClass: "bg-slate-100" } },
];

const services = [
  { name: "Gelish en manos", basePrice: 250, suggestedPrice: 280, estimatedMinutes: 60, materialCost: 35, needsLength: false },
  { name: "Uñas acrílicas", basePrice: 450, suggestedPrice: 500, estimatedMinutes: 120, materialCost: 80, needsLength: true },
  { name: "Soft gel", basePrice: 380, suggestedPrice: 420, estimatedMinutes: 90, materialCost: 60, needsLength: true },
  { name: "Pedicure spa", basePrice: 320, suggestedPrice: 350, estimatedMinutes: 75, materialCost: 45, needsLength: false },
  { name: "Retiro de producto", basePrice: 120, suggestedPrice: 150, estimatedMinutes: 30, materialCost: 10, needsLength: false },
];

const clients = [
  { firstName: "Ana", paternalSurname: "López", maternalSurname: "Ruiz", phone: "4770000001", email: "ana@ejemplo.com", type: "frecuente" },
  { firstName: "Daniela", paternalSurname: "Martínez", phone: "4770000002", type: "frecuente" },
  { firstName: "Sofía", paternalSurname: "Hernández", phone: "4770000003", type: "nuevo" },
  { firstName: "Valeria", paternalSurname: "García", maternalSurname: "Soto", phone: "4770000004", type: "nuevo" },
];

const team = [
  { name: "Karla", role: "Manicurista", commissionPercentage: 40 },
  { name: "Mariana", role: "Manicurista", commissionPercentage: 35 },
];

export async function seedDemo() {
  for (const sc of superCategories) {
    await db.collection("superCategories").doc(sc.id).set({ ...sc, createdAt: now(), updatedAt: now() });
  }
  await seedCategories();
  await seedInventory();
  for (const s of services) {
    await db.collection("services").add({ ...s, recipe: [], createdAt: now(), updatedAt: now() });
  }
  for (const c of clients) {
    await db.collection("clients").add({ ...c, status: "activo", appointmentsCount: 0, servicesCount: 0, createdAt: iso(), updatedAt: iso() });
  }
  for (const m of team) {
    await db.collection("teamMembers").add({ ...m, ownerId: "demo", isActive: true, createdAt: now(), updatedAt: now() });
  }
  const todos = ["dashboard", "servicio", "menu-servicios", "inventario", "categorias", "extras", "catalogo", "reportes", "clientes", "costos-gastos", "configuracion"];
  await db.collection("userPermissions").doc("demo").set({ userId: "demo", email: "demo@nailchic.local", modules: Object.fromEntries(todos.map((m) => [m, true])) }, { merge: true });
  console.log("🧪 Datos de demostración cargados");
}
