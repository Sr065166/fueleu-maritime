import { IComplianceRepository, IBankRepository, IPoolRepository } from '../../../core/ports/repositories';
import { ComplianceBalance, BankEntry, Pool, PoolMember } from '../../../core/domain/entities';
import prisma from '../../../infrastructure/db/prismaClient';

export class PrismaComplianceRepository implements IComplianceRepository {
  async findByShipAndYear(shipId: string, year: number): Promise<ComplianceBalance | null> {
    const row = await prisma.shipCompliance.findFirst({ where: { shipId, year } });
    if (!row) return null;
    return { shipId: row.shipId, year: row.year, cbGco2eq: row.cbGco2eq, surplus: row.cbGco2eq > 0 };
  }

  async save(compliance: ComplianceBalance): Promise<ComplianceBalance> {
    const existing = await prisma.shipCompliance.findFirst({
      where: { shipId: compliance.shipId, year: compliance.year }
    });

    if (existing) {
      const row = await prisma.shipCompliance.update({
        where: { id: existing.id },
        data: { cbGco2eq: compliance.cbGco2eq }
      });
      return { shipId: row.shipId, year: row.year, cbGco2eq: row.cbGco2eq, surplus: row.cbGco2eq > 0 };
    }

    const row = await prisma.shipCompliance.create({
      data: { shipId: compliance.shipId, year: compliance.year, cbGco2eq: compliance.cbGco2eq }
    });
    return { shipId: row.shipId, year: row.year, cbGco2eq: row.cbGco2eq, surplus: row.cbGco2eq > 0 };
  }
}

export class PrismaBankRepository implements IBankRepository {
  async findByShipAndYear(shipId: string, year: number): Promise<BankEntry[]> {
    const rows = await prisma.bankEntry.findMany({ where: { shipId, year } });
    return rows.map(r => ({ id: r.id, shipId: r.shipId, year: r.year, amountGco2eq: r.amountGco2eq }));
  }

  async getTotalBanked(shipId: string, year: number): Promise<number> {
    const result = await prisma.bankEntry.aggregate({
      where: { shipId, year },
      _sum: { amountGco2eq: true }
    });
    return result._sum.amountGco2eq ?? 0;
  }

  async save(entry: BankEntry): Promise<BankEntry> {
    const row = await prisma.bankEntry.create({
      data: { shipId: entry.shipId, year: entry.year, amountGco2eq: entry.amountGco2eq }
    });
    return { id: row.id, shipId: row.shipId, year: row.year, amountGco2eq: row.amountGco2eq };
  }

  async deduct(shipId: string, year: number, amount: number): Promise<void> {
    const entries = await prisma.bankEntry.findMany({ where: { shipId, year }, orderBy: { createdAt: 'asc' } });
    let remaining = amount;
    for (const entry of entries) {
      if (remaining <= 0) break;
      if (entry.amountGco2eq <= remaining) {
        remaining -= entry.amountGco2eq;
        await prisma.bankEntry.delete({ where: { id: entry.id } });
      } else {
        await prisma.bankEntry.update({ where: { id: entry.id }, data: { amountGco2eq: entry.amountGco2eq - remaining } });
        remaining = 0;
      }
    }
  }
}

export class PrismaPoolRepository implements IPoolRepository {
  async create(year: number, members: PoolMember[]): Promise<Pool> {
    const pool = await prisma.pool.create({
      data: {
        year,
        members: {
          create: members.map(m => ({
            shipId: m.shipId,
            cbBefore: m.cbBefore,
            cbAfter: m.cbAfter,
          }))
        }
      },
      include: { members: true }
    });

    return {
      id: pool.id,
      year: pool.year,
      members: pool.members.map(m => ({
        shipId: m.shipId,
        cbBefore: m.cbBefore,
        cbAfter: m.cbAfter,
      }))
    };
  }

  async findAll(): Promise<Pool[]> {
    const pools = await prisma.pool.findMany({ include: { members: true } });
    return pools.map(p => ({
      id: p.id,
      year: p.year,
      members: p.members.map(m => ({
        shipId: m.shipId,
        cbBefore: m.cbBefore,
        cbAfter: m.cbAfter,
      }))
    }));
  }
}
