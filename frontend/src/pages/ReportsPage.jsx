import React, { useState } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Download, FileText, Table, FileSpreadsheet } from 'lucide-react';

export default function ReportsPage() {
  const [generating, setGenerating] = useState('');
  const [filters, setFilters] = useState({ startDate: '', endDate: '' });

  const downloadReport = async (type) => {
    setGenerating(type);
    try {
      const params = {};
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      const res = await api.get(`/reports/${type}`, { params, responseType: 'blob' });
      const mimeTypes = { pdf: 'application/pdf', excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', csv: 'text/csv' };
      const extensions = { pdf: 'pdf', excel: 'xlsx', csv: 'csv' };
      const url = window.URL.createObjectURL(new Blob([res.data], { type: mimeTypes[type] }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `sales-report-${new Date().toISOString().split('T')[0]}.${extensions[type]}`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success(`${type.toUpperCase()} report downloaded!`);
    } catch (err) {
      toast.error(`Failed to generate ${type} report`);
    } finally { setGenerating(''); }
  };

  return (
    <div className="page-content fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Reports</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>Generate PDF, Excel, and CSV reports from live data</p>
      </div>

      {/* Date filters */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title" style={{ marginBottom: 12 }}>Report Filters</div>
        <div style={{ display: 'flex', gap: 12 }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Start Date</label>
            <input className="form-input" type="date" value={filters.startDate} onChange={e => setFilters(f => ({ ...f, startDate: e.target.value }))} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">End Date</label>
            <input className="form-input" type="date" value={filters.endDate} onChange={e => setFilters(f => ({ ...f, endDate: e.target.value }))} />
          </div>
          <button className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-end' }} onClick={() => setFilters({ startDate: '', endDate: '' })}>Clear</button>
        </div>
      </div>

      {/* Report cards */}
      <div className="grid-3">
        {[
          {
            type: 'pdf', title: 'PDF Report', icon: FileText, color: 'rose',
            desc: 'Full report with KPI summary, AI insights, leaderboard table, and revenue trends. Ready to print or share.',
            features: ['KPI Summary', 'AI Insights', 'Leaderboard', 'Revenue Charts'],
          },
          {
            type: 'excel', title: 'Excel Report', icon: FileSpreadsheet, color: 'emerald',
            desc: 'Multi-sheet Excel workbook with KPIs, full leaderboard, and month-by-month revenue data.',
            features: ['3 Worksheets', 'KPI Data', 'Leaderboard', 'Revenue Trend'],
          },
          {
            type: 'csv', title: 'CSV Export', icon: Table, color: 'blue',
            desc: 'Raw sales transaction data export with all fields. Import into any BI tool or spreadsheet.',
            features: ['All Transactions', 'Salesperson Data', 'Customer Data', 'Up to 10K rows'],
          },
        ].map(r => (
          <div key={r.type} className={`card kpi-card ${r.color}`} style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div className={`kpi-icon ${r.color}`}><r.icon size={20} /></div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{r.title}</div>
              </div>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 16, flex: 1 }}>{r.desc}</p>
            <div style={{ marginBottom: 16 }}>
              {r.features.map(f => (
                <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4 }}>
                  <span style={{ color: 'var(--accent-emerald)' }}>✓</span> {f}
                </div>
              ))}
            </div>
            <button
              className="btn btn-primary"
              style={{ justifyContent: 'center' }}
              onClick={() => downloadReport(r.type)}
              disabled={generating === r.type}
            >
              <Download size={13} />
              {generating === r.type ? 'Generating...' : `Download ${r.title}`}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
