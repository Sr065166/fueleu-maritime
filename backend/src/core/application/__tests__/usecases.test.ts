import { computeComplianceBalance, computePercentDiff, isCompliant, TARGET_GHG_INTENSITY } from '../../../shared/formulas';
import { BankSurplusUseCase, ApplyBankedUseCase } from '../Banking';
import { CreatePoolUseCase } from '../CreatePool';
import { ComplianceBalance, BankEntry, Pool, PoolMember } from '../../domain/entities';
import { IComplianceRepository, IBankRepository, IPoolRepository } from '../../ports/repositories';

// ─── Formula Tests ───────────────────────────────────────────────────────────

describe('computeComplianceBalance', () => {
  it('returns positive CB when actual < target (surplus)', () => {
    const cb = computeComplianceBalance(88.0, 4800);
    expect(cb).toBeGreaterThan(0);
    expect(cb).toBeCloseTo((TARGET_GHG_INTENSITY - 88.0) * 4800 * 41000, 0);
  });

  it('returns negative CB when actual > target (deficit)', () => {
    const cb = computeComplianceBalance(93.5, 5100);
    expect(cb).toBeLessThan(0);
  });

  it('returns zero CB when actual equals target', () => {
    const cb = computeComplianceBalance(TARGET_GHG_INTENSITY, 5000);
    expect(cb).toBeCloseTo(0, 5);
  });
});

describe('computePercentDiff', () => {
  it('returns 0 when values are equal', () => {
    expect(computePercentDiff(91.0, 91.0)).toBeCloseTo(0, 5);
  });

  it('returns negative when comparison < baseline', () => {
    expect(computePercentDiff(91.0, 88.0)).toBeLessThan(0);
  });

  it('returns correct formula result', () => {
    const result = computePercentDiff(91.0, 88.0);
    expect(result).toBeCloseTo(((88.0 / 91.0) - 1) * 100, 5);
  });
});

describe('isCompliant', () => {
  it('returns true when intensity <= target', () => {
    expect(isCompliant(88.0)).toBe(true);
    expect(isCompliant(89.3368)).toBe(true);
  });

  it('returns false when intensity > target', () => {
    expect(isCompliant(91.0)).toBe(false);
    expect(isCompliant(93.5)).toBe(false);
  });
});

// ─── Mock Repositories ───────────────────────────────────────────────────────

const makeMockComplianceRepo = (cb: number): IComplianceRepository => {
  let stored = cb;
  return {
    findByShipAndYear: async (_shipId: string, _year: number): Promise<ComplianceBalance> => ({
      shipId: 'R002', year: 2024, cbGco2eq: stored, surplus: stored > 0
    }),
    save: async (c: ComplianceBalance): Promise<ComplianceBalance> => {
      stored = c.cbGco2eq;
      return { ...c, surplus: c.cbGco2eq > 0 };
    }
  };
};

const makeMockBankRepo = (initialBanked = 0): IBankRepository => {
  let banked = initialBanked;
  const entries: BankEntry[] = initialBanked > 0 ? [{ id: 1, shipId: 'R002', year: 2024, amountGco2eq: initialBanked }] : [];
  return {
    findByShipAndYear: async () => entries,
    getTotalBanked: async () => banked,
    save: async (e: BankEntry): Promise<BankEntry> => {
      banked += e.amountGco2eq;
      entries.push({ ...e, id: Date.now() });
      return e;
    },
    deduct: async (_shipId: string, _year: number, amount: number): Promise<void> => {
      banked = Math.max(0, banked - amount);
    }
  };
};

const makeMockPoolRepo = (): IPoolRepository => ({
  create: async (year: number, members: PoolMember[]): Promise<Pool> => ({
    id: 1, year, members
  }),
  findAll: async () => []
});

// ─── BankSurplus Tests ───────────────────────────────────────────────────────

describe('BankSurplusUseCase', () => {
  it('banks positive CB successfully', async () => {
    const complianceRepo = makeMockComplianceRepo(27144000);
    const bankRepo = makeMockBankRepo();
    const useCase = new BankSurplusUseCase(bankRepo, complianceRepo);

    const result = await useCase.execute('R002', 2024, 10000000);
    expect(result.cb_before).toBe(27144000);
    expect(result.banked).toBe(10000000);
    expect(result.cb_after).toBe(17144000);
  });

  it('throws when CB is negative', async () => {
    const complianceRepo = makeMockComplianceRepo(-6970000);
    const bankRepo = makeMockBankRepo();
    const useCase = new BankSurplusUseCase(bankRepo, complianceRepo);

    await expect(useCase.execute('R001', 2024, 1000)).rejects.toThrow('not positive');
  });

  it('throws when amount exceeds surplus', async () => {
    const complianceRepo = makeMockComplianceRepo(5000);
    const bankRepo = makeMockBankRepo();
    const useCase = new BankSurplusUseCase(bankRepo, complianceRepo);

    await expect(useCase.execute('R002', 2024, 9999999)).rejects.toThrow('exceeds');
  });
});

// ─── ApplyBanked Tests ───────────────────────────────────────────────────────

describe('ApplyBankedUseCase', () => {
  it('applies banked amount to deficit', async () => {
    const complianceRepo = makeMockComplianceRepo(-6970000);
    const bankRepo = makeMockBankRepo(10000000);
    const useCase = new ApplyBankedUseCase(bankRepo, complianceRepo);

    const result = await useCase.execute('R001', 2024, 5000000);
    expect(result.cb_before).toBe(-6970000);
    expect(result.applied).toBe(5000000);
    expect(result.cb_after).toBe(-1970000);
  });

  it('throws when applying more than banked', async () => {
    const complianceRepo = makeMockComplianceRepo(-6970000);
    const bankRepo = makeMockBankRepo(1000);
    const useCase = new ApplyBankedUseCase(bankRepo, complianceRepo);

    await expect(useCase.execute('R001', 2024, 9999999)).rejects.toThrow('Cannot apply');
  });
});

// ─── CreatePool Tests ─────────────────────────────────────────────────────────

describe('CreatePoolUseCase', () => {
  it('creates valid pool with greedy allocation', async () => {
    const complianceRepo = makeMockComplianceRepo(0);
    const poolRepo = makeMockPoolRepo();
    const useCase = new CreatePoolUseCase(poolRepo, complianceRepo);

    const result = await useCase.execute({
      year: 2024,
      members: [
        { shipId: 'R002', cbBefore: 27144000 },
        { shipId: 'R001', cbBefore: -6970000 },
      ]
    });

    const surplus = result.members.find(m => m.shipId === 'R002')!;
    const deficit = result.members.find(m => m.shipId === 'R001')!;
    expect(deficit.cbAfter).toBeGreaterThanOrEqual(0);
    expect(surplus.cbAfter).toBeGreaterThanOrEqual(0);
  });

  it('rejects pool with negative sum', async () => {
    const complianceRepo = makeMockComplianceRepo(0);
    const poolRepo = makeMockPoolRepo();
    const useCase = new CreatePoolUseCase(poolRepo, complianceRepo);

    await expect(useCase.execute({
      year: 2024,
      members: [
        { shipId: 'R001', cbBefore: -6970000 },
        { shipId: 'R003', cbBefore: -86955000 },
      ]
    })).rejects.toThrow('sum');
  });
});
