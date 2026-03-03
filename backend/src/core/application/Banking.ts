import { IBankRepository, IComplianceRepository } from '../ports/repositories';
import { BankEntry } from '../domain/entities';

export class BankSurplusUseCase {
  constructor(
    private bankRepo: IBankRepository,
    private complianceRepo: IComplianceRepository
  ) {}

  async execute(shipId: string, year: number, amount: number): Promise<{
    cb_before: number;
    banked: number;
    cb_after: number;
  }> {
    const compliance = await this.complianceRepo.findByShipAndYear(shipId, year);
    if (!compliance) throw new Error(`No compliance record for ship ${shipId} year ${year}`);
    if (compliance.cbGco2eq <= 0) throw new Error('Cannot bank: compliance balance is not positive');
    if (amount > compliance.cbGco2eq) throw new Error('Amount exceeds available surplus');

    const entry: BankEntry = { shipId, year, amountGco2eq: amount };
    await this.bankRepo.save(entry);

    const cb_after = compliance.cbGco2eq - amount;
    await this.complianceRepo.save({ ...compliance, cbGco2eq: cb_after });

    return { cb_before: compliance.cbGco2eq, banked: amount, cb_after };
  }
}

export class ApplyBankedUseCase {
  constructor(
    private bankRepo: IBankRepository,
    private complianceRepo: IComplianceRepository
  ) {}

  async execute(shipId: string, year: number, amount: number): Promise<{
    cb_before: number;
    applied: number;
    cb_after: number;
  }> {
    const compliance = await this.complianceRepo.findByShipAndYear(shipId, year);
    if (!compliance) throw new Error(`No compliance record for ship ${shipId} year ${year}`);

    const totalBanked = await this.bankRepo.getTotalBanked(shipId, year);
    if (amount > totalBanked) throw new Error(`Cannot apply ${amount}: only ${totalBanked} banked`);

    await this.bankRepo.deduct(shipId, year, amount);

    const cb_after = compliance.cbGco2eq + amount;
    await this.complianceRepo.save({ ...compliance, cbGco2eq: cb_after });

    return { cb_before: compliance.cbGco2eq, applied: amount, cb_after };
  }
}
