import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Clock, LogIn, LogOut, CheckCircle } from 'lucide-react';

const statusColors = { present: 'emerald', absent: 'rose', leave: 'amber', half_day: 'cyan', holiday: 'violet' };

export default function AttendancePage() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [report, setReport] = useState(null);
  const [todayRecord, setTodayRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [filters, setFilters] = useState({ startDate: '', endDate: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const params = { limit: 100 };
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const [attRes, reportRes] = await Promise.all([
        api.get('/attendance', { params }),
        api.get(`/attendance/report/${user.id}`),
      ]);
      setRecords(attRes.data.data);
      setReport(reportRes.data);
      const todayRec = attRes.data.data.find(r => r.date === today && r.userId === user.id);
      setTodayRecord(todayRec || null);
    } catch { toast.error('Failed to load attendance'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [filters]);

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      await api.post('/attendance/checkin');
      toast.success('Checked in successfully!');
      fetchData();
    } catch (err) { toast.error(err.response?.data?.error || 'Check-in failed'); }
    finally { setActionLoading(false); }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    try {
      await api.post('/attendance/checkout');
      toast.success('Checked out successfully!');
      fetchData();
    } catch (err) { toast.error(err.response?.data?.error || 'Check-out failed'); }
    finally { setActionLoading(false); }
  };

  const canCheckIn = !todayRecord?.checkIn;
  const canCheckOut = todayRecord?.checkIn && !todayRecord?.checkOut;

  return (
    <div className="page-content fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Attendance</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>Track check-ins, working hours and productivity</p>
      </div>

      <div className="grid-2" style={{ marginBottom: 16 }}>
        {/* Today's status */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Today — {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {todayRecord ? (
              <>
                <div style={{ display: 'flex', gap: 16 }}>
                  <div style={{ flex: 1, background: 'var(--bg-elevated)', borderRadius: 'var(--radius)', padding: 12, textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Check In</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--accent-emerald)' }}>
                      {todayRecord.checkIn ? new Date(todayRecord.checkIn).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </div>
                    {todayRecord.isLate && <div style={{ fontSize: 10, color: 'var(--accent-amber)', marginTop: 2 }}>Late</div>}
                  </div>
                  <div style={{ flex: 1, background: 'var(--bg-elevated)', borderRadius: 'var(--radius)', padding: 12, textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Check Out</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--accent-rose)' }}>
                      {todayRecord.checkOut ? new Date(todayRecord.checkOut).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </div>
                  </div>
                  <div style={{ flex: 1, background: 'var(--bg-elevated)', borderRadius: 'var(--radius)', padding: 12, textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Hours</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--accent-blue)' }}>
                      {todayRecord.workingHours ? `${todayRecord.workingHours}h` : '—'}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: '12px 0' }}>
                No record for today yet
              </div>
            )}
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }}
                onClick={handleCheckIn} disabled={!canCheckIn || actionLoading}>
                <LogIn size={14} /> {actionLoading ? '...' : 'Check In'}
              </button>
              <button className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }}
                onClick={handleCheckOut} disabled={!canCheckOut || actionLoading}>
                <LogOut size={14} /> Check Out
              </button>
            </div>
          </div>
        </div>

        {/* Productivity summary */}
        <div className="card">
          <div className="card-header"><div className="card-title">90-Day Summary</div></div>
          {report ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { label: 'Present Days', value: report.presentDays, color: 'var(--accent-emerald)' },
                { label: 'Leave Days', value: report.leaveDays, color: 'var(--accent-amber)' },
                { label: 'Attendance Rate', value: `${report.attendanceRate}%`, color: 'var(--accent-blue)' },
                { label: 'Late Arrivals', value: report.lateDays, color: 'var(--accent-rose)' },
                { label: 'Total Hours', value: `${report.totalHours}h`, color: 'var(--accent-violet)' },
                { label: 'Avg Hours/Day', value: `${report.avgHoursPerDay}h`, color: 'var(--accent-cyan)' },
              ].map((item, i) => (
                <div key={i} style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius)', padding: 10 }}>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4 }}>{item.label}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: item.color }}>{item.value}</div>
                </div>
              ))}
            </div>
          ) : <div className="loading-center"><div className="spinner" /></div>}
        </div>
      </div>

      {/* Filters + Records */}
      <div className="card">
        <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Start Date</label>
            <input className="form-input" type="date" value={filters.startDate} onChange={e => setFilters(f => ({ ...f, startDate: e.target.value }))} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">End Date</label>
            <input className="form-input" type="date" value={filters.endDate} onChange={e => setFilters(f => ({ ...f, endDate: e.target.value }))} />
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setFilters({ startDate: '', endDate: '' })}>Clear</button>
        </div>
        <div className="table-wrapper">
          {loading ? <div className="loading-center"><div className="spinner" /></div> : (
            <table>
              <thead>
                <tr><th>Date</th><th>Employee</th><th>Check In</th><th>Check Out</th><th>Hours</th><th>Overtime</th><th>Status</th><th>Late</th></tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr><td colSpan="8" style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No records</td></tr>
                ) : records.map(r => (
                  <tr key={r.id}>
                    <td className="primary">{r.date}</td>
                    <td>{r.user?.name || '—'}</td>
                    <td>{r.checkIn ? new Date(r.checkIn).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                    <td>{r.checkOut ? new Date(r.checkOut).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                    <td>{r.workingHours ? `${r.workingHours}h` : '—'}</td>
                    <td>{r.overtime > 0 ? <span style={{ color: 'var(--accent-amber)' }}>+{r.overtime}h</span> : '—'}</td>
                    <td><span className={`badge badge-${statusColors[r.status] || 'gray'}`}>{r.status?.replace('_', ' ')}</span></td>
                    <td>{r.isLate ? <span style={{ color: 'var(--accent-rose)', fontSize: 12 }}>Late</span> : <span style={{ color: 'var(--accent-emerald)', fontSize: 12 }}>On time</span>}</td>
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
