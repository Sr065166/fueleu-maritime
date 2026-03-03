import React, { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine, ResponsiveContainer } from 'recharts';
import { ApiClient } from './adapters/infrastructure/apiClient';
import { Route, ComparisonResult, ComplianceBalance, BankingResult, Pool } from './core/domain/types';
import { TARGET_GHG_INTENSITY } from './shared/constants';

// ─── Types ──────────────────────────────────────────────────────────────────
type Tab = 'routes' | 'compare' | 'banking' | 'pooling';

// ─── Utility ─────────────────────────────────────────────────────────────────
const fmt = (n: number, dec = 2) => n?.toFixed(dec) ?? '—';
const fmtCB = (n: number) => {
  const abs = Math.abs(n);
  const suffix = abs >= 1e9 ? `${(abs / 1e9).toFixed(2)}B` : abs >= 1e6 ? `${(abs / 1e6).toFixed(2)}M` : abs.toFixed(0);
  return `${n < 0 ? '-' : '+'}${suffix}`;
};

// ─── App ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('routes');

  const tabs: { id: Tab; label: string }[] = [
    { id: 'routes', label: '🗺 Routes' },
    { id: 'compare', label: '📊 Compare' },
    { id: 'banking', label: '🏦 Banking' },
    { id: 'pooling', label: '🤝 Pooling' },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-sans">
      {/* Header */}
      <header className="bg-gray-900 border-b border-blue-900 px-6 py-4 flex items-center gap-4">
        <div className="text-2xl">⚓</div>
        <div>
          <h1 className="text-xl font-bold text-blue-400">FuelEU Maritime</h1>
          <p className="text-xs text-gray-500">Compliance Dashboard — Regulation (EU) 2023/1805</p>
        </div>
        <div className="ml-auto text-xs text-gray-500 bg-gray-800 px-3 py-1 rounded-full">
          Target: <span className="text-green-400 font-mono">{TARGET_GHG_INTENSITY} gCO₂e/MJ</span>
        </div>
      </header>

      {/* Tabs */}
      <nav className="bg-gray-900 border-b border-gray-800 px-6 flex gap-1">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 ${
              activeTab === t.id
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* Content */}
      <main className="p-6 max-w-7xl mx-auto">
        {activeTab === 'routes' && <RoutesTab />}
        {activeTab === 'compare' && <CompareTab />}
        {activeTab === 'banking' && <BankingTab />}
        {activeTab === 'pooling' && <PoolingTab />}
      </main>
    </div>
  );
}

