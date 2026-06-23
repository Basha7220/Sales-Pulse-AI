import React, { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Trophy, TrendingUp, DollarSign, Target, Users } from 'lucide-react';

export default function LeaderboardPage() {
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/leaderboard?limit=20')
      .then(r => setLeaders(r.data))
      .catch(() => toast.error('Failed to load leaderboard'))
      .finally(() => setLoading(false));
  }, []);

  const fmt = v => `$${parseFloat(v || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

  return (
    <div className="page-content fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>🏆 Leaderboard</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>
          Ranked by composite score: revenue (40%), conversion (30%), target achievement (30%)
        </p>
      </div>

      {/* Top 3 podium */}
      {!loading && leaders.length >= 3 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginBottom: 32, alignItems: 'flex-end' }}>
          {[leaders[1], leaders[0], leaders[2]].map((sp, idx) => {
            const positions = [2, 1, 3];
            const rank = positions[idx];
            const heights = [140, 180, 120];
            const colors = ['#94a3b8', '#f59e0b', '#d97706'];
            const initials = sp?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || '?';
            return (
              <div key={sp?.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sp?.name?.split(' ')[0]}</div>
                <div style={{
                  width: 52, height: 52, borderRadius: '50%',
                  background: `linear-gradient(135deg, ${colors[idx]}, ${colors[idx]}88)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 800, fontSize: 16, color: '#fff',
                  boxShadow: `0 0 20px ${colors[idx]}60`,
                }}>{initials}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{fmt(sp?.revenueGenerated)}</div>
                <div style={{
                  width: 80, height: heights[idx],
                  background: `linear-gradient(to top, ${colors[idx]}30, ${colors[idx]}10)`,
                  border: `1px solid ${colors[idx]}40`,
                  borderRadius: '8px 8px 0 0',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <span style={{ fontWeight: 800, fontSize: 24, color: colors[idx] }}>#{rank}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full table */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">Full Rankings</div>
          <span className="badge badge-emerald">{leaders.length} salespersons</span>
        </div>
        <div className="table-wrapper">
          {loading ? <div className="loading-center"><div className="spinner" /></div> : (
            <table>
              <thead>
                <tr>
                  <th>Rank</th><th>Salesperson</th><th>Region</th>
                  <th>Revenue</th><th>Deals</th><th>Conversion %</th>
                  <th>Target Ach.</th><th>Avg Deal</th><th>Commission</th>
                </tr>
              </thead>
              <tbody>
                {leaders.map(sp => (
                  <tr key={sp.id}>
                    <td>
                      <span className={`rank-badge ${sp.rank <= 3 ? `rank-${sp.rank}` : 'rank-other'}`}>
                        #{sp.rank}
                      </span>
                    </td>
                    <td className="primary">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{
                          width: 28, height: 28, borderRadius: '50%',
                          background: 'var(--gradient-blue)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 11, fontWeight: 700, color: '#fff',
                        }}>
                          {sp.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        {sp.name}
                      </div>
                    </td>
                    <td><span className="badge badge-gray">{sp.region || '—'}</span></td>
                    <td className="primary">{fmt(sp.revenueGenerated)}</td>
                    <td>{sp.dealsClosed}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-bar" style={{ width: 60 }}>
                          <div className="progress-fill progress-blue" style={{ width: `${Math.min(sp.conversionRate, 100)}%` }} />
                        </div>
                        <span style={{ fontSize: 12 }}>{parseFloat(sp.conversionRate || 0).toFixed(1)}%</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge badge-${sp.targetAchievement >= 100 ? 'emerald' : sp.targetAchievement >= 70 ? 'amber' : 'rose'}`}>
                        {parseFloat(sp.targetAchievement || 0).toFixed(1)}%
                      </span>
                    </td>
                    <td>{fmt(sp.avgDealSize)}</td>
                    <td>
                      {sp.commission && (
                        <span className={`badge badge-${sp.commission.tier === 'platinum' ? 'violet' : sp.commission.tier === 'gold' ? 'amber' : sp.commission.tier === 'silver' ? 'cyan' : 'gray'}`}>
                          {sp.commission.rate}% · {fmt(sp.commission.amount)}
                        </span>
                      )}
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
