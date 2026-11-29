// Calendar, tasks, shopping list, chat and location.
// Every query includes familyId, so one family can never read or change another's data.
import express from 'express';
import { HttpError, text, date, time, bool, number } from './validate.js';

const EVENT_TYPES = ['event', 'birthday', 'reminder'];

const schemas = {
  events: {
    sort: { date: 1, time: 1 },
    fields: {
      title: (v) => text(v, 'Title'),
      date: (v) => date(v, 'Date'),
      time: (v) => time(v),
      type: (v) => {
        if (!EVENT_TYPES.includes(v)) throw new HttpError(400, 'Unknown event type');
        return v;
      },
      notes: (v) => text(v, 'Notes', { max: 500, required: false }),
    },
    defaults: { time: '', type: 'event', notes: '' },
  },
  tasks: {
    sort: { createdAt: -1 },
    fields: {
      title: (v) => text(v, 'Task'),
      assigneeId: async (v, req, db) => {
        if (v === null || v === '') return null;
        const id = text(v, 'Assignee');
        if (!(await db.users.findOne({ _id: id, familyId: req.user.familyId })))
          throw new HttpError(400, 'Assignee must be a family member');
        return id;
      },
      due: (v) => date(v, 'Due date', { required: false }),
      done: (v) => bool(v, 'Done'),
    },
    defaults: { assigneeId: null, due: '', done: false },
  },
  shopping: {
    sort: { createdAt: -1 },
    fields: {
      name: (v) => text(v, 'Item'),
      qty: (v) => text(v, 'Quantity', { max: 30, required: false }),
      bought: (v) => bool(v, 'Bought'),
    },
    defaults: { qty: '', bought: false },
  },
};

export function resourceRoutes(db, live) {
  const router = express.Router();

  for (const [name, schema] of Object.entries(schemas)) {
    const col = db[name];

    router.get(`/${name}`, async (req, res) => {
      res.json(await col.find({ familyId: req.user.familyId }, schema.sort));
    });

    router.post(`/${name}`, async (req, res) => {
      const doc = {};
      for (const [field, check] of Object.entries(schema.fields)) {
        const value = req.body[field] === undefined ? schema.defaults[field] : req.body[field];
        doc[field] = await check(value, req, db);
      }
      const saved = await col.insert({
        ...doc,
        familyId: req.user.familyId,
        createdBy: req.user._id,
        createdAt: Date.now(),
      });
      live.changed(req.user.familyId, name);
      res.status(201).json(saved);
    });

    router.patch(`/${name}/:id`, async (req, res) => {
      const changes = {};
      for (const [field, check] of Object.entries(schema.fields)) {
        if (req.body[field] !== undefined) changes[field] = await check(req.body[field], req, db);
      }
      if (!Object.keys(changes).length) throw new HttpError(400, 'Nothing to change');
      const query = { _id: req.params.id, familyId: req.user.familyId };
      if (!(await col.update(query, changes))) throw new HttpError(404, 'Not found');
      live.changed(req.user.familyId, name);
      res.json(await col.findOne(query));
    });

    router.delete(`/${name}/:id`, async (req, res) => {
      const query = { _id: req.params.id, familyId: req.user.familyId };
      if (!(await col.remove(query))) throw new HttpError(404, 'Not found');
      live.changed(req.user.familyId, name);
      res.status(204).end();
    });
  }

  router.post('/shopping-clear', async (req, res) => {
    const removed = await db.shopping.remove({ familyId: req.user.familyId, bought: true });
    live.changed(req.user.familyId, 'shopping');
    res.json({ removed });
  });

  // Chat: the latest 200 messages, oldest first.
  router.get('/messages', async (req, res) => {
    const latest = await db.messages.find({ familyId: req.user.familyId }, { createdAt: -1 }, 200);
    res.json(latest.reverse());
  });

  router.post('/messages', async (req, res) => {
    const saved = await db.messages.insert({
      body: text(req.body.body, 'Message', { max: 1000 }),
      familyId: req.user.familyId,
      createdBy: req.user._id,
      authorName: req.user.name,
      createdAt: Date.now(),
    });
    live.changed(req.user.familyId, 'messages');
    res.status(201).json(saved);
  });

  router.delete('/messages/:id', async (req, res) => {
    const query = { _id: req.params.id, familyId: req.user.familyId, createdBy: req.user._id };
    if (!(await db.messages.remove(query))) throw new HttpError(404, 'Not found');
    live.changed(req.user.familyId, 'messages');
    res.status(204).end();
  });

  // Location: opt-in, one latest position per person, removable at any time.
  router.get('/locations', async (req, res) => {
    res.json(await db.locations.find({ familyId: req.user.familyId }));
  });

  router.put('/locations/me', async (req, res) => {
    const doc = {
      _id: req.user._id,
      familyId: req.user.familyId,
      lat: number(req.body.lat, 'Latitude', -90, 90),
      lng: number(req.body.lng, 'Longitude', -180, 180),
      updatedAt: Date.now(),
    };
    await db.locations.upsert({ _id: req.user._id }, doc);
    live.changed(req.user.familyId, 'locations');
    res.json(doc);
  });

  router.delete('/locations/me', async (req, res) => {
    await db.locations.remove({ _id: req.user._id });
    live.changed(req.user.familyId, 'locations');
    res.status(204).end();
  });

  return router;
}
