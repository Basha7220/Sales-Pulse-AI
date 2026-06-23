import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, TrendingUp, Users, Trophy, Clock, Target,
  UserCheck, FileText, Brain, Upload, Shield, LogOut,
  DollarSign, BarChart3, Zap
} from 'lucide-react';

const navItems = [
  { label: 'Overview', section: true },
  { to: '/app', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/app/leaderboard', icon: Trophy, label: 'Leaderboard' },
  { to: '/app/forecast', icon: Brain, label: 'AI Forecast' },

  { label: 'Sales', section: true },
  { to: '/app/sales', icon: TrendingUp, label: 'Sales' },
  { to: '/app/leads', icon: Zap, label: 'Leads & Funnel' },
  { to: '/app/customers', icon: UserCheck, label: 'Customers' },

  { label: 'Team', section: true },
  { to: '/app/targets', icon: Target, label: 'Targets' },
  { to: '/app/incentive', icon: DollarSign, label: 'Incentives' },
  { to: '/app/attendance', icon: Clock, label: 'Attendance' },

  { label: 'Reports', section: true },
  { to: '/app/reports', icon: FileText, label: 'Reports' },
  { to: '/app/upload', icon: Upload, label: 'Data Import', adminOnly: true },

  { label: 'Admin', section: true, adminOnly: true },
  { to: '/app/users', icon: Users, label: 'Users', adminOnly: true },
  { to: '/app/audit', icon: Shield, label: 'Audit Logs', adminOnly: true },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/'); };

  const isAdmin = ['admin', 'regional_manager'].includes(user?.role);
  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-mark">
            <div className="logo-icon" style={{ background: 'var(--gradient-emerald)', boxShadow: 'var(--glow)' }}>
              <TrendingUp size={22} strokeWidth={2.5} color="#fff" />
            </div>
            <span className="logo-text"><span>Sales</span>Pulse</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item, i) => {
            if (item.adminOnly && !isAdmin) return null;
            if (item.section) {
              return <div key={i} className="nav-section-label">{item.label}</div>;
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/app'}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              >
                <item.icon className="nav-icon" size={16} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">{initials}</div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role?.replace('_', ' ')}</div>
            </div>
            <button
              onClick={handleLogout}
              style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}
              title="Logout"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
