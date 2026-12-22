import { useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { supabase, supabaseConfigured } from '../../lib/supabase';

type Mode = 'password' | 'magic' | 'magic-sent' | 'reset' | 'reset-sent';

function RecoveryConfirmation() {
  const [code] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('code'));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(!code);
  useEffect(() => { window.history.replaceState(window.history.state, '', '/resident/recover'); }, []);
  async function confirm() {
    if (!code || busy) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({ token_hash: code, type: 'recovery' });
      if (error || !data.session) throw new Error();
      window.location.replace('/resident/set-password');
    } catch { setFailed(true); setBusy(false); }
  }
  return <main style={{maxWidth:420,margin:'12vh auto',padding:24}}>
    <h1>Reset resident password</h1>
    {failed ? <p role="alert">This link could not be verified. <Link to="/resident/login">Return to login</Link> and choose Forgot password? to request a new link.</p>
      : <><p>Continue only if you requested this email. This will sign you in to the account that requested the reset.</p>
        <button className="btn btn-primary" disabled={busy} onClick={confirm}>{busy ? 'Checking link…' : 'Continue to password reset'}</button></>}
  </main>;
}

export default function ResidentLogin() {
  if (window.location.pathname === '/resident/recover') return <RecoveryConfirmation />;
  return <LoginForm />;
}