// ─── Routes Tab ───────────────────────────────────────────────────────────────
function RoutesTab() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ vesselType: '', fuelType: '', year: '' });
  const [baselineMsg, setBaselineMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const f = {
        vesselType: filters.vesselType || undefined,
        fuelType: filters.fuelType || undefined,
        year: filters.year ? parseInt(filters.year) : undefined,
      };
      const data = await ApiClient.getRoutes(f);
      setRoutes(data);
    } catch {
      setError('Failed to load routes. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const handleSetBaseline = async (routeId: string) => {
    try {
      await ApiClient.setBaseline(routeId);
      setBaselineMsg(`✅ ${routeId} set as baseline`);
      load();
      setTimeout(() => setBaselineMsg(''), 3000);
    } catch {
      setBaselineMsg('❌ Failed to set baseline');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">Route Registry</h2>
        {baselineMsg && (
          <span className="text-sm bg-gray-800 px-3 py-1 rounded-full text-green-400">{baselineMsg}</span>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-4">
        {[
          { label: 'Vessel Type', key: 'vesselType', opts: ['', 'Container', 'BulkCarrier', 'Tanker', 'RoRo'] },
          { label: 'Fuel Type', key: 'fuelType', opts: ['', 'HFO', 'LNG', 'MGO'] },
          { label: 'Year', key: 'year', opts: ['', '2024', '2025'] },
        ].map(f => (
          <select
            key={f.key}
            value={filters[f.key as keyof typeof filters]}
            onChange={e => setFilters(prev => ({ ...prev, [f.key]: e.target.value }))}
            className="bg-gray-800 border border-gray-700 text-sm text-gray-200 rounded px-3 py-2"
          >
            {f.opts.map(o => <option key={o} value={o}>{o || `All ${f.label}s`}</option>)}
          </select>
        ))}
        <button onClick={load} className="px-4 py-2 bg-blue-700 hover:bg-blue-600 text-sm rounded">
          Refresh
        </button>
      </div>

      {error && <div className="text-red-400 bg-red-900/20 p-3 rounded mb-4 text-sm">{error}</div>}
      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading routes...</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-800">
          <table className="w-full text-sm">
            <thead className="bg-gray-800 text-gray-400">
              <tr>
                {['Route ID', 'Vessel Type', 'Fuel Type', 'Year', 'GHG Intensity', 'Fuel Cons. (t)', 'Distance (km)', 'Total Emissions (t)', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {routes.map((r, i) => (
                <tr key={r.routeId} className={`border-t border-gray-800 ${i % 2 === 0 ? 'bg-gray-900' : 'bg-gray-950'} hover:bg-gray-800 transition-colors`}>
                  <td className="px-4 py-3 font-mono text-blue-300">
                    {r.routeId}
                    {r.isBaseline && <span className="ml-2 text-xs bg-yellow-900 text-yellow-300 px-2 py-0.5 rounded-full">BASELINE</span>}
                  </td>
                  <td className="px-4 py-3">{r.vesselType}</td>
                  <td className="px-4 py-3">{r.fuelType}</td>
                  <td className="px-4 py-3">{r.year}</td>
                  <td className={`px-4 py-3 font-mono font-semibold ${r.ghgIntensity <= TARGET_GHG_INTENSITY ? 'text-green-400' : 'text-red-400'}`}>
                    {fmt(r.ghgIntensity)}
                  </td>
                  <td className="px-4 py-3 font-mono">{r.fuelConsumption.toLocaleString()}</td>
                  <td className="px-4 py-3 font-mono">{r.distance.toLocaleString()}</td>
                  <td className="px-4 py-3 font-mono">{r.totalEmissions.toLocaleString()}</td>
                  <td className="px-4 py-3">
                    {!r.isBaseline && (
                      <button
                        onClick={() => handleSetBaseline(r.routeId)}
                        className="text-xs px-3 py-1 bg-yellow-800 hover:bg-yellow-700 text-yellow-200 rounded"
                      >
                        Set Baseline
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Compare Tab ──────────────────────────────────────────────────────────────
function CompareTab() {
  const [results, setResults] = useState<ComparisonResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    ApiClient.getComparison()
      .then(setResults)
      .catch(() => setError('Failed to load comparison. Ensure a baseline is set.'))
      .finally(() => setLoading(false));
  }, []);

  const chartData = results.map(r => ({
    name: r.routeId,
    'GHG Intensity': r.comparisonGhg,
    Baseline: r.baselineGhg,
  }));

  return (
    <div>
      <h2 className="text-lg font-semibold text-white mb-4">Route Comparison vs Baseline</h2>
      <div className="text-sm text-gray-400 mb-4 bg-gray-900 px-4 py-2 rounded border border-gray-800">
        Target: <span className="text-green-400 font-mono">{TARGET_GHG_INTENSITY} gCO₂e/MJ</span>
        <span className="ml-4">Formula: <span className="font-mono text-gray-300">% diff = ((comparison / baseline) − 1) × 100</span></span>
      </div>

      {error && <div className="text-red-400 bg-red-900/20 p-3 rounded mb-4 text-sm">{error}</div>}
      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading comparison...</div>
      ) : (
        <>
          {/* Chart */}
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-6">
            <h3 className="text-sm text-gray-400 mb-3">GHG Intensity Comparison (gCO₂e/MJ)</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" stroke="#9CA3AF" tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                <YAxis domain={[85, 96]} stroke="#9CA3AF" tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px' }} />
                <Legend />
                <ReferenceLine y={TARGET_GHG_INTENSITY} stroke="#10B981" strokeDasharray="5 5" label={{ value: 'Target', fill: '#10B981', fontSize: 11 }} />
                <Bar dataKey="GHG Intensity" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Baseline" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-lg border border-gray-800">
            <table className="w-full text-sm">
              <thead className="bg-gray-800 text-gray-400">
                <tr>
                  {['Route ID', 'Baseline GHG', 'Comparison GHG', '% Difference', 'Compliant'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={r.routeId} className={`border-t border-gray-800 ${i % 2 === 0 ? 'bg-gray-900' : 'bg-gray-950'} hover:bg-gray-800`}>
                    <td className="px-4 py-3 font-mono text-blue-300">{r.routeId}</td>
                    <td className="px-4 py-3 font-mono">{fmt(r.baselineGhg)}</td>
                    <td className={`px-4 py-3 font-mono font-semibold ${r.comparisonGhg <= TARGET_GHG_INTENSITY ? 'text-green-400' : 'text-red-400'}`}>
                      {fmt(r.comparisonGhg)}
                    </td>
                    <td className={`px-4 py-3 font-mono ${r.percentDiff < 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {r.percentDiff > 0 ? '+' : ''}{fmt(r.percentDiff)}%
                    </td>
                    <td className="px-4 py-3 text-xl">{r.compliant ? '✅' : '❌'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Banking Tab ──────────────────────────────────────────────────────────────
function BankingTab() {
  const [shipId, setShipId] = useState('R002');
  const [year, setYear] = useState('2024');
  const [amount, setAmount] = useState('');
  const [cb, setCb] = useState<ComplianceBalance | null>(null);
  const [result, setResult] = useState<BankingResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchCB = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await ApiClient.getCB(shipId, parseInt(year));
      setCb(data);
      setResult(null);
    } catch (e: unknown) {
      setError((e as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to fetch CB');
    } finally {
      setLoading(false);
    }
  };

  const handleBank = async () => {
    if (!amount) return;
    setError('');
    try {
      const r = await ApiClient.bankSurplus(shipId, parseInt(year), parseFloat(amount));
      setResult(r);
      fetchCB();
    } catch (e: unknown) {
      setError((e as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Banking failed');
    }
  };

  const handleApply = async () => {
    if (!amount) return;
    setError('');
    try {
      const r = await ApiClient.applyBanked(shipId, parseInt(year), parseFloat(amount));
      setResult(r);
      fetchCB();
    } catch (e: unknown) {
      setError((e as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Apply failed');
    }
  };

  return (
    <div>
      <h2 className="text-lg font-semibold text-white mb-2">Banking — Article 20</h2>
      <p className="text-gray-500 text-sm mb-6">Bank positive compliance balance or apply banked surplus to offset a deficit.</p>

      {/* Controls */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 mb-6">
        <div className="flex flex-wrap gap-3 mb-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Ship ID</label>
            <select value={shipId} onChange={e => setShipId(e.target.value)}
              className="bg-gray-800 border border-gray-700 text-sm text-gray-200 rounded px-3 py-2">
              {['R001','R002','R003','R004','R005'].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Year</label>
            <select value={year} onChange={e => setYear(e.target.value)}
              className="bg-gray-800 border border-gray-700 text-sm text-gray-200 rounded px-3 py-2">
              <option>2024</option>
              <option>2025</option>
            </select>
          </div>
          <div className="flex items-end">
            <button onClick={fetchCB} className="px-4 py-2 bg-blue-700 hover:bg-blue-600 text-sm rounded">
              Fetch CB
            </button>
          </div>
        </div>

        {/* KPIs */}
        {cb && (
          <div className="grid grid-cols-3 gap-4 mb-4">
            {[
              { label: 'Ship ID', value: cb.shipId, color: 'text-blue-300' },
              { label: 'Year', value: cb.year, color: 'text-gray-200' },
              { label: 'Compliance Balance', value: fmtCB(cb.cbGco2eq), color: cb.surplus ? 'text-green-400' : 'text-red-400' },
            ].map(k => (
              <div key={k.label} className="bg-gray-800 rounded p-3">
                <div className="text-xs text-gray-500 mb-1">{k.label}</div>
                <div className={`text-lg font-bold font-mono ${k.color}`}>{k.value}</div>
              </div>
            ))}
          </div>
        )}

        {/* Amount + Actions */}
        <div className="flex gap-3 items-end">
          <div className="flex-1">
            <label className="block text-xs text-gray-500 mb-1">Amount (gCO₂eq)</label>
            <input
              type="number"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="e.g. 10000000"
              className="w-full bg-gray-800 border border-gray-700 text-sm text-gray-200 rounded px-3 py-2"
            />
          </div>
          <button
            onClick={handleBank}
            disabled={!cb || !cb.surplus || !amount || loading}
            className="px-4 py-2 bg-green-700 hover:bg-green-600 disabled:opacity-40 disabled:cursor-not-allowed text-sm rounded font-medium"
          >
            🏦 Bank Surplus
          </button>
          <button
            onClick={handleApply}
            disabled={!amount || loading}
            className="px-4 py-2 bg-purple-700 hover:bg-purple-600 disabled:opacity-40 disabled:cursor-not-allowed text-sm rounded font-medium"
          >
            ✅ Apply Banked
          </button>
        </div>
      </div>

      {error && <div className="text-red-400 bg-red-900/20 p-3 rounded mb-4 text-sm">❌ {error}</div>}

      {/* Result KPIs */}
      {result && (
        <div className="bg-gray-900 border border-green-900 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-green-400 mb-3">Transaction Result</h3>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'CB Before', value: fmtCB(result.cb_before) },
              { label: result.banked !== undefined ? 'Banked' : 'Applied', value: fmtCB(result.banked ?? result.applied ?? 0) },
              { label: 'CB After', value: fmtCB(result.cb_after), highlight: true },
            ].map(k => (
              <div key={k.label} className={`rounded p-3 ${k.highlight ? 'bg-green-900/30 border border-green-800' : 'bg-gray-800'}`}>
                <div className="text-xs text-gray-500 mb-1">{k.label}</div>
                <div className={`text-lg font-bold font-mono ${k.highlight ? 'text-green-400' : 'text-gray-200'}`}>{k.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Pooling Tab ──────────────────────────────────────────────────────────────
function PoolingTab() {
  const SHIPS = ['R001', 'R002', 'R003', 'R004', 'R005'];
  const SEED_CBS: Record<string, number> = {
    R001: -6970000, R002: 27144000, R003: -86955000, R004: 6929800, R005: -47029500,
  };

  const [year, setYear] = useState('2024');
  const [members, setMembers] = useState<{ shipId: string; cbBefore: number; selected: boolean }[]>(
    SHIPS.map(s => ({ shipId: s, cbBefore: SEED_CBS[s], selected: false }))
  );
  const [result, setResult] = useState<{ shipId: string; cbBefore: number; cbAfter: number }[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selected = members.filter(m => m.selected);
  const poolSum = selected.reduce((sum, m) => sum + m.cbBefore, 0);
  const isValid = selected.length >= 2 && poolSum >= 0;

  const toggle = (shipId: string) => {
    setMembers(prev => prev.map(m => m.shipId === shipId ? { ...m, selected: !m.selected } : m));
    setResult([]);
    setError('');
    setSuccess('');
  };

  const handleCreatePool = async () => {
    setError('');
    setSuccess('');
    try {
      const pool = await ApiClient.createPool(
        parseInt(year),
        selected.map(m => ({ shipId: m.shipId, cbBefore: m.cbBefore }))
      );
      setResult(pool.members);
      setSuccess(`Pool created with ${pool.members.length} members`);
    } catch (e: unknown) {
      setError((e as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Pool creation failed');
    }
  };

  return (
    <div>
      <h2 className="text-lg font-semibold text-white mb-2">Pooling — Article 21</h2>
      <p className="text-gray-500 text-sm mb-6">Group ships into compliance pools. Pool sum must be ≥ 0. Surplus offsets deficits via greedy allocation.</p>

      <div className="grid grid-cols-2 gap-6">
        {/* Left: Member selection */}
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-300">Select Pool Members</h3>
            <select value={year} onChange={e => setYear(e.target.value)}
              className="bg-gray-800 border border-gray-700 text-xs text-gray-200 rounded px-2 py-1">
              <option>2024</option>
              <option>2025</option>
            </select>
          </div>

          {members.map(m => (
            <div
              key={m.shipId}
              onClick={() => toggle(m.shipId)}
              className={`flex items-center justify-between p-3 rounded mb-2 cursor-pointer border transition-colors ${
                m.selected ? 'bg-blue-900/30 border-blue-600' : 'bg-gray-800 border-gray-700 hover:border-gray-600'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${m.selected ? 'border-blue-500 bg-blue-500' : 'border-gray-600'}`}>
                  {m.selected && <span className="text-white text-xs">✓</span>}
                </div>
                <span className="font-mono text-sm text-blue-300">{m.shipId}</span>
              </div>
              <span className={`font-mono text-sm font-semibold ${m.cbBefore >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {fmtCB(m.cbBefore)}
              </span>
            </div>
          ))}

          {/* Pool Sum Indicator */}
          <div className={`mt-4 p-3 rounded border ${isValid ? 'border-green-700 bg-green-900/20' : 'border-red-700 bg-red-900/20'}`}>
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-400">Pool Sum ({selected.length} ships)</span>
              <span className={`font-mono font-bold ${isValid ? 'text-green-400' : 'text-red-400'}`}>
                {fmtCB(poolSum)} {isValid ? '✅' : '❌'}
              </span>
            </div>
            {!isValid && selected.length >= 2 && (
              <p className="text-xs text-red-400 mt-1">Pool sum must be ≥ 0</p>
            )}
            {selected.length < 2 && (
              <p className="text-xs text-gray-500 mt-1">Select at least 2 ships</p>
            )}
          </div>

          <button
            onClick={handleCreatePool}
            disabled={!isValid}
            className="mt-4 w-full px-4 py-2 bg-blue-700 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-sm rounded font-medium"
          >
            🤝 Create Pool
          </button>
        </div>

        {/* Right: Results */}
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Allocation Result</h3>

          {error && <div className="text-red-400 bg-red-900/20 p-3 rounded mb-3 text-sm">❌ {error}</div>}
          {success && <div className="text-green-400 bg-green-900/20 p-3 rounded mb-3 text-sm">✅ {success}</div>}

          {result.length === 0 ? (
            <div className="text-center py-12 text-gray-600">
              <div className="text-4xl mb-3">🤝</div>
              <p className="text-sm">Create a pool to see allocation results</p>
            </div>
          ) : (
            <div>
              {result.map(m => {
                const improved = m.cbAfter > m.cbBefore;
                return (
                  <div key={m.shipId} className="bg-gray-800 rounded p-4 mb-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-blue-300 font-semibold">{m.shipId}</span>
                      {m.cbAfter >= 0 ? (
                        <span className="text-xs bg-green-900 text-green-300 px-2 py-0.5 rounded-full">Compliant</span>
                      ) : (
                        <span className="text-xs bg-red-900 text-red-300 px-2 py-0.5 rounded-full">Deficit</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <div>
                        <div className="text-xs text-gray-500">Before</div>
                        <div className={`font-mono font-semibold ${m.cbBefore >= 0 ? 'text-green-400' : 'text-red-400'}`}>{fmtCB(m.cbBefore)}</div>
                      </div>
                      <div className="text-gray-600 text-lg">→</div>
                      <div>
                        <div className="text-xs text-gray-500">After</div>
                        <div className={`font-mono font-semibold ${m.cbAfter >= 0 ? 'text-green-400' : 'text-red-400'}`}>{fmtCB(m.cbAfter)}</div>
                      </div>
                      {improved && <div className="ml-auto text-green-400 text-sm">▲ improved</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
