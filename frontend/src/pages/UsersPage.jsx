import React, { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Users, UserCheck, UserX } from 'lucide-react';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleDeactivate = async (id) => {
    if (!confirm('Deactivate this user?')) return;
    try { await api.delete(`/users/${id}`); toast.success('User deactivated'); fetchUsers(); }
    catch { toast.error('Failed'); }
  };

  const roleColors = { admin: 'rose', regional_manager: 'violet', team_lead: 'amber', salesperson: 'blue' };

  return (
    <div className="page-content fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Users</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>{users.length} active users</p>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 16 }}>
        {['admin', 'regional_manager', 'team_lead', 'salesperson'].map(role => (
          <div key={role} className="kpi-card blue">
            <div className="kpi-icon blue"><Users size={18} /></div>
            <div className="kpi-label">{role.replace('_', ' ')}</div>
            <div className="kpi-value">{users.filter(u => u.role === role).length}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="table-wrapper">
          {loading ? <div className="loading-center"><div className="spinner" /></div> : (
            <table>
              <thead>
                <tr><th>Name</th><th>Email</th><th>Role</th><th>Region</th><th>Team</th><th>Last Login</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td className="primary">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--gradient-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                          {u.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        {u.name}
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td><span className={`badge badge-${roleColors[u.role] || 'gray'}`}>{u.role?.replace('_', ' ')}</span></td>
                    <td>{u.region || '—'}</td>
                    <td>{u.team || '—'}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : 'Never'}</td>
                    <td>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDeactivate(u.id)}>
                        <UserX size={12} /> Deactivate
                      </button>
                    </td>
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
