import React, { useState, useRef } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Upload, FileText, CheckCircle, AlertTriangle, X } from 'lucide-react';

export default function UploadPage() {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [uploadType, setUploadType] = useState('sales');
  const fileRef = useRef();

  const handleFile = async (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['csv', 'xlsx', 'xls'].includes(ext)) {
      toast.error('Only CSV and Excel files supported');
      return;
    }
    setUploading(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post(`/upload/${uploadType}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult({ ...res.data, type: 'success' });
      toast.success(`${res.data.imported} records imported!`);
    } catch (err) {
      const msg = err.response?.data?.error || 'Upload failed';
      setResult({ type: 'error', message: msg });
      toast.error(msg);
    } finally { setUploading(false); }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const templates = {
    sales: ['amount', 'saleDate', 'product', 'category', 'region', 'salesperson', 'customer', 'company', 'dealSize', 'status', 'notes'],
    leads: ['name', 'email', 'phone', 'company', 'source', 'status', 'estimatedValue', 'region', 'priority', 'salesperson'],
  };

  const downloadTemplate = (type) => {
    const cols = templates[type];
    const csv = [cols.join(','), cols.map(() => '').join(',')].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${type}-template.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-content fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Data Import</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>
          Bulk import CSV or Excel files. Data is validated, deduplicated, and cleaned automatically.
        </p>
      </div>

      {/* Type selector */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title" style={{ marginBottom: 12 }}>Import Type</div>
        <div className="tabs">
          {['sales', 'leads'].map(t => (
            <button key={t} className={`tab ${uploadType === t ? 'active' : ''}`}
              onClick={() => { setUploadType(t); setResult(null); }}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => downloadTemplate(uploadType)}>
            <FileText size={12} /> Download Template
          </button>
        </div>
      </div>

      {/* Required columns */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title" style={{ marginBottom: 10 }}>Expected Columns</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {templates[uploadType].map((col, i) => (
            <span key={col} className={`badge ${i < 2 ? 'badge-blue' : 'badge-gray'}`} style={{ fontSize: 11 }}>
              {col} {i < 2 && '*'}
            </span>
          ))}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>* Required fields. Column names are case-insensitive.</div>
      </div>

      {/* Drop zone */}
      <div
        className={`upload-zone ${dragging ? 'dragging' : ''}`}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => fileRef.current?.click()}
      >
        <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" style={{ display: 'none' }}
          onChange={e => handleFile(e.target.files[0])} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          {uploading ? (
            <>
              <div className="spinner" />
              <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Processing file...</div>
            </>
          ) : (
            <>
              <Upload size={36} style={{ color: 'var(--accent-blue)', opacity: 0.7 }} />
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
                Drop your file here or click to browse
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>CSV, XLSX, XLS — max 50MB</div>
            </>
          )}
        </div>
      </div>

      {/* Result */}
      {result && (
        <div className="card" style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            {result.type === 'success'
              ? <CheckCircle size={20} style={{ color: 'var(--accent-emerald)' }} />
              : <AlertTriangle size={20} style={{ color: 'var(--accent-rose)' }} />}
            <div className="card-title">{result.type === 'success' ? 'Import Complete' : 'Import Failed'}</div>
          </div>
          {result.type === 'success' ? (
            <div style={{ display: 'flex', gap: 16 }}>
              {[
                { label: 'Imported', value: result.imported, color: 'var(--accent-emerald)' },
                { label: 'Skipped', value: result.skipped, color: 'var(--accent-amber)' },
                { label: 'Errors', value: result.errors?.length || 0, color: 'var(--accent-rose)' },
              ].map(s => (
                <div key={s.label} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 24, fontWeight: 800, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.label}</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: 'var(--accent-rose)', fontSize: 13 }}>{result.message}</div>
          )}
          {result.errors?.length > 0 && (
            <details style={{ marginTop: 12 }}>
              <summary style={{ fontSize: 12, color: 'var(--text-muted)', cursor: 'pointer' }}>
                View {result.errors.length} row errors
              </summary>
              <div style={{ marginTop: 8, maxHeight: 200, overflow: 'auto' }}>
                {result.errors.slice(0, 20).map((e, i) => (
                  <div key={i} style={{ fontSize: 11, color: 'var(--text-secondary)', padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ color: 'var(--accent-rose)' }}>{e.error}</span>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
