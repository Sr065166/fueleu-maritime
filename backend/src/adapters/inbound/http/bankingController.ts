import { Router, Request, Response } from 'express';
import { PrismaComplianceRepository, PrismaBankRepository } from '../../outbound/postgres/OtherRepositories';
import { BankSurplusUseCase, ApplyBankedUseCase } from '../../../core/application/Banking';

const router = Router();
const complianceRepo = new PrismaComplianceRepository();
const bankRepo = new PrismaBankRepository();
const bankSurplus = new BankSurplusUseCase(bankRepo, complianceRepo);
const applyBanked = new ApplyBankedUseCase(bankRepo, complianceRepo);

// GET /banking/records?shipId=&year=
router.get('/records', async (req: Request, res: Response) => {
  try {
    const { shipId, year } = req.query;
    if (!shipId || !year) return res.status(400).json({ error: 'shipId and year required' });
    const records = await bankRepo.findByShipAndYear(shipId as string, parseInt(year as string));
    const total = await bankRepo.getTotalBanked(shipId as string, parseInt(year as string));
    res.json({ records, totalBanked: total });
  } catch (err: unknown) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// POST /banking/bank
router.post('/bank', async (req: Request, res: Response) => {
  try {
    const { shipId, year, amount } = req.body;
    if (!shipId || !year || !amount) return res.status(400).json({ error: 'shipId, year, amount required' });
    const result = await bankSurplus.execute(shipId, parseInt(year), parseFloat(amount));
    res.json(result);
  } catch (err: unknown) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// POST /banking/apply
router.post('/apply', async (req: Request, res: Response) => {
  try {
    const { shipId, year, amount } = req.body;
    if (!shipId || !year || !amount) return res.status(400).json({ error: 'shipId, year, amount required' });
    const result = await applyBanked.execute(shipId, parseInt(year), parseFloat(amount));
    res.json(result);
  } catch (err: unknown) {
    res.status(400).json({ error: (err as Error).message });
  }
});

export default router;
