import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, X, Search, Filter, TrendingUp, DollarSign } from 'lucide-react';

const statusColors = { completed: 'emerald', pending: 'amber', cancelled: 'rose', refunded: 'gray' };

export default function SalesPage() {
  const { user } = useAuth();
  const [sales, setSales] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [filters, setFilters] = useState({ status: '', startDate: '', endDate: '' });
  const [form, setForm] = useState({ amount: '', product: '', category: '', region: '', saleDate: new Date().toISOString().split('T')[0], notes: '', dealSize: 'medium' });

  const fetchSales = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 50, ...filters };
      const res = await api.get('/sales', { params });
      setSales(res.data.data);
      setTotal(res.data.total);
    } catch { toast.error('Failed to load sales'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchSales(); }, [page, filters]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/sales', form);
      toast.success('Sale recorded!');
      setModal(false);
      setForm({ amount: '', product: '', category: '', region: '', saleDate: new Date().toISOString().split('T')[0], notes: '', dealSize: 'medium' });
      fetchSales();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to create sale'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this sale?')) return;
    try {
      await api.delete(`/sales/${id}`);
      toast.success('Sale deleted');
      fetchSales();
    } catch { toast.error('Failed to delete'); }
  };

  const totalRevenue = sales.filter(s => s.status === 'completed').reduce((s, x) => s + parseFloat(x.amount), 0);

  return (
    <div className="page-content fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Sales</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>{total} total records</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal(true)}>
          <Plus size={14} /> Add Sale
        </button>
      </div>

      {/* Summary row */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 16 }}>
        <div className="kpi-card blue">
          <div className="kpi-icon blue"><DollarSign size={18} /></div>
          <div className="kpi-label">Page Revenue</div>
          <div className="kpi-value">${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</div>
        </div>
        <div className="kpi-card emerald">
          <div className="kpi-icon emerald"><TrendingUp size={18} /></div>
          <div className="kpi-label">Completed</div>
          <div className="kpi-value">{sales.filter(s => s.status === 'completed').length}</div>
        </div>
        <div className="kpi-card rose">
          <div className="kpi-icon rose"><X size={18} /></div>
          <div className="kpi-label">Cancelled</div>
          <div className="kpi-value">{sales.filter(s => s.status === 'cancelled').length}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ margin: 0, minWidth: 140 }}>
            <label className="form-label">Status</label>
            <select className="form-select" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
              <option value="">All</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Start Date</label>
            <input className="form-input" type="date" value={filters.startDate} onChange={e => setFilters(f => ({ ...f, startDate: e.target.value }))} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">End Date</label>
            <input className="form-input" type="date" value={filters.endDate} onChange={e => setFilters(f => ({ ...f, endDate: e.target.value }))} />
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setFilters({ status: '', startDate: '', endDate: '' })}>Clear</button>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-wrapper">
          {loading ? (
            <div className="loading-center"><div className="spinner" /></div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Salesperson</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Region</th>
                  <th>Amount</th>
                  <th>Deal Size</th>
                  <th>Status</th>
                  {['admin', 'regional_manager'].includes(user?.role) && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {sales.length === 0 ? (
                  <tr><td colSpan="10" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>No sales found</td></tr>
                ) : sales.map(s => (
                  <tr key={s.id}>
                    <td>{s.saleDate}</td>
                    <td className="primary">{s.salesperson?.name || '—'}</td>
                    <td>{s.customer?.name || '—'}</td>
                    <td>{s.product || '—'}</td>
                    <td>{s.category || '—'}</td>
                    <td>{s.region || '—'}</td>
                    <td className="primary">${parseFloat(s.amount).toLocaleString()}</td>
                    <td><span className={`badge badge-${s.dealSize === 'enterprise' ? 'violet' : s.dealSize === 'large' ? 'blue' : s.dealSize === 'medium' ? 'cyan' : 'gray'}`}>{s.dealSize}</span></td>
                    <td><span className={`badge badge-${statusColors[s.status] || 'gray'}`}>{s.status}</span></td>
                    {['admin', 'regional_manager'].includes(user?.role) && (
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(s.id)}>Delete</button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {/* Pagination */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{total} records</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', alignSelf: 'center' }}>Page {page}</span>
            <button className="btn btn-secondary btn-sm" disabled={sales.length < 50} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>

      {/* Add Sale Modal */}
      {modal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Record New Sale</div>
              <button className="btn btn-secondary btn-icon" onClick={() => setModal(false)}><X size={14} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Amount ($) *</label>
                  <input className="form-input" type="number" min="0" step="0.01" placeholder="0.00" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Sale Date *</label>
                  <input className="form-input" type="date" value={form.saleDate} onChange={e => setForm(f => ({ ...f, saleDate: e.target.value }))} required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Product</label>
                  <input className="form-input" placeholder="Product name" value={form.product} onChange={e => setForm(f => ({ ...f, product: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-select" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                    <option value="">Select</option>
                    {['Software', 'Hardware', 'Services', 'Consulting', 'Support'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Region</label>
                  <select className="form-select" value={form.region} onChange={e => setForm(f => ({ ...f, region: e.target.value }))}>
                    <option value="">Select</option>
                    {['North', 'South', 'East', 'West', 'Central'].map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Deal Size</label>
                  <select className="form-select" value={form.dealSize} onChange={e => setForm(f => ({ ...f, dealSize: e.target.value }))}>
                    {['small', 'medium', 'large', 'enterprise'].map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" placeholder="Optional notes..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Record Sale</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
