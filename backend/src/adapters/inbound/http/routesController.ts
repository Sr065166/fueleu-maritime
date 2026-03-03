import { Router, Request, Response } from 'express';
import { PrismaRouteRepository } from '../../outbound/postgres/PrismaRouteRepository';
import { ComputeComparisonUseCase } from '../../../core/application/ComputeComparison';

const router = Router();
const routeRepo = new PrismaRouteRepository();
const computeComparison = new ComputeComparisonUseCase(routeRepo);

// GET /routes
router.get('/', async (req: Request, res: Response) => {
  try {
    const { vesselType, fuelType, year } = req.query;
    const routes = await routeRepo.findAll({
      vesselType: vesselType as string,
      fuelType: fuelType as string,
      year: year ? parseInt(year as string) : undefined,
    });
    res.json(routes);
  } catch (err: unknown) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// GET /routes/comparison
router.get('/comparison', async (_req: Request, res: Response) => {
  try {
    const results = await computeComparison.execute();
    res.json(results);
  } catch (err: unknown) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// POST /routes/:id/baseline
router.post('/:id/baseline', async (req: Request, res: Response) => {
  try {
    const route = await routeRepo.setBaseline(req.params.id);
    res.json(route);
  } catch (err: unknown) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
