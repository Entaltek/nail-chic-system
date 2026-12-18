import { Router } from 'express';
import { SesionesController } from './sesiones.controller';

const router = Router();

// Endpoint GET /api/sesiones?desde=&hasta= (servicios finalizados)
router.get('/', SesionesController.listar);

// Endpoint POST /api/sesiones/iniciar
router.post('/iniciar', SesionesController.iniciar);

// Endpoint PUT /api/sesiones/:id/finalizar
router.put('/:id/finalizar', SesionesController.finalizar);

export default router;
