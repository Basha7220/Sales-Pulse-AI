import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, X, ArrowRight } from 'lucide-react';

const STAGES = ['new', 'contacted', 'qualified', 'meeting_scheduled', 'proposal_sent', 'negotiation', 'won', 'lost'];
const STAGE_COLORS = { new: 'blue', contacted: 'cyan', qualified: 'violet', meeting_scheduled: 'amber', proposal_sent: 'orange', negotiation: 'rose', won: 'emerald', lost: 'gray' };

export default function LeadsPage() {
  const { user } = useAuth();
  const [leads, setLeads] = useState([]);
  const [funnel, setFunnel] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', source: 'website', status: 'new', estimatedValue: '', region: '', priority: 'medium' });

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 50 };
      if (filterStatus) params.status = filterStatus;
      const [leadsRes, funnelRes] = await Promise.all([
        api.get('/leads', { params }),
        api.get('/leads/funnel'),
      ]);
      setLeads(leadsRes.data.data);
      setTotal(leadsRes.data.total);
      setFunnel(funnelRes.data);
    } catch { toast.error('Failed to load leads'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchLeads(); }, [page, filterStatus]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/leads', { ...form, estimatedValue: parseFloat(form.estimatedValue) || 0 });
      toast.success('Lead created!');
      setModal(false);
      setForm({ name: '', email: '', phone: '', company: '', source: 'website', status: 'new', estimatedValue: '', region: '', priority: 'medium' });
      fetchLeads();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to create lead'); }
  };

  const updateStage = async (id, status) => {
    try {
      await api.put(`/leads/${id}`, { status });
      toast.success(`Lead moved to ${status}`);
      fetchLeads();
    } catch { toast.error('Failed to update'); }
  };

  const maxCount = Math.max(...funnel.map(f => f.count), 1);
  const funnelColors = ['#3b82f6','#06b6d4','#8b5cf6','#f59e0b','#f97316','#f43f5e','#10b981','#64748b'];

  return (
    <div className="page-content fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Leads & Pipeline</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>{total} total leads</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal(true)}><Plus size={14} /> Add Lead</button>
      </div>

      {/* Funnel visualization */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <div className="card-title">Pipeline Funnel</div>
          <div className="card-subtitle">{total} leads across all stages</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', height: 80 }}>
          {funnel.map((f, i) => {
            const pct = (f.count / maxCount) * 100;
            return (
              <div key={f.stage} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, cursor: 'pointer' }}
                onClick={() => setFilterStatus(f.stage === filterStatus ? '' : f.stage)}>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{f.count}</span>
                <div style={{
                  width: '100%', height: `${Math.max(pct, 8)}%`,
                  background: funnelColors[i], borderRadius: '4px 4px 0 0',
                  opacity: filterStatus === f.stage ? 1 : 0.7,
                  minHeight: 8, transition: 'all 0.3s',
                  border: filterStatus === f.stage ? `2px solid ${funnelColors[i]}` : 'none',
                  boxShadow: filterStatus === f.stage ? `0 0 12px ${funnelColors[i]}60` : 'none',
                }} />
                <span style={{ fontSize: 9, color: 'var(--text-muted)', textAlign: 'center', textTransform: 'capitalize', lineHeight: 1.2 }}>
                  {f.stage.replace('_', '\n')}
                </span>
              </div>
            );
          })}
        </div>
        {filterStatus && (
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className={`badge badge-${STAGE_COLORS[filterStatus] || 'gray'}`}>{filterStatus.replace('_', ' ')}</span>
            <button style={{ fontSize: 11, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setFilterStatus('')}>× Clear filter</button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="card">
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          {STAGES.map(s => (
            <button key={s} className={`badge badge-${STAGE_COLORS[s]} ${filterStatus === s ? '' : ''}`}
              onClick={() => setFilterStatus(f => f === s ? '' : s)}
              style={{ cursor: 'pointer', border: filterStatus === s ? '1px solid currentColor' : '1px solid transparent', fontSize: 11, padding: '4px 10px' }}>
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>
        <div className="table-wrapper">
          {loading ? <div className="loading-center"><div className="spinner" /></div> : (
            <table>
              <thead>
                <tr>
                  <th>Lead ID</th><th>Name</th><th>Company</th><th>Source</th>
                  <th>Status</th><th>Priority</th><th>Value</th><th>Assigned To</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.length === 0 ? (
                  <tr><td colSpan="9" style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No leads found</td></tr>
                ) : leads.map(l => (
                  <tr key={l.id}>
                    <td><code style={{ fontSize: 11 }}>{l.leadId}</code></td>
                    <td className="primary">{l.name}</td>
                    <td>{l.company || '—'}</td>
                    <td><span className="badge badge-blue">{l.source?.replace('_', ' ')}</span></td>
                    <td><span className={`badge badge-${STAGE_COLORS[l.status] || 'gray'}`}>{l.status?.replace('_', ' ')}</span></td>
                    <td><span className={`badge badge-${l.priority === 'high' ? 'rose' : l.priority === 'medium' ? 'amber' : 'gray'}`}>{l.priority}</span></td>
                    <td>${parseFloat(l.estimatedValue || 0).toLocaleString()}</td>
                    <td>{l.assignedSalesperson?.name || '—'}</td>
                    <td>
                      <select className="form-select" style={{ fontSize: 11, padding: '3px 6px', minWidth: 120 }}
                        value={l.status} onChange={e => updateStage(l.id, e.target.value)}>
                        {STAGES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{total} records</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', alignSelf: 'center' }}>Page {page}</span>
            <button className="btn btn-secondary btn-sm" disabled={leads.length < 50} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>

      {/* Add Lead Modal */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Add New Lead</div>
              <button className="btn btn-secondary btn-icon" onClick={() => setModal(false)}><X size={14} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-input" placeholder="Lead name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" placeholder="email@company.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input className="form-input" placeholder="Company name" value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Value</label>
                  <input className="form-input" type="number" min="0" placeholder="0" value={form.estimatedValue} onChange={e => setForm(f => ({ ...f, estimatedValue: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Source</label>
                  <select className="form-select" value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))}>
                    {['website','referral','cold_call','social_media','email_campaign','trade_show','other'].map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                    {['low', 'medium', 'high'].map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Lead</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
