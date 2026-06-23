import React, { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Brain, RefreshCw, TrendingUp } from 'lucide-react';

export default function ForecastPage() {
  const [forecast, setForecast] = useState(null);
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [retraining, setRetraining] = useState(false);
  const [months, setMonths] = useState(6);

  const fetchForecast = async () => {
    setLoading(true);
    try {
      const [fRes, mRes] = await Promise.all([
        api.get(`/forecast/revenue?months=${months}`),
        api.get('/forecast/models'),
      ]);
      setForecast(fRes.data);
      setModels(mRes.data.models || []);
    } catch (err) {
      toast.error('ML service unavailable — ensure ml-service is running');
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchForecast(); }, [months]);

  const handleRetrain = async () => {
    setRetraining(true);
    try {
      await api.post('/forecast/retrain');
      toast.success('Model retraining started in background');
      setTimeout(fetchForecast, 5000);
    } catch { toast.error('Retrain failed'); }
    finally { setRetraining(false); }
  };

  // Merge historical + forecast for unified chart
  const chartData = (() => {
    if (!forecast) return [];
    const hist = (forecast.historical || []).map(h => ({ ds: h.ds, historical: h.y }));
    const pred = (forecast.forecast || []).map(p => ({
      ds: p.ds, forecast: p.yhat, lower: p.yhat_lower, upper: p.yhat_upper,
    }));
    const map = {};
    hist.forEach(h => { map[h.ds] = { ...map[h.ds], ...h }; });
    pred.forEach(p => { map[p.ds] = { ...map[p.ds], ...p }; });
    return Object.values(map).sort((a, b) => a.ds.localeCompare(b.ds));
  })();

  return (
    <div className="page-content fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>🧠 AI Forecasting</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>
            Ensemble ML predictions using Linear Regression, Random Forest, XGBoost & Prophet
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <select className="form-select" style={{ width: 120 }} value={months} onChange={e => setMonths(parseInt(e.target.value))}>
            <option value={3}>3 months</option>
            <option value={6}>6 months</option>
            <option value={12}>12 months</option>
          </select>
          <button className="btn btn-secondary" onClick={handleRetrain} disabled={retraining}>
            <RefreshCw size={13} /> {retraining ? 'Retraining...' : 'Retrain'}
          </button>
        </div>
      </div>

      {/* Model status cards */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 16 }}>
        {models.map(m => (
          <div key={m.name} className={`kpi-card ${m.status === 'ready' ? 'emerald' : 'amber'}`}>
            <div className={`kpi-icon ${m.status === 'ready' ? 'emerald' : 'amber'}`}><Brain size={18} /></div>
            <div className="kpi-label">{m.name}</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: m.status === 'ready' ? 'var(--accent-emerald)' : 'var(--accent-amber)', marginTop: 4 }}>
              {m.status === 'ready' ? '✓ Ready' : '⚠ Not trained'}
            </div>
            {m.trained_at && <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{new Date(m.trained_at).toLocaleDateString()}</div>}
          </div>
        ))}
      </div>

      {/* Forecast chart */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Revenue Forecast</div>
            <div className="card-subtitle">
              {forecast?.data_points} historical months · {months} months forecast
            </div>
          </div>
          <span className="badge badge-violet">Ensemble Model</span>
        </div>
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={chartData} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="predGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,45,69,0.8)" />
              <XAxis dataKey="ds" tick={{ fontSize: 10, fill: '#4a5568' }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#4a5568' }} tickLine={false} axisLine={false}
                tickFormatter={v => `$${(v/1000).toFixed(0)}K`} />
              <Tooltip
                contentStyle={{ background: '#0d1526', border: '1px solid #1e2d45', borderRadius: 8 }}
                formatter={(v, n) => [`$${Number(v).toLocaleString()}`, n === 'historical' ? 'Actual' : n === 'forecast' ? 'Forecast' : n]}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="historical" stroke="#3b82f6" strokeWidth={2} fill="url(#histGrad)" name="Historical" />
              <Area type="monotone" dataKey="forecast" stroke="#8b5cf6" strokeWidth={2} strokeDasharray="6 3" fill="url(#predGrad)" name="Forecast" />
              <Area type="monotone" dataKey="upper" stroke="#8b5cf620" strokeWidth={0} fill="#8b5cf610" name="Upper Bound" />
              <Area type="monotone" dataKey="lower" stroke="#8b5cf620" strokeWidth={0} fill="#00000000" name="Lower Bound" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Forecast table */}
      {forecast?.forecast && (
        <div className="card">
          <div className="card-header"><div className="card-title">Detailed Forecast</div></div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Month</th><th>Predicted Revenue</th><th>Lower Bound</th><th>Upper Bound</th><th>Models Used</th></tr>
              </thead>
              <tbody>
                {forecast.forecast.map((f, i) => (
                  <tr key={i}>
                    <td className="primary">{f.ds}</td>
                    <td className="primary" style={{ color: 'var(--accent-violet)' }}>${Number(f.yhat).toLocaleString()}</td>
                    <td style={{ color: 'var(--text-muted)' }}>${Number(f.yhat_lower).toLocaleString()}</td>
                    <td style={{ color: 'var(--text-muted)' }}>${Number(f.yhat_upper).toLocaleString()}</td>
                    <td>{(f.models_used || []).map(m => <span key={m} className="badge badge-gray" style={{ marginRight: 4, fontSize: 10 }}>{m}</span>)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
