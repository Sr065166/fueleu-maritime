import { IRouteRepository } from '../../core/ports/repositories';
import { Route } from '../../core/domain/entities';
import prisma from '../../../infrastructure/db/prismaClient';

export class PrismaRouteRepository implements IRouteRepository {
  async findAll(filters?: { vesselType?: string; fuelType?: string; year?: number }): Promise<Route[]> {
    const where: Record<string, unknown> = {};
    if (filters?.vesselType) where.vesselType = filters.vesselType;
    if (filters?.fuelType) where.fuelType = filters.fuelType;
    if (filters?.year) where.year = filters.year;

    const rows = await prisma.route.findMany({ where });
    return rows.map(this.toEntity);
  }

  async findById(routeId: string): Promise<Route | null> {
    const row = await prisma.route.findUnique({ where: { routeId } });
    return row ? this.toEntity(row) : null;
  }

  async findBaseline(): Promise<Route | null> {
    const row = await prisma.route.findFirst({ where: { isBaseline: true } });
    return row ? this.toEntity(row) : null;
  }

  async setBaseline(routeId: string): Promise<Route> {
    await prisma.route.updateMany({ where: {}, data: { isBaseline: false } });
    const row = await prisma.route.update({ where: { routeId }, data: { isBaseline: true } });
    return this.toEntity(row);
  }

  async getComparison(): Promise<{ baseline: Route; others: Route[] }> {
    const baseline = await this.findBaseline();
    if (!baseline) throw new Error('No baseline route set');
    const others = await prisma.route.findMany({ where: { isBaseline: false } });
    return { baseline, others: others.map(this.toEntity) };
  }

  private toEntity(row: {
    id: number; routeId: string; vesselType: string; fuelType: string;
    year: number; ghgIntensity: number; fuelConsumption: number;
    distance: number; totalEmissions: number; isBaseline: boolean;
  }): Route {
    return {
      id: row.id,
      routeId: row.routeId,
      vesselType: row.vesselType,
      fuelType: row.fuelType,
      year: row.year,
      ghgIntensity: row.ghgIntensity,
      fuelConsumption: row.fuelConsumption,
      distance: row.distance,
      totalEmissions: row.totalEmissions,
      isBaseline: row.isBaseline,
    };
  }
}
