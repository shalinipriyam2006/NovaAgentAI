import { Router } from 'express';
import { getDbStatus } from '../config/db.js';
import { getPublicCapabilities } from '../config/env.js';

const router = Router();

router.get('/', (_req, res) => {
  const capabilities = getPublicCapabilities();
  const db = getDbStatus();

  res.json({
    ok: true,
    service: 'NovaAgent AI',
    version: '1.0.0',
    capabilities,
    db,
    timestamp: new Date().toISOString(),
  });
});

export default router;
