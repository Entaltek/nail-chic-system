import * as admin from 'firebase-admin';

export interface UserPermission {
  id: string; // Same as userId
  userId: string;
  email: string;
  displayName?: string;
  /** Ids de APP_MODULES del frontend (dashboard, servicio, clientes, …) → acceso. */
  modules: Record<string, boolean>;
  updatedAt: admin.firestore.Timestamp | admin.firestore.FieldValue;
}
