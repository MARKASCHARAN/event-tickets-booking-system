import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middlewares/auth.middleware';
import { validateUuidParam } from '../../middlewares/validate-uuid.middleware';
import { eventController } from './event.controller';

const eventRouter = Router();

eventRouter.use(requireAuth);

eventRouter.get('/', eventController.listUpcoming);
eventRouter.get('/search', eventController.search);
eventRouter.post('/', requireAdmin, eventController.create);
eventRouter.put('/:id', requireAdmin, validateUuidParam('id'), eventController.update);
eventRouter.delete('/:id', requireAdmin, validateUuidParam('id'), eventController.remove);

export default eventRouter;
