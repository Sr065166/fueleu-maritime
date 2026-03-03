import { Router, Request, Response } from 'express';
import { PrismaRouteRepository } from '../../outbound/postgres/PrismaRouteRepository';
import { PrismaComplianceRepository, PrismaBankRepository } from '../../outbound/postgres/OtherRepositories';
import { ComputeCBUseCase } from '../../../core/application/ComputeCB';

const router = Router();
const routeRepo = new PrismaRouteRepository();
const complianceRepo = new PrismaComplianceRepository();
const bankRepo = new PrismaBankRepository();
const computeCB = new ComputeCBUseCase(routeRepo, complianceRepo);

// GET /compliance/cb?shipId=&year=
router.get('/cb', async (req: Request, res: Response) => {
  try {
    const { shipId, year } = req.query;
    if (!shipId || !year) return res.status(400).json({ error: 'shipId and year required' });
    const result = await computeCB.execute(shipId as string, parseInt(year as string));
    res.json(result);
  } catch (err: unknown) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// GET /compliance/adjusted-cb?shipId=&year=
router.get('/adjusted-cb', async (req: Request, res: Response) => {
  try {
    const { shipId, year } = req.query;
    if (!shipId || !year) return res.status(400).json({ error: 'shipId and year required' });
    const banked = await bankRepo.getTotalBanked(shipId as string, parseInt(year as string));
    const result = await computeCB.getAdjusted(shipId as string, parseInt(year as string), banked);
    res.json(result);
  } catch (err: unknown) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
