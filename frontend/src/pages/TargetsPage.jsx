import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, X, Target } from 'lucide-react';

export default function TargetsPage() {
  const { user } = useAuth();
  const [targets, setTargets] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ salespersonId: '', targetRevenue: '', period: 'monthly', month: new Date().getMonth() + 1, year: new Date().getFullYear(), notes: '' });
  const isAdmin = ['admin', 'regional_manager', 'team_lead'].includes(user?.role);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tRes, uRes] = await Promise.all([
        api.get('/targets'),
        isAdmin ? api.get('/users') : Promise.resolve({ data: [] }),
      ]);
      setTargets(tRes.data);
      setUsers(uRes.data);
    } catch { toast.error('Failed to load targets'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/targets', { ...form, targetRevenue: parseFloat(form.targetRevenue) });
      toast.success('Target created!');
      setModal(false);
      fetchData();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this target?')) return;
    try { await api.delete(`/targets/${id}`); toast.success('Deleted'); fetchData(); }
    catch { toast.error('Failed to delete'); }
  };

  return (
    <div className="page-content fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Targets</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>Monthly, quarterly and yearly goals</p>
        </div>
        {isAdmin && <button className="btn btn-primary" onClick={() => setModal(true)}><Plus size={14} /> Set Target</button>}
      </div>

      <div className="card">
        <div className="table-wrapper">
          {loading ? <div className="loading-center"><div className="spinner" /></div> : (
            <table>
              <thead>
                <tr><th>Salesperson</th><th>Period</th><th>Target</th><th>Achieved</th><th>Achievement</th><th>Commission</th><th>Status</th>{isAdmin && <th>Actions</th>}</tr>
              </thead>
              <tbody>
                {targets.length === 0 ? (
                  <tr><td colSpan="8" style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No targets set</td></tr>
                ) : targets.map(t => {
                  const pct = parseFloat(t.achievementPct || 0);
                  const color = pct >= 100 ? 'emerald' : pct >= 70 ? 'amber' : 'rose';
                  return (
                    <tr key={t.id}>
                      <td className="primary">{t.salesperson?.name || '—'}</td>
                      <td>
                        <span className="badge badge-blue">{t.period}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 6 }}>
                          {t.month ? `M${t.month}` : ''} {t.year}
                        </span>
                      </td>
                      <td className="primary">${parseFloat(t.targetRevenue || 0).toLocaleString()}</td>
                      <td>${parseFloat(t.achievedRevenue || 0).toLocaleString()}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="progress-bar" style={{ width: 80 }}>
                            <div className={`progress-fill progress-${color}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                          </div>
                          <span className={`badge badge-${color}`}>{pct.toFixed(1)}%</span>
                        </div>
                      </td>
                      <td>
                        {t.commission && (
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>${t.commission.amount?.toLocaleString()}</div>
                            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{t.commission.rate}% rate · {t.commission.tier}</div>
                          </div>
                        )}
                      </td>
                      <td><span className={`badge badge-${t.status === 'active' ? 'blue' : t.status === 'completed' ? 'emerald' : 'rose'}`}>{t.status}</span></td>
                      {isAdmin && (
                        <td>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(t.id)}>Delete</button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Set New Target</div>
              <button className="btn btn-secondary btn-icon" onClick={() => setModal(false)}><X size={14} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Salesperson *</label>
                <select className="form-select" value={form.salespersonId} onChange={e => setForm(f => ({ ...f, salespersonId: e.target.value }))} required>
                  <option value="">Select salesperson</option>
                  {users.filter(u => u.role === 'salesperson').map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Target Revenue *</label>
                  <input className="form-input" type="number" min="0" placeholder="50000" value={form.targetRevenue} onChange={e => setForm(f => ({ ...f, targetRevenue: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Period</label>
                  <select className="form-select" value={form.period} onChange={e => setForm(f => ({ ...f, period: e.target.value }))}>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Month</label>
                  <select className="form-select" value={form.month} onChange={e => setForm(f => ({ ...f, month: parseInt(e.target.value) }))}>
                    {Array.from({ length: 12 }, (_, i) => <option key={i+1} value={i+1}>{new Date(0, i).toLocaleString('en', { month: 'long' })}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Year</label>
                  <input className="form-input" type="number" value={form.year} onChange={e => setForm(f => ({ ...f, year: parseInt(e.target.value) }))} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Set Target</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
