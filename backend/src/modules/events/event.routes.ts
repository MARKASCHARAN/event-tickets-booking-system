import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middlewares/auth.middleware';
import { eventController } from './event.controller';

const eventRouter = Router();

eventRouter.use(requireAuth);

eventRouter.get('/', eventController.listUpcoming);
eventRouter.get('/search', eventController.search);
eventRouter.post('/', requireAdmin, eventController.create);
eventRouter.put('/:id', requireAdmin, eventController.update);
eventRouter.delete('/:id', requireAdmin, eventController.remove);

export default eventRouter;

