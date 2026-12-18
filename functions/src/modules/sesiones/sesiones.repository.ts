import { Timestamp } from 'firebase-admin/firestore';
import { db } from '../../config/firebase';
import { Sesion } from './sesiones.model';

const sesionesCol = db.collection('sesiones');
const servicesCol = db.collection('services');
const adicionalesCol = db.collection('adicionales');

export const SesionesRepository = {
  async getServiceById(id: string) {
    const doc = await servicesCol.doc(id).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() } as any;
  },

  async getAdicionalesByIds(ids: string[]) {
    if (!ids || ids.length === 0) return [];
    
    // Firestore in limit is 10, handled safely or assumed <10 for now
    const snaps = await adicionalesCol.where('__name__', 'in', ids).get();
    return snaps.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
  },

  async createSesion(data: Omit<Sesion, 'id'>): Promise<Sesion> {
    const docRef = sesionesCol.doc();
    const sesion: Sesion = {
      id: docRef.id,
      ...data
    };
    await docRef.set(sesion);
    return sesion;
  },

  async getSesionById(id: string) {
    const doc = await sesionesCol.doc(id).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() } as any;
  },

  async finalizarSesion(id: string, updateData: Partial<Sesion>) {
    await sesionesCol.doc(id).update(updateData);
  },

  /**
   * Sesiones finalizadas con `fin` en [desde, hasta). Filtra solo por `fin`
   * (sin índice compuesto): las sesiones en curso tienen fin = null y no entran.
   */
  async listFinalizadas(desde: Date, hasta: Date) {
    const snap = await sesionesCol
      .where('fin', '>=', Timestamp.fromDate(desde))
      .where('fin', '<', Timestamp.fromDate(hasta))
      .get();
    return snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as Sesion))
      .filter(s => s.estado === 'finalizado');
  }
};
