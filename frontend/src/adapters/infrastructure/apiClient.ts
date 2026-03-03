import axios from 'axios';
import { API_BASE } from '../../shared/constants';
import { Route, ComparisonResult, ComplianceBalance, BankingResult, Pool } from '../../core/domain/types';

const api = axios.create({ baseURL: API_BASE });

export const ApiClient = {
  // Routes
  getRoutes: (filters?: { vesselType?: string; fuelType?: string; year?: number }) =>
    api.get<Route[]>('/routes', { params: filters }).then(r => r.data),

  setBaseline: (routeId: string) =>
    api.post<Route>(`/routes/${routeId}/baseline`).then(r => r.data),

  getComparison: () =>
    api.get<ComparisonResult[]>('/routes/comparison').then(r => r.data),

  // Compliance
  getCB: (shipId: string, year: number) =>
    api.get<ComplianceBalance>('/compliance/cb', { params: { shipId, year } }).then(r => r.data),

  getAdjustedCB: (shipId: string, year: number) =>
    api.get<ComplianceBalance>('/compliance/adjusted-cb', { params: { shipId, year } }).then(r => r.data),

  // Banking
  bankSurplus: (shipId: string, year: number, amount: number) =>
    api.post<BankingResult>('/banking/bank', { shipId, year, amount }).then(r => r.data),

  applyBanked: (shipId: string, year: number, amount: number) =>
    api.post<BankingResult>('/banking/apply', { shipId, year, amount }).then(r => r.data),

  getBankingRecords: (shipId: string, year: number) =>
    api.get('/banking/records', { params: { shipId, year } }).then(r => r.data),

  // Pools
  createPool: (year: number, members: { shipId: string; cbBefore: number }[]) =>
    api.post<Pool>('/pools', { year, members }).then(r => r.data),

  getPools: () =>
    api.get<Pool[]>('/pools').then(r => r.data),
};
