import { IRouteRepository } from '../ports/repositories';
import { ComparisonResult } from '../domain/entities';
import { computePercentDiff, isCompliant } from '../../shared/formulas';

export class ComputeComparisonUseCase {
  constructor(private routeRepo: IRouteRepository) {}

  async execute(): Promise<ComparisonResult[]> {
    const { baseline, others } = await this.routeRepo.getComparison();

    return others.map((route) => ({
      routeId: route.routeId,
      baselineGhg: baseline.ghgIntensity,
      comparisonGhg: route.ghgIntensity,
      percentDiff: computePercentDiff(baseline.ghgIntensity, route.ghgIntensity),
      compliant: isCompliant(route.ghgIntensity),
    }));
  }
}
