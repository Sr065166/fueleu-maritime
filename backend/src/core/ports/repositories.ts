import { Route, ComplianceBalance, BankEntry, Pool, PoolMember } from '../domain/entities';

export interface IRouteRepository {
  findAll(filters?: { vesselType?: string; fuelType?: string; year?: number }): Promise<Route[]>;
  findById(routeId: string): Promise<Route | null>;
  findBaseline(): Promise<Route | null>;
  setBaseline(routeId: string): Promise<Route>;
  getComparison(): Promise<{ baseline: Route; others: Route[] }>;
}

export interface IComplianceRepository {
  findByShipAndYear(shipId: string, year: number): Promise<ComplianceBalance | null>;
  save(compliance: ComplianceBalance): Promise<ComplianceBalance>;
}

export interface IBankRepository {
  findByShipAndYear(shipId: string, year: number): Promise<BankEntry[]>;
  getTotalBanked(shipId: string, year: number): Promise<number>;
  save(entry: BankEntry): Promise<BankEntry>;
  deduct(shipId: string, year: number, amount: number): Promise<void>;
}

export interface IPoolRepository {
  create(year: number, members: PoolMember[]): Promise<Pool>;
  findAll(): Promise<Pool[]>;
}
