import { Request, Response } from 'express';
import { eventService } from './event.service';

export const eventController = {
  async create(req: Request, res: Response): Promise<void> {
    const event = await eventService.create(req.body ?? {});
    res.status(201).json(event);
  },

  async listUpcoming(_req: Request, res: Response): Promise<void> {
    const events = await eventService.listUpcoming();
    res.status(200).json(events);
  },

  async search(req: Request, res: Response): Promise<void> {
    const events = await eventService.search(req.query);
    res.status(200).json(events);
  },

  async update(req: Request, res: Response): Promise<void> {
    const event = await eventService.update(String(req.params.id), req.body ?? {});
    res.status(200).json(event);
  },

  async remove(req: Request, res: Response): Promise<void> {
    await eventService.delete(String(req.params.id));
    res.status(204).send();
  },
};

