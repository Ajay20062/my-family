import express from 'express';
import { randomInt } from 'node:crypto';
import { publicUser } from './auth.js';
import { HttpError, text } from './validate.js';

// No 0/O or 1/I, so codes are easy to read out loud.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () =>
  Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

export function familyRoutes(db, live) {
  const router = express.Router();

  async function profile(user) {
    const family = user.familyId ? await db.families.findOne({ _id: user.familyId }) : null;
    const members = family ? await db.users.find({ familyId: family._id }, { name: 1 }) : [];
    return {
      user: publicUser(user),
      family: family && { id: family._id, name: family.name, code: family.code },
      members: members.map(publicUser),
    };
  }

  async function enter(user, familyId) {
    await db.users.update({ _id: user._id }, { familyId });
    live.move(user._id, familyId);
    live.changed(familyId, 'members');
    return profile({ ...user, familyId });
  }

  router.get('/me', async (req, res) => res.json(await profile(req.user)));

  router.post('/family', async (req, res) => {
    if (req.user.familyId) throw new HttpError(409, 'You are already in a family');
    const name = text(req.body.name, 'Family name', { max: 50 });
    const family = await db.families.insert({ name, code: newCode() });
    res.status(201).json(await enter(req.user, family._id));
  });

  router.post('/family/join', async (req, res) => {
    if (req.user.familyId) throw new HttpError(409, 'You are already in a family');
    const code = text(req.body.code, 'Invite code', { max: 20 }).toUpperCase();
    const family = await db.families.findOne({ code });
    if (!family) throw new HttpError(404, 'No family has that invite code');
    res.json(await enter(req.user, family._id));
  });

  router.post('/family/leave', async (req, res) => {
    const { familyId, _id } = req.user;
    if (!familyId) throw new HttpError(409, 'You are not in a family');
    await db.locations.remove({ _id });
    await db.tasks.update({ familyId, assigneeId: _id }, { assigneeId: null });
    await db.users.update({ _id }, { familyId: null });
    live.move(_id, null);
    for (const resource of ['members', 'tasks', 'locations']) live.changed(familyId, resource);
    res.json(await profile({ ...req.user, familyId: null }));
  });

  return router;
}
