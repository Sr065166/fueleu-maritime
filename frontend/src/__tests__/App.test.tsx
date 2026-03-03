import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import App from '../App';
import { ApiClient } from '../adapters/infrastructure/apiClient';

// Mock the API client
jest.mock('../adapters/infrastructure/apiClient', () => ({
  ApiClient: {
    getRoutes: jest.fn(),
    setBaseline: jest.fn(),
    getComparison: jest.fn(),
    getCB: jest.fn(),
    getAdjustedCB: jest.fn(),
    bankSurplus: jest.fn(),
    applyBanked: jest.fn(),
    getBankingRecords: jest.fn(),
    createPool: jest.fn(),
    getPools: jest.fn(),
  }
}));

const mockRoutes = [
  { routeId: 'R001', vesselType: 'Container', fuelType: 'HFO', year: 2024, ghgIntensity: 91.0, fuelConsumption: 5000, distance: 12000, totalEmissions: 4500, isBaseline: true },
  { routeId: 'R002', vesselType: 'BulkCarrier', fuelType: 'LNG', year: 2024, ghgIntensity: 88.0, fuelConsumption: 4800, distance: 11500, totalEmissions: 4200, isBaseline: false },
];

const mockComparison = [
  { routeId: 'R002', baselineGhg: 91.0, comparisonGhg: 88.0, percentDiff: -3.3, compliant: true },
  { routeId: 'R003', baselineGhg: 91.0, comparisonGhg: 93.5, percentDiff: 2.75, compliant: false },
];

describe('App', () => {
  beforeEach(() => {
    (ApiClient.getRoutes as jest.Mock).mockResolvedValue(mockRoutes);
    (ApiClient.getComparison as jest.Mock).mockResolvedValue(mockComparison);
    (ApiClient.getCB as jest.Mock).mockResolvedValue({ shipId: 'R002', year: 2024, cbGco2eq: 27144000, surplus: true });
    (ApiClient.createPool as jest.Mock).mockResolvedValue({
      id: 1, year: 2024,
      members: [
        { shipId: 'R002', cbBefore: 27144000, cbAfter: 20174000 },
        { shipId: 'R001', cbBefore: -6970000, cbAfter: 0 },
      ]
    });
  });

  it('renders the header and tabs', () => {
    render(<App />);
    expect(screen.getByText('FuelEU Maritime')).toBeInTheDocument();
    expect(screen.getByText(/Routes/)).toBeInTheDocument();
    expect(screen.getByText(/Compare/)).toBeInTheDocument();
    expect(screen.getByText(/Banking/)).toBeInTheDocument();
    expect(screen.getByText(/Pooling/)).toBeInTheDocument();
  });

  it('shows routes table by default', async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText('R001')).toBeInTheDocument();
      expect(screen.getByText('R002')).toBeInTheDocument();
    });
  });

  it('shows BASELINE badge on baseline route', async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText('BASELINE')).toBeInTheDocument();
    });
  });

  it('switches to Compare tab', async () => {
    render(<App />);
    fireEvent.click(screen.getByText(/Compare/));
    await waitFor(() => {
      expect(screen.getByText('Route Comparison vs Baseline')).toBeInTheDocument();
    });
  });

  it('shows compliant/non-compliant in Compare tab', async () => {
    render(<App />);
    fireEvent.click(screen.getByText(/Compare/));
    await waitFor(() => {
      expect(screen.getByText('✅')).toBeInTheDocument();
      expect(screen.getByText('❌')).toBeInTheDocument();
    });
  });

  it('switches to Banking tab and shows controls', () => {
    render(<App />);
    fireEvent.click(screen.getByText(/Banking/));
    expect(screen.getByText('Banking — Article 20')).toBeInTheDocument();
    expect(screen.getByText('🏦 Bank Surplus')).toBeInTheDocument();
    expect(screen.getByText('✅ Apply Banked')).toBeInTheDocument();
  });

  it('Bank Surplus button disabled when no CB fetched', () => {
    render(<App />);
    fireEvent.click(screen.getByText(/Banking/));
    const bankBtn = screen.getByText('🏦 Bank Surplus');
    expect(bankBtn).toBeDisabled();
  });

  it('switches to Pooling tab', () => {
    render(<App />);
    fireEvent.click(screen.getByText(/Pooling/));
    expect(screen.getByText('Pooling — Article 21')).toBeInTheDocument();
    expect(screen.getByText('🤝 Create Pool')).toBeInTheDocument();
  });

  it('Create Pool disabled with fewer than 2 members', () => {
    render(<App />);
    fireEvent.click(screen.getByText(/Pooling/));
    const createBtn = screen.getByText('🤝 Create Pool');
    expect(createBtn).toBeDisabled();
  });
});
