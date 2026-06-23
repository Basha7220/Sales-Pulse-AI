import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MatrixRain from '../components/ui/matrix-code';
import '../landing.css';

/* ─── Animated Counter Hook ─────────────────────────────────── */
function useCounter(target, duration = 2000, suffix = '') {
  const [count, setCount] = useState(0);
  const [started, setStarted] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting && !started) setStarted(true); },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [started]);

  useEffect(() => {
    if (!started) return;
    let start = 0;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [started, target, duration]);

  return { count, ref };
}

/* ─── Floating Shape ─────────────────────────────────────────── */
function FloatingShape({ style, className }) {
  return <div className={`floating-shape ${className || ''}`} style={style} />;
}

/* ─── KPI Card ───────────────────────────────────────────────── */
function KpiCard({ label, value, suffix, prefix, color, icon, change }) {
  const numericValue = parseFloat(value.replace(/[^0-9.]/g, ''));
  const { count, ref } = useCounter(numericValue, 2400);
  const display = `${prefix || ''}${value.includes('.') ? count.toFixed(1) : count}${suffix || ''}`;

  return (
    <div ref={ref} className="lp-kpi-card" style={{ '--glow-color': color }}>
      <div className="lp-kpi-icon" style={{ color }}>{icon}</div>
      <div className="lp-kpi-value" style={{ color }}>{display}</div>
      <div className="lp-kpi-label">{label}</div>
      {change && (
        <div className="lp-kpi-change">
          <span style={{ color: '#00E676' }}>↑ {change}</span>
        </div>
      )}
    </div>
  );
}

/* ─── Feature Card ───────────────────────────────────────────── */
function FeatureCard({ icon, title, description, delay }) {
  return (
    <div className="lp-feature-card" style={{ animationDelay: `${delay}ms` }}>
      <div className="lp-feature-icon">{icon}</div>
      <h3 className="lp-feature-title">{title}</h3>
      <p className="lp-feature-desc">{description}</p>
    </div>
  );
}

