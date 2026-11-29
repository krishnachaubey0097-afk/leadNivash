import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import { validate } from '../../middleware/validate.js';
import { ClientController } from './client.controller.js';
import { clientIdParamsSchema, listClientsSchema } from './client.schema.js';

export const clientRouter = Router();

clientRouter.use(requireAuth);

clientRouter.get('/', validate(listClientsSchema), ClientController.list);
clientRouter.get('/:id', validate(clientIdParamsSchema), ClientController.getOne);
clientRouter.get('/:id/history', validate(clientIdParamsSchema), ClientController.getHistory);
clientRouter.post(
  '/:id/restore-snapshot',
  validate(clientIdParamsSchema),
  ClientController.restoreSnapshot
);
