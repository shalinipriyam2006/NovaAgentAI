import { Router } from 'express';
import { connectDB, getDbStatus } from '../config/db.js';
import { getPublicCapabilities } from '../config/env.js';

const router = Router();

router.get('/', async (_req, res) => {
  const capabilities = getPublicCapabilities();
  if (capabilities.mongodbConfigured) {
    try {
      await connectDB();
    } catch {
      // Captured in getDbStatus().lastError
    }
  }
  const db = getDbStatus();

  res.json({
    ok: true,
    service: 'NovaAgent AI',
    version: '2.0.0',
    capabilities,
    db,
    timestamp: new Date().toISOString(),
  });
});

export default router;
