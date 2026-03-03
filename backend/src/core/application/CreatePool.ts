import { IPoolRepository, IComplianceRepository } from '../ports/repositories';
import { Pool, PoolMember } from '../domain/entities';

interface PoolInput {
  year: number;
  members: { shipId: string; cbBefore: number }[];
}

export class CreatePoolUseCase {
  constructor(
    private poolRepo: IPoolRepository,
    private complianceRepo: IComplianceRepository
  ) {}

  async execute(input: PoolInput): Promise<Pool> {
    const { year, members } = input;

    // Validate sum >= 0
    const totalCB = members.reduce((sum, m) => sum + m.cbBefore, 0);
    if (totalCB < 0) throw new Error('Pool invalid: sum of compliance balances must be >= 0');

    // Greedy allocation: sort desc by CB, transfer surplus to deficits
    const sorted = [...members].sort((a, b) => b.cbBefore - a.cbBefore);
    const working = sorted.map(m => ({ ...m, cbAfter: m.cbBefore }));

    let surplusIdx = 0;
    let deficitIdx = working.length - 1;

    while (surplusIdx < deficitIdx) {
      const surplus = working[surplusIdx];
      const deficit = working[deficitIdx];

      if (surplus.cbAfter <= 0) { surplusIdx++; continue; }
      if (deficit.cbAfter >= 0) { deficitIdx--; continue; }

      const transfer = Math.min(surplus.cbAfter, Math.abs(deficit.cbAfter));
      surplus.cbAfter -= transfer;
      deficit.cbAfter += transfer;

      if (deficit.cbAfter >= 0) deficitIdx--;
      if (surplus.cbAfter <= 0) surplusIdx++;
    }

    // Validate constraints
    for (const m of working) {
      const original = members.find(x => x.shipId === m.shipId)!;
      if (original.cbBefore < 0 && m.cbAfter < original.cbBefore) {
        throw new Error(`Deficit ship ${m.shipId} cannot exit worse than it entered`);
      }
      if (original.cbBefore > 0 && m.cbAfter < 0) {
        throw new Error(`Surplus ship ${m.shipId} cannot exit with negative balance`);
      }
    }

    const poolMembers: PoolMember[] = working.map(m => ({
      shipId: m.shipId,
      cbBefore: m.cbBefore,
      cbAfter: m.cbAfter,
    }));

    return this.poolRepo.create(year, poolMembers);
  }
}
