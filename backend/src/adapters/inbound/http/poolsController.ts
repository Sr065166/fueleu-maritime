import { Router, Request, Response } from 'express';
import { PrismaComplianceRepository, PrismaPoolRepository } from '../../outbound/postgres/OtherRepositories';
import { CreatePoolUseCase } from '../../../core/application/CreatePool';

const router = Router();
const complianceRepo = new PrismaComplianceRepository();
const poolRepo = new PrismaPoolRepository();
const createPool = new CreatePoolUseCase(poolRepo, complianceRepo);

// POST /pools
router.post('/', async (req: Request, res: Response) => {
  try {
    const { year, members } = req.body;
    if (!year || !members?.length) return res.status(400).json({ error: 'year and members required' });
    const pool = await createPool.execute({ year: parseInt(year), members });
    res.status(201).json(pool);
  } catch (err: unknown) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// GET /pools
router.get('/', async (_req: Request, res: Response) => {
  try {
    const pools = await poolRepo.findAll();
    res.json(pools);
  } catch (err: unknown) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