/* ─── Dashboard Preview ──────────────────────────────────────── */
function DashboardPreview() {
  return (
    <div className="lp-preview-container">
      <div className="lp-preview-card lp-preview-revenue">
        <div className="lp-preview-card-header">
          <span className="lp-preview-label">TOTAL REVENUE</span>
          <span className="lp-preview-badge">+18.5%</span>
        </div>
        <div className="lp-preview-value">₹12.8M</div>
        <div className="lp-preview-sparkline">
          <svg viewBox="0 0 100 30" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00E676" stopOpacity="0.4"/>
                <stop offset="100%" stopColor="#00E676" stopOpacity="0"/>
              </linearGradient>
            </defs>
            <path d="M0,25 L15,20 L30,22 L45,15 L60,17 L75,8 L90,10 L100,4" stroke="#00E676" strokeWidth="1.5" fill="none"/>
            <path d="M0,25 L15,20 L30,22 L45,15 L60,17 L75,8 L90,10 L100,4 L100,30 L0,30Z" fill="url(#rg)"/>
          </svg>
        </div>
      </div>

      <div className="lp-preview-card lp-preview-leaderboard">
        <div className="lp-preview-card-header">
          <span className="lp-preview-label">TOP PERFORMERS</span>
          <span className="lp-preview-badge lp-badge-gold">LIVE</span>
        </div>
        {[
          { name: 'Arjun Mehta', rev: '₹2.4M', pct: 142, rank: 1 },
          { name: 'Priya Sharma', rev: '₹2.1M', pct: 128, rank: 2 },
          { name: 'Rahul Gupta', rev: '₹1.8M', pct: 115, rank: 3 },
        ].map(p => (
          <div key={p.rank} className="lp-leaderboard-row">
            <span className={`lp-rank-badge lp-rank-${p.rank}`}>#{p.rank}</span>
            <span className="lp-name">{p.name}</span>
            <span className="lp-rev">{p.rev}</span>
            <div className="lp-mini-bar">
              <div className="lp-mini-fill" style={{ width: `${p.pct * 0.7}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="lp-preview-card lp-preview-ai">
        <div className="lp-preview-card-header">
          <span className="lp-preview-label">AI FORECAST</span>
          <span className="lp-ai-pulse">
            <span className="lp-ai-dot" />
            96% ACCURACY
          </span>
        </div>
        <div className="lp-preview-value" style={{ fontSize: 22 }}>₹15.2M</div>
        <div className="lp-preview-sub">Projected next quarter</div>
        <div className="lp-forecast-bars">
          {[65, 78, 88, 96, 100, 108, 115].map((h, i) => (
            <div key={i} className="lp-forecast-bar" style={{ height: `${h * 0.5}px`, opacity: i < 5 ? 1 : 0.5, background: i < 5 ? 'var(--primary-green)' : 'rgba(0,230,118,0.4)' }} />
          ))}
        </div>
      </div>

      <div className="lp-preview-card lp-preview-kpi-row">
        {[
          { label: 'Active Leads', value: '1,284', color: '#00E676' },
          { label: 'Target %', value: '112%', color: '#FFD700' },
          { label: 'Reps Active', value: '248', color: '#00C853' },
        ].map(k => (
          <div key={k.label} className="lp-mini-kpi">
            <div className="lp-mini-kpi-value" style={{ color: k.color }}>{k.value}</div>
            <div className="lp-mini-kpi-label">{k.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Main Landing Page ──────────────────────────────────────── */
export default function LandingPage() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const features = [
    { icon: '📊', title: 'Revenue Intelligence', description: 'Real-time revenue tracking with AI-powered predictions and trend analysis across all territories.' },
    { icon: '🏆', title: 'Salesperson Analytics', description: 'Deep-dive performance metrics, activity tracking, and behavioral insights for every rep.' },
    { icon: '🗺️', title: 'Territory Insights', description: 'Geospatial heat maps, regional benchmarks, and territory optimization powered by ML.' },
    { icon: '🤖', title: 'AI Forecasting', description: 'Neural network-backed revenue forecasting with 96%+ accuracy and confidence intervals.' },
    { icon: '💰', title: 'Commission Tracking', description: 'Automated incentive calculation, real-time commission dashboards, and payout management.' },
    { icon: '📈', title: 'Performance Leaderboards', description: 'Gamified leaderboards that drive competition and surface your highest-potential reps.' },
    { icon: '📋', title: 'Interactive Reports', description: 'Executive-grade PDF and live reports with custom KPIs, exportable charts, and drill-down.' },
    { icon: '🔮', title: 'Predictive Analytics', description: 'Lead scoring, churn prediction, and deal velocity models that tell you what happens next.' },
  ];

  return (
    <div className="lp-root">
      {/* Matrix Rain Background */}
      <div className="lp-matrix-bg">
        <MatrixRain fontSize={14} color="#00E676" characters="01₹$€£¥" fadeOpacity={0.04} speed={0.6} />
      </div>

      {/* Floating Shapes */}
      <FloatingShape className="lp-shape lp-shape-1" />
      <FloatingShape className="lp-shape lp-shape-2" />
      <FloatingShape className="lp-shape lp-shape-3" />
      <FloatingShape className="lp-shape lp-shape-4" />
      <FloatingShape className="lp-shape lp-shape-5" />

      {/* NAV */}
      <nav className={`lp-nav ${scrolled ? 'lp-nav-scrolled' : ''}`}>
        <div className="lp-nav-inner">
          <div className="lp-nav-logo">
            <div className="lp-logo-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/>
                <polyline points="16 7 22 7 22 13"/>
              </svg>
            </div>
            <span className="lp-logo-text"><span>Sales</span>Pulse AI</span>
          </div>
          <div className="lp-nav-links">
            <a href="#features" className="lp-nav-link">Features</a>
            <a href="#kpis" className="lp-nav-link">Analytics</a>
            <a href="#trust" className="lp-nav-link">Enterprise</a>
            <button className="lp-login-btn" onClick={() => navigate('/login')}>
              <span>Login</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
            </button>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="lp-hero">
        <div className="lp-hero-inner">
          <div className="lp-hero-left">
            {/* Badge */}
            <div className="lp-badge">
              <span className="lp-badge-dot" />
              <span>AI-Powered Revenue Intelligence · Live Analytics Platform</span>
            </div>

            {/* Headline */}
            <h1 className="lp-hero-title">
              <span className="lp-hero-line1">Transform Sales Data</span>
              <span className="lp-hero-line2">
                Into <span className="lp-gradient-text">Revenue</span>
              </span>
              <span className="lp-hero-line3 lp-gradient-text">Intelligence.</span>
            </h1>

            {/* Description */}
            <p className="lp-hero-desc">
              SalesPulse AI helps organizations monitor salesperson performance, forecast revenue,
              track targets, analyze territories, and unlock AI-powered growth insights in real time.
            </p>

            {/* CTAs */}
            <div className="lp-hero-ctas">
              <button className="lp-cta-primary" onClick={() => navigate('/login')}>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
                Start Analytics
              </button>
              <button className="lp-cta-secondary" onClick={() => navigate('/login')}>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                View Demo
              </button>
            </div>

            {/* Social Proof */}
            <div className="lp-social-proof">
              <div className="lp-avatars">
                {['A','P','R','S','M'].map((l,i) => (
                  <div key={i} className="lp-avatar" style={{ background: i % 2 === 0 ? 'rgba(0,230,118,0.3)' : 'rgba(255,215,0,0.3)', zIndex: 5-i }}>
                    {l}
                  </div>
                ))}
              </div>
              <span className="lp-social-text">Trusted by <strong>248+ revenue teams</strong> worldwide</span>
            </div>
          </div>

          {/* Dashboard Preview */}
          <div className="lp-hero-right">
            <DashboardPreview />
          </div>
        </div>
      </section>

      {/* KPIs */}
      <section id="kpis" className="lp-kpis">
        <div className="lp-section-inner">
          <div className="lp-section-badge">Live Platform Metrics</div>
          <h2 className="lp-section-title">Real Numbers. Real Impact.</h2>
          <p className="lp-section-sub">Updated in real-time from active deployments across enterprise sales teams.</p>
          <div className="lp-kpi-grid">
            <KpiCard label="Revenue Generated" value="12.8" prefix="₹" suffix="M" color="#00E676" icon="💎" change="18.5% this quarter" />
            <KpiCard label="Target Achievement" value="112" suffix="%" color="#FFD700" icon="🏆" change="vs last period" />
            <KpiCard label="Salespersons Tracked" value="248" color="#00C853" icon="👥" change="32 new this month" />
            <KpiCard label="Forecast Accuracy" value="96" suffix="%" color="#00E676" icon="🤖" change="AI-powered" />
            <KpiCard label="Customer Retention" value="89" suffix="%" color="#FFD700" icon="🔒" change="industry avg 76%" />
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="lp-features">
        <div className="lp-section-inner">
          <div className="lp-section-badge">Platform Capabilities</div>
          <h2 className="lp-section-title">Everything Revenue Teams Need</h2>
          <p className="lp-section-sub">Built for enterprise sales directors, revenue leaders, and C-suite executives who demand precision.</p>
          <div className="lp-feature-grid">
            {features.map((f, i) => (
              <FeatureCard key={f.title} {...f} delay={i * 60} />
            ))}
          </div>
        </div>
      </section>

      {/* TRUST */}
      <section id="trust" className="lp-trust">
        <div className="lp-section-inner">
          <div className="lp-section-badge">Enterprise Trust</div>
          <h2 className="lp-section-title">Trusted by Revenue-Driven Teams</h2>
          <p className="lp-section-sub">Powering analytics for enterprise sales organizations, financial institutions, and Fortune 500 companies.</p>
          <div className="lp-trust-logos">
            {['Enterprise Sales','Financial Analytics','SaaS Revenue','B2B Intelligence','Growth Teams','Revenue Ops'].map((name) => (
              <div key={name} className="lp-trust-logo">{name}</div>
            ))}
          </div>
          <div className="lp-testimonial-grid">
            {[
              { quote: "SalesPulse AI transformed how we track rep performance. Our forecast accuracy jumped from 71% to 96% in one quarter.", name: "Arjun Mehta", role: "VP of Sales, TechCorp India" },
              { quote: "The AI insights panel surfaces opportunities we would have completely missed. It's like having a Goldman Sachs analyst on our team.", name: "Priya Sharma", role: "Chief Revenue Officer, GrowthBase" },
              { quote: "Best enterprise analytics platform we've deployed. The leaderboard feature alone increased our team's revenue by 22%.", name: "Rahul Singh", role: "Regional Director, SalesForce Plus" },
            ].map((t, i) => (
              <div key={i} className="lp-testimonial">
                <div className="lp-quote-icon">❝</div>
                <p className="lp-quote-text">{t.quote}</p>
                <div className="lp-quote-author">
                  <div className="lp-quote-avatar">{t.name[0]}</div>
                  <div>
                    <div className="lp-quote-name">{t.name}</div>
                    <div className="lp-quote-role">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="lp-cta-section">
        <div className="lp-section-inner lp-cta-content">
          <div className="lp-cta-glow" />
          <div className="lp-section-badge">Get Started Today</div>
          <h2 className="lp-cta-headline">
            Ready to Transform Your<br /><span className="lp-gradient-text">Revenue Intelligence?</span>
          </h2>
          <p className="lp-section-sub" style={{ maxWidth: 560, margin: '0 auto 40px' }}>
            Join hundreds of enterprise sales teams already using SalesPulse AI to track performance,
            forecast revenue, and unlock AI-driven growth opportunities.
          </p>
          <div className="lp-hero-ctas" style={{ justifyContent: 'center' }}>
            <button className="lp-cta-primary" onClick={() => navigate('/login')}>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
              Enter Platform
            </button>
            <button className="lp-cta-secondary" onClick={() => navigate('/login')}>
              Schedule Demo
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="lp-nav-logo">
            <div className="lp-logo-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/>
                <polyline points="16 7 22 7 22 13"/>
              </svg>
            </div>
            <span className="lp-logo-text"><span>Sales</span>Pulse AI</span>
          </div>
          <p className="lp-footer-copy">© 2024 SalesPulse AI. Enterprise Revenue Intelligence Platform. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
