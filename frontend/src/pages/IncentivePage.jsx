import React, { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { DollarSign, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function IncentivePage() {
  const { user } = useAuth();
  const [incentives, setIncentives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const isAdmin = ['admin', 'regional_manager'].includes(user?.role);

  const fetchIncentives = async () => {
    setLoading(true);
    try {
      const res = await api.get('/incentive');
      setIncentives(res.data);
    } catch { toast.error('Failed to load incentives'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchIncentives(); }, []);

  const handleCalculate = async () => {
    setCalculating(true);
    try {
      const res = await api.post('/incentive/calculate', {
        period: 'monthly',
        year: new Date().getFullYear(),
      });
      toast.success(`Calculated commissions for ${res.data.results?.length} salespersons`);
      fetchIncentives();
    } catch { toast.error('Calculation failed'); }
    finally { setCalculating(false); }
  };

  const handleApprove = async (id) => {
    try { await api.put(`/incentive/${id}/approve`); toast.success('Approved'); fetchIncentives(); }
    catch { toast.error('Failed to approve'); }
  };
  const handlePay = async (id) => {
    try { await api.put(`/incentive/${id}/pay`); toast.success('Marked as paid'); fetchIncentives(); }
    catch { toast.error('Failed'); }
  };

  const tierColors = { platinum: 'violet', gold: 'amber', silver: 'cyan', none: 'gray' };
  const statusColors = { pending: 'amber', approved: 'blue', paid: 'emerald' };

  const totalCommission = incentives.reduce((s, i) => s + parseFloat(i.commissionAmount || 0), 0);
  const totalPaid = incentives.filter(i => i.status === 'paid').reduce((s, i) => s + parseFloat(i.commissionAmount || 0), 0);

  return (
    <div className="page-content fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Incentives & Commissions</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>
            Auto-calculated based on target achievement tiers
          </p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={handleCalculate} disabled={calculating}>
            <RefreshCw size={13} /> {calculating ? 'Calculating...' : 'Recalculate All'}
          </button>
        )}
      </div>

      {/* Commission tiers info */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title" style={{ marginBottom: 12 }}>Commission Tiers</div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {[
            { range: '0–50%', rate: '0%', tier: 'None', color: 'gray' },
            { range: '50–80%', rate: '2%', tier: 'Silver', color: 'cyan' },
            { range: '80–100%', rate: '5%', tier: 'Gold', color: 'amber' },
            { range: '100%+', rate: '10%', tier: 'Platinum', color: 'violet' },
          ].map(t => (
            <div key={t.tier} style={{ flex: 1, minWidth: 120, background: 'var(--bg-elevated)', borderRadius: 'var(--radius)', padding: '12px 16px', textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>{t.range}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: `var(--accent-${t.color})` }}>{t.rate}</div>
              <span className={`badge badge-${t.color}`} style={{ marginTop: 4 }}>{t.tier}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Summary */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 16 }}>
        <div className="kpi-card blue">
          <div className="kpi-icon blue"><DollarSign size={18} /></div>
          <div className="kpi-label">Total Commissions</div>
          <div className="kpi-value">${totalCommission.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
        </div>
        <div className="kpi-card emerald">
          <div className="kpi-icon emerald"><DollarSign size={18} /></div>
          <div className="kpi-label">Paid Out</div>
          <div className="kpi-value">${totalPaid.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
        </div>
        <div className="kpi-card amber">
          <div className="kpi-icon amber"><DollarSign size={18} /></div>
          <div className="kpi-label">Pending</div>
          <div className="kpi-value">${(totalCommission - totalPaid).toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-wrapper">
          {loading ? <div className="loading-center"><div className="spinner" /></div> : (
            <table>
              <thead>
                <tr><th>Salesperson</th><th>Period</th><th>Achievement</th><th>Rate</th><th>Base Amount</th><th>Commission</th><th>Tier</th><th>Status</th>{isAdmin && <th>Actions</th>}</tr>
              </thead>
              <tbody>
                {incentives.length === 0 ? (
                  <tr><td colSpan="9" style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                    No incentives yet — click "Recalculate All" to generate
                  </td></tr>
                ) : incentives.map(inc => (
                  <tr key={inc.id}>
                    <td className="primary">{inc.salesperson?.name || '—'}</td>
                    <td><span className="badge badge-blue">{inc.period} {inc.year}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-bar" style={{ width: 60 }}>
                          <div className="progress-fill progress-blue" style={{ width: `${Math.min(parseFloat(inc.achievementPct || 0), 100)}%` }} />
                        </div>
                        <span style={{ fontSize: 12 }}>{parseFloat(inc.achievementPct || 0).toFixed(1)}%</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>{inc.commissionRate}%</td>
                    <td>${parseFloat(inc.baseAmount || 0).toLocaleString()}</td>
                    <td className="primary" style={{ color: 'var(--accent-amber)' }}>${parseFloat(inc.commissionAmount || 0).toLocaleString()}</td>
                    <td>
                      <span className={`badge badge-${tierColors[inc.commissionRate >= 10 ? 'platinum' : inc.commissionRate >= 5 ? 'gold' : inc.commissionRate >= 2 ? 'silver' : 'none'] || 'gray'}`}>
                        {inc.commissionRate >= 10 ? 'Platinum' : inc.commissionRate >= 5 ? 'Gold' : inc.commissionRate >= 2 ? 'Silver' : 'None'}
                      </span>
                    </td>
                    <td><span className={`badge badge-${statusColors[inc.status]}`}>{inc.status}</span></td>
                    {isAdmin && (
                      <td style={{ display: 'flex', gap: 6 }}>
                        {inc.status === 'pending' && (
                          <button className="btn btn-secondary btn-sm" onClick={() => handleApprove(inc.id)}>Approve</button>
                        )}
                        {inc.status === 'approved' && (
                          <button className="btn btn-primary btn-sm" onClick={() => handlePay(inc.id)}>Mark Paid</button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
