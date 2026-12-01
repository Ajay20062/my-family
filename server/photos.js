import express from 'express';
import multer from 'multer';
import { mkdirSync } from 'node:fs';
import { writeFile, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { HttpError, text } from './validate.js';

// Checks the file's first bytes instead of trusting its name or declared type.
function imageType(b) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return 'image/png';
  if (['GIF87a', 'GIF89a'].includes(b.toString('latin1', 0, 6))) return 'image/gif';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP')
    return 'image/webp';
  return null;
}

export function photoRoutes(db, live, dataDir) {
  const router = express.Router();
  const folder = path.resolve(dataDir, 'uploads');
  mkdirSync(folder, { recursive: true });
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  });

  router.get('/photos', async (req, res) => {
    res.json(await db.photos.find({ familyId: req.user.familyId }, { createdAt: -1 }));
  });

  router.post('/photos', upload.single('photo'), async (req, res) => {
    if (!req.file) throw new HttpError(400, 'Choose a photo');
    const mime = imageType(req.file.buffer);
    if (!mime) throw new HttpError(400, 'Only JPG, PNG, GIF or WebP images are allowed');
    const caption = text(req.body?.caption, 'Caption', { max: 200, required: false });
    const file = randomUUID();
    let data;
    if (db.kind === 'MongoDB') {
      data = req.file.buffer.toString('base64');
    } else {
      await writeFile(path.join(folder, file), req.file.buffer);
    }
    const saved = await db.photos.insert({
      file,
      mime,
      ...(data ? { data } : {}),
      caption,
      familyId: req.user.familyId,
      createdBy: req.user._id,
      createdAt: Date.now(),
    });
    live.changed(req.user.familyId, 'photos');
    res.status(201).json(saved);
  });

  const mine = async (req) => {
    const photo = await db.photos.findOne({ _id: req.params.id, familyId: req.user.familyId });
    if (!photo) throw new HttpError(404, 'Photo not found');
    return photo;
  };

  router.get('/photos/:id/file', async (req, res) => {
    const photo = await mine(req);
    res.type(photo.mime).set('Cache-Control', 'private, max-age=3600');
    if (photo.data) return res.send(Buffer.from(photo.data, 'base64'));
    res.sendFile(photo.file, { root: folder });
  });

  router.delete('/photos/:id', async (req, res) => {
    const photo = await mine(req);
    await db.photos.remove({ _id: photo._id });
    if (db.kind !== 'MongoDB') await unlink(path.join(folder, photo.file)).catch(() => {});
    live.changed(req.user.familyId, 'photos');
    res.status(204).end();
  });

  return router;
}
