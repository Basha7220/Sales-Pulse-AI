import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { getSocket } from '../services/socket';
import api from '../services/api';
import toast from 'react-hot-toast';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  DollarSign, TrendingUp, Users, Target, BarChart3,
  RefreshCw, Zap, AlertTriangle, CheckCircle, Info
} from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#06b6d4', '#f97316', '#22d3ee'];

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [trend, setTrend] = useState([]);
  const [funnel, setFunnel] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [connected, setConnected] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [dashRes, trendRes, funnelRes] = await Promise.all([
        api.get('/dashboard'),
        api.get('/dashboard/revenue-trend'),
        api.get('/dashboard/funnel'),
      ]);
      setData(dashRes.data);
      setTrend(trendRes.data);
      setFunnel(funnelRes.data);
      setLastUpdated(new Date());
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const socket = getSocket();
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('kpis:refresh', () => { fetchData(); toast('📊 Dashboard updated', { icon: '🔄' }); });
    socket.on('sale:new', () => { fetchData(); toast.success('New sale recorded!'); });
    socket.on('lead:updated', () => fetchData());
    socket.on('target:updated', () => fetchData());
    return () => {
      socket.off('kpis:refresh');
      socket.off('sale:new');
      socket.off('lead:updated');
      socket.off('target:updated');
    };
  }, [fetchData]);

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;

  const kpis = data?.kpis;
  const insights = data?.insights || [];

  const funnelColors = ['#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#f97316', '#22c55e', '#f43f5e'];
  const maxFunnelCount = Math.max(...funnel.map(f => f.count), 1);

  const fmt = (n) => n >= 1000000 ? `$${(n/1000000).toFixed(1)}M` : n >= 1000 ? `$${(n/1000).toFixed(1)}K` : `$${n?.toFixed(0) ?? 0}`;

  return (
    <div className="page-content fade-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: -0.5 }}>
            Dashboard
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]} 👋
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="realtime-indicator">
            <span className={`status-dot ${connected ? 'status-live' : ''}`} style={{ background: connected ? 'var(--accent-emerald)' : 'var(--accent-rose)' }} />
            {connected ? 'Live' : 'Offline'}
          </div>
          {lastUpdated && (
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button className="btn btn-secondary btn-sm" onClick={fetchData}>
            <RefreshCw size={12} /> Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        {[
          { label: 'Total Revenue', value: fmt(kpis?.totalRevenue), color: 'blue', icon: DollarSign, sub: `${kpis?.dealsClosed} deals closed` },
          { label: 'Conversion Rate', value: `${kpis?.conversionRate?.toFixed(1)}%`, color: 'emerald', icon: TrendingUp, sub: `${kpis?.wonLeads} of ${kpis?.totalLeads} leads` },
          { label: 'Target Achievement', value: `${kpis?.targetAchievement?.toFixed(1)}%`, color: kpis?.targetAchievement >= 100 ? 'emerald' : kpis?.targetAchievement >= 70 ? 'amber' : 'rose', icon: Target, sub: `Target: ${fmt(kpis?.totalTarget)}` },
          { label: 'Avg Deal Size', value: fmt(kpis?.avgDealSize), color: 'violet', icon: BarChart3, sub: `${kpis?.dealsClosed} closed deals` },
          { label: 'Customer Retention', value: `${kpis?.customerRetention?.toFixed(1)}%`, color: 'cyan', icon: Users, sub: `${kpis?.returningCustomers} returning` },
          { label: 'Churn Rate', value: `${kpis?.churnRate?.toFixed(1)}%`, color: kpis?.churnRate > 10 ? 'rose' : 'amber', icon: AlertTriangle, sub: `${kpis?.totalCustomers} total customers` },
        ].map((k, i) => (
          <div key={i} className={`kpi-card ${k.color}`}>
            <div className={`kpi-icon ${k.color}`}><k.icon size={18} /></div>
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-value">{k.value}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid-12" style={{ marginBottom: 16 }}>
        {/* Revenue Trend */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Revenue Trend</div>
              <div className="card-subtitle">Last 12 months</div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={trend} margin={{ top: 5, right: 10, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,45,69,0.8)" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#4a5568' }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#4a5568' }} tickLine={false} axisLine={false}
                tickFormatter={v => `$${v >= 1000 ? (v/1000).toFixed(0)+'K' : v}`} />
              <Tooltip
                contentStyle={{ background: '#0d1526', border: '1px solid #1e2d45', borderRadius: 8 }}
                labelStyle={{ color: '#94a3b8', fontSize: 11 }}
                formatter={(v) => [`$${Number(v).toLocaleString()}`, 'Revenue']}
              />
              <Area type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} fill="url(#revGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* AI Insights */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">AI Insights</div>
            <span className="badge badge-violet">Live</span>
          </div>
          {insights.length === 0 ? (
            <div className="empty-state"><div>No insights yet — add more data</div></div>
          ) : (
            insights.map((ins, i) => (
              <div key={i} className="insight-card">
                <span className={`insight-dot ${ins.type}`} />
                <span className="insight-text">{ins.message}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Funnel + Lead Stage */}
      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-header">
            <div className="card-title">Lead Pipeline Funnel</div>
            <span className="badge badge-blue">{kpis?.totalLeads} total</span>
          </div>
          {funnel.map((f, i) => (
            <div key={f.stage} className="funnel-bar">
              <span className="funnel-label" style={{ textTransform: 'capitalize' }}>{f.stage.replace('_', ' ')}</span>
              <div className="funnel-track">
                <div
                  className="funnel-fill"
                  style={{
                    width: `${(f.count / maxFunnelCount) * 100}%`,
                    background: funnelColors[i % funnelColors.length],
                    opacity: 0.85,
                  }}
                />
              </div>
              <span className="funnel-count">{f.count}</span>
            </div>
          ))}
        </div>

        {/* Deal size distribution */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Revenue by Month</div>
            <div className="card-subtitle">Bar comparison</div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={trend.slice(-6)} margin={{ top: 5, right: 10, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,45,69,0.8)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#4a5568' }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#4a5568' }} tickLine={false} axisLine={false}
                tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
              <Tooltip
                contentStyle={{ background: '#0d1526', border: '1px solid #1e2d45', borderRadius: 8 }}
                formatter={(v) => [`$${Number(v).toLocaleString()}`, 'Revenue']}
              />
              <Bar dataKey="revenue" radius={[4,4,0,0]}>
                {trend.slice(-6).map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