function LoginForm() {
  const { user, residentProfile, staff, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState<Mode>('password');
  const [settleCount, setSettleCount] = useState(0);

  // Wait for auth to fully settle (link-resident API call may still be in progress)
  useEffect(() => {
    if (!loading && user && !residentProfile && !staff && settleCount < 3) {
      const timer = setTimeout(() => setSettleCount(c => c + 1), 1500);
      return () => clearTimeout(timer);
    }
  }, [loading, user, residentProfile, staff, settleCount]);

  if (!loading && residentProfile) return <Navigate to="/resident/dashboard" replace />;

  const authenticatedButNoProfile = !loading && user && !residentProfile && !staff && settleCount >= 3;

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!supabaseConfigured) { setError('System not configured.'); return; }
    setSubmitting(true);
    setError(null);
    try {
      // Use custom endpoint to send branded email (not Supabase default)
      const res = await fetch('/api/send-magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          purpose: mode === 'reset' ? 'resident-reset' : undefined,
          redirectTo: `${window.location.origin}/resident/dashboard`,
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Failed to send login link.');
      else setMode(mode === 'reset' ? 'reset-sent' : 'magic-sent');
    } catch (err: any) {
      setError(err?.message || 'Network error.');
    }
    setSubmitting(false);
  }

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!supabaseConfigured) { setError('System not configured.'); return; }
    setSubmitting(true);
    setError(null);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (err) setError(err.message);
    } catch (err: any) {
      setError(err?.message || 'Network error.');
    }
    setSubmitting(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setError(null);
  }

  function switchMode(m: Mode) {
    setMode(m);
    setError(null);
  }

  const inputStyle = {
    width: '100%', padding: '12px 16px', borderRadius: 10,
    border: '1px solid var(--border)', fontSize: 15,
    marginBottom: 16, outline: 'none', fontFamily: 'var(--font-sans)',
    transition: 'border 0.2s',
  };

  return (
    <div style={{minHeight:'100vh',background:'var(--bg-muted)',display:'flex',alignItems:'center',justifyContent:'center',padding:24}}>
      <div style={{maxWidth:420,width:'100%',background:'white',borderRadius:20,padding:'48px 36px',boxShadow:'0 12px 48px rgba(26,58,92,0.12)',border:'1px solid var(--border)'}}>
        <div style={{textAlign:'center',marginBottom:28}}>
          <img src="/images/academy-logo.webp" alt="MedResearch Academy" style={{height:48,marginBottom:16}} />
          <h1 style={{fontSize:'1.5rem',fontFamily:'var(--font-serif)',color:'var(--primary)',marginBottom:8}}>Resident Portal</h1>
          <p style={{fontSize:13,color:'var(--text-muted)',lineHeight:1.6}}>
            Welcome, study participant. Sign in with your verified resident login email.
          </p>
        </div>

        {(loading || (user && !residentProfile && !staff && settleCount < 3)) ? (
          <div style={{textAlign:'center',padding:'40px 0'}}>
            <div style={{fontSize:28,marginBottom:12}}>⏳</div>
            <div style={{color:'var(--text-muted)',fontSize:14}}>Verifying your account...</div>
          </div>

        ) : user && staff && !residentProfile ? (
          <div role="status">
            <p>Signed in, but no active resident profile could be loaded. If you are also a participant, contact study support before enrolling again.</p>
            <Link to="/dashboard">Staff dashboard</Link> · <Link to="/contact">Study support</Link>
            <button type="button" onClick={handleSignOut}>Sign out</button>
          </div>
        ) : authenticatedButNoProfile ? (
          <div>
            <div style={{background:'#fef3c7',border:'1px solid #fde68a',borderRadius:12,padding:'20px',textAlign:'center',marginBottom:16}}>
              <div style={{fontSize:28,marginBottom:8}}>🔒</div>
              <div style={{fontWeight:700,color:'#92400e',marginBottom:6}}>WHOOP Not Connected</div>
              <div style={{fontSize:13,color:'#92400e',lineHeight:1.6,marginBottom:12}}>
                Signed in as <strong>{user?.email}</strong> but no participant record found. You need to connect your WHOOP band first before logging in.
              </div>
              <Link to="/enroll/whoop" style={{display:'inline-flex',alignItems:'center',justifyContent:'center',gap:8,padding:'12px 24px',borderRadius:8,background:'#92400e',color:'white',fontWeight:600,fontSize:14,textDecoration:'none',width:'100%',maxWidth:280}}>
                Connect WHOOP First →
              </Link>
            </div>
            <button onClick={handleSignOut} className="btn btn-outline" style={{width:'100%',justifyContent:'center'}}>Sign Out</button>
          </div>

        ) : mode === 'magic-sent' || mode === 'reset-sent' ? (
          <div style={{background:'#f0fdf4',border:'1px solid #bbf7d0',borderRadius:12,padding:'20px',textAlign:'center'}}>
            <div style={{fontSize:28,marginBottom:8}}>📧</div>
            <div style={{fontWeight:700,color:'#166534',marginBottom:6}}>Check your email</div>
            <div style={{fontSize:13,color:'#166534',lineHeight:1.6}}>
              {mode === 'reset-sent' ? 'If this email matches an active resident login, a reset link will arrive shortly. Check spam and use only the newest link.' : <>We sent a login link to <strong>{email}</strong>.<br />Click the link to access the resident portal.</>}
              <p><Link to="/contact?subject=Study%20participation%20or%20technical%20support">No email or expired link? Contact study support</Link></p>
            </div>
            <button onClick={() => switchMode('password')} style={{marginTop:16,background:'none',border:'none',color:'var(--primary)',cursor:'pointer',fontSize:13,fontWeight:600}}>
              ← Back to login
            </button>
          </div>

        ) : mode === 'password' ? (
          <form onSubmit={handlePasswordLogin}>
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.05em',marginBottom:6}}>
              Email address
            </label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
              placeholder="your.email@hospital.om" style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'var(--primary)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'} />
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.05em',marginBottom:6}}>
              Password
            </label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••" style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'var(--primary)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'} />
            {error && <div style={{background:'#fef2f2',border:'1px solid #fecaca',borderRadius:8,padding:'10px 14px',fontSize:13,color:'#991b1b',marginBottom:12}}>{error}</div>}
            <button type="submit" disabled={submitting} className="btn btn-primary"
              style={{width:'100%',justifyContent:'center',padding:'14px',fontSize:15,opacity:submitting?0.6:1}}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
            <button type="button" disabled={submitting} onClick={() => switchMode('reset')} style={{width:'100%',marginTop:16,background:'none',border:0,color:'var(--primary)',cursor:'pointer',fontWeight:600}}>Forgot password?</button>
            <button type="button" onClick={() => switchMode('magic')}
              style={{width:'100%',marginTop:10,background:'none',border:'none',color:'var(--primary)',cursor:'pointer',fontSize:13,fontWeight:600}}>
              ← Use magic link instead
            </button>
          </form>

        ) : (
          /* magic link mode (default) */
          <form onSubmit={handleMagicLink}>
            {mode === 'reset' && <p>Reset your password using the email you sign in with. This may differ from your study contact email.</p>}
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.05em',marginBottom:6}}>
              Email address
            </label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
              placeholder="your.email@hospital.om" style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'var(--primary)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'} />
            {error && <div style={{background:'#fef2f2',border:'1px solid #fecaca',borderRadius:8,padding:'10px 14px',fontSize:13,color:'#991b1b',marginBottom:12}}>{error}</div>}
            <button type="submit" disabled={submitting} className="btn btn-primary"
              style={{width:'100%',justifyContent:'center',padding:'14px',fontSize:15,opacity:submitting?0.6:1}}>
              {submitting ? 'Sending...' : mode === 'reset' ? 'Send reset link' : 'Send Login Link'}
            </button>
            <button type="button" onClick={() => switchMode('password')}
              style={{width:'100%',marginTop:10,background:'none',border:'none',color:'var(--primary)',cursor:'pointer',fontSize:13,fontWeight:600}}>
              Sign in with password instead
            </button>
          </form>
        )}

        <div style={{background:'#ecfdf5',border:'1px solid #a7f3d0',borderRadius:12,padding:'16px 18px',marginTop:20,textAlign:'center'}}>
          <div style={{fontSize:13,color:'#065f46',lineHeight:1.6}}>
            <strong>New participant?</strong> You must connect your WHOOP band before logging in.
          </div>
          <Link to="/enroll/whoop" style={{display:'inline-flex',alignItems:'center',gap:6,marginTop:8,fontSize:13,fontWeight:600,color:'#065f46',textDecoration:'underline'}}>
            Connect WHOOP & Enroll →
          </Link>
        </div>

        <div style={{textAlign:'center',marginTop:16,fontSize:13,color:'var(--text-muted)'}}>
          Research team member?{' '}
          <Link to="/login" style={{color:'var(--primary)',fontWeight:600}}>Staff login →</Link>
        </div>
      </div>
    </div>
  );
}
