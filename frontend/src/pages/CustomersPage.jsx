import React, { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Users, TrendingUp, UserX, RefreshCw } from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f43f5e', '#f59e0b', '#8b5cf6'];

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 50 };
      if (search) params.search = search;
      if (filterStatus) params.status = filterStatus;
      const [cRes, aRes] = await Promise.all([
        api.get('/customers', { params }),
        api.get('/customers/analytics'),
      ]);
      setCustomers(cRes.data.data);
      setTotal(cRes.data.total);
      setAnalytics(aRes.data);
    } catch { toast.error('Failed to load customers'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [page, filterStatus]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchData();
  };

  const segmentData = analytics?.segments?.map(s => ({
    name: s.segment?.replace('_', ' '),
    value: parseInt(s.count),
    revenue: parseFloat(s.totalValue || 0),
  })) || [];

  const statusColors = { active: 'emerald', inactive: 'gray', churned: 'rose', returning: 'blue' };

  return (
    <div className="page-content fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Customers</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>
          Customer analytics — CLV, retention, churn
        </p>
      </div>

      {/* Analytics KPIs */}
      {analytics && (
        <div className="kpi-grid" style={{ marginBottom: 16 }}>
          {[
            { label: 'Total Customers', value: analytics.total, color: 'blue', icon: Users },
            { label: 'High Value', value: analytics.highValue, color: 'violet', icon: TrendingUp },
            { label: 'Returning', value: analytics.returning, color: 'emerald', icon: RefreshCw },
            { label: 'Churned', value: analytics.lost, color: 'rose', icon: UserX },
            { label: 'Retention Rate', value: `${analytics.retentionRate}%`, color: 'cyan', icon: Users },
            { label: 'Avg Lifetime Value', value: `$${analytics.avgLifetimeValue?.toLocaleString()}`, color: 'amber', icon: TrendingUp },
          ].map((k, i) => (
            <div key={i} className={`kpi-card ${k.color}`}>
              <div className={`kpi-icon ${k.color}`}><k.icon size={18} /></div>
              <div className="kpi-label">{k.label}</div>
              <div className="kpi-value">{k.value}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid-12" style={{ marginBottom: 16 }}>
        {/* Segment pie */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Customer Segments</div>
          </div>
          {segmentData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={segmentData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {segmentData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [v, n]} contentStyle={{ background: '#0d1526', border: '1px solid #1e2d45', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="loading-center"><div className="spinner" /></div>}
        </div>

        {/* Status breakdown */}
        {analytics && (
          <div className="card">
            <div className="card-header"><div className="card-title">Status Breakdown</div></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { label: 'Active', value: analytics.active, color: '#10b981' },
                { label: 'Returning', value: analytics.returning, color: '#3b82f6' },
                { label: 'Inactive', value: analytics.inactive, color: '#64748b' },
                { label: 'Churned', value: analytics.lost, color: '#f43f5e' },
              ].map(item => (
                <div key={item.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                    <span style={{ color: item.color, fontWeight: 600 }}>{item.value}</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${analytics.total > 0 ? (item.value / analytics.total * 100) : 0}%`, background: item.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Customers table */}
      <div className="card">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, flex: 1 }}>
            <input className="form-input" placeholder="Search by name..." value={search}
              onChange={e => setSearch(e.target.value)} style={{ maxWidth: 240 }} />
            <button type="submit" className="btn btn-secondary btn-sm">Search</button>
          </form>
          <select className="form-select" style={{ width: 140 }} value={filterStatus}
            onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            {['active', 'inactive', 'churned', 'returning'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="table-wrapper">
          {loading ? <div className="loading-center"><div className="spinner" /></div> : (
            <table>
              <thead>
                <tr><th>Name</th><th>Company</th><th>Segment</th><th>Status</th><th>Purchases</th><th>Lifetime Value</th><th>Avg Purchase</th><th>Last Purchase</th></tr>
              </thead>
              <tbody>
                {customers.length === 0 ? (
                  <tr><td colSpan="8" style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No customers found</td></tr>
                ) : customers.map(c => (
                  <tr key={c.id}>
                    <td className="primary">{c.name}</td>
                    <td>{c.company || '—'}</td>
                    <td><span className="badge badge-violet">{c.segment?.replace('_', ' ')}</span></td>
                    <td><span className={`badge badge-${statusColors[c.status] || 'gray'}`}>{c.status}</span></td>
                    <td>{c.totalPurchases}</td>
                    <td className="primary">${parseFloat(c.lifetimeValue || 0).toLocaleString()}</td>
                    <td>${parseFloat(c.avgPurchaseValue || 0).toLocaleString()}</td>
                    <td>{c.lastPurchaseDate || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{total} customers</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', alignSelf: 'center' }}>Page {page}</span>
            <button className="btn btn-secondary btn-sm" disabled={customers.length < 50} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
