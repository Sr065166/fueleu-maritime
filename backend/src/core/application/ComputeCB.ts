import { IRouteRepository, IComplianceRepository } from '../ports/repositories';
import { ComplianceBalance } from '../domain/entities';
import { computeComplianceBalance } from '../../shared/formulas';

export class ComputeCBUseCase {
  constructor(
    private routeRepo: IRouteRepository,
    private complianceRepo: IComplianceRepository
  ) {}

  async execute(shipId: string, year: number): Promise<ComplianceBalance> {
    const route = await this.routeRepo.findById(shipId);
    if (!route) throw new Error(`Route ${shipId} not found`);

    const cb = computeComplianceBalance(route.ghgIntensity, route.fuelConsumption);

    const compliance: ComplianceBalance = {
      shipId,
      year,
      cbGco2eq: cb,
      surplus: cb > 0,
    };

    return this.complianceRepo.save(compliance);
  }

  async getAdjusted(shipId: string, year: number, bankedAmount: number): Promise<ComplianceBalance> {
    const route = await this.routeRepo.findById(shipId);
    if (!route) throw new Error(`Route ${shipId} not found`);

    const cb = computeComplianceBalance(route.ghgIntensity, route.fuelConsumption);
    const adjusted = cb + bankedAmount;

    return {
      shipId,
      year,
      cbGco2eq: adjusted,
      surplus: adjusted > 0,
    };
  }
}
