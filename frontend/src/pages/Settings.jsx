import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';

export default function Settings() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [activeAccount, setActiveAccount] = useState(0);
  const [expandedAccount, setExpandedAccount] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(api('/api/user'), { cache: 'no-store' });
        if (r.ok) {
          const d = await r.json();
          setUsername(d.username || '');
          setEmail(d.email || '');
          setAccounts(d.accounts || []);
          setActiveAccount(d.active_account || 0);
        }
      } catch (e) {
        console.error('Failed to load user settings', e);
      }
    })();
  }, []);

  async function save() {
    try {
      if (username.trim()) localStorage.setItem('userName', username.trim());
      localStorage.setItem('userEmail', email || '');
      
      await fetch(api('/api/user'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          username: username.trim(), 
          email,
          accounts,
          active_account: activeAccount
        })
      });
      navigate('/dashboard');
    } catch (e) {
      console.error('Failed to save settings', e);
    }
  }

  function addAccount() {
    const newAcc = { name: 'New Account', gmail_user: '', gmail_pass: '', groq_key: '' };
    setAccounts([...accounts, newAcc]);
    setExpandedAccount(accounts.length); // Expand the newly added account
  }

  function removeAccount(idx) {
    const next = accounts.filter((_, i) => i !== idx);
    setAccounts(next);
    if (activeAccount >= next.length && next.length > 0) setActiveAccount(next.length - 1);
  }

  function updateAccount(idx, field, val) {
    const next = [...accounts];
    next[idx] = { ...next[idx], [field]: val };
    setAccounts(next);
  }

  function logout() {
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    window.dispatchEvent(new CustomEvent('auth-change'));
    navigate('/login');
  }

  return (
    <div className="container" style={{ maxWidth: '1000px' }}>
      <h2 className="page-title">Settings</h2>
      
      <section className="card" style={{ padding: '24px 32px', background: '#062F34', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px' }}>
        <h3 style={{ fontSize: '20px', marginBottom: '24px', color: '#ffffff' }}>Profile</h3>
        <div className="field" style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ color: '#ffffff', fontWeight: '600', fontSize: '14px' }}>Display Name</span>
          <input 
            className="input" 
            value={username} 
            onChange={e => setUsername(e.target.value)} 
            placeholder="User" 
            style={{ background: '#041f22', border: 'none', borderRadius: '10px', padding: '14px 20px', color: 'var(--primary)' }}
          />
        </div>
        <div className="field" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ color: '#ffffff', fontWeight: '600', fontSize: '14px' }}>Personal Email</span>
          <input 
            className="input" 
            type="email" 
            value={email} 
            onChange={e => setEmail(e.target.value)} 
            placeholder="Enter email" 
            style={{ background: '#041f22', border: 'none', borderRadius: '10px', padding: '14px 20px', color: 'var(--primary)' }}
          />
        </div>
      </section>

      <section className="card" style={{ marginTop: 24, padding: '24px 32px', background: '#062F34', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: '20px', color: '#ffffff' }}>Service Accounts</h3>
          <button className="btn" onClick={addAccount} style={{ 
            background: 'transparent', 
            border: '1px solid var(--primary)', 
            color: 'var(--primary)',
            padding: '10px',
            fontSize: '13px'
          }}>+ Add Account</button>
        </div>
        
        {accounts.length === 0 && <div className="muted">No service accounts added. Using system defaults from .env if available.</div>}
        
        {accounts.map((acc, idx) => (
          <div key={idx} className={`account-item ${activeAccount === idx ? 'active' : ''}`} style={{ 
            border: '1px solid rgba(255,255,255,0.1)', 
            borderRadius: '12px', 
            padding: '16px 20px', 
            marginBottom: 16,
            background: activeAccount === idx ? 'rgba(0, 242, 234, 0.03)' : 'transparent',
            borderColor: activeAccount === idx ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
            cursor: 'default'
          }}>
            <div 
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
              onClick={() => setExpandedAccount(expandedAccount === idx ? null : idx)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
                <span style={{ fontSize: 14, transform: expandedAccount === idx ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s', color: 'var(--primary)' }}>▶</span>
                <input 
                  className="input" 
                  style={{ fontWeight: '600', width: 'auto', border: 'none', background: 'transparent', padding: 0, cursor: 'text', color: '#ffffff', fontSize: '15px' }} 
                  value={acc.name} 
                  onChange={e => updateAccount(idx, 'name', e.target.value)} 
                  onClick={e => e.stopPropagation()} 
                />
              </div>
              <div style={{ display: 'flex', gap: 12 }} onClick={e => e.stopPropagation()}>
                <button 
                  className="btn" 
                  style={{ 
                    background: activeAccount === idx ? '#3498db' : 'transparent', 
                    color: activeAccount === idx ? '#ffffff' : '#3498db',
                    border: 'none',
                    padding: '6px 20px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontWeight: '600'
                  }}
                  onClick={() => setActiveAccount(idx)}
                >
                  {activeAccount === idx ? 'Active' : 'Select'}
                </button>
                <button 
                  className="btn" 
                  style={{ 
                    color: '#ff4d4d', 
                    border: '1px solid #ff4d4d',
                    background: 'transparent',
                    padding: '6px 16px',
                    borderRadius: '10px',
                    fontSize: '13px'
                  }} 
                  onClick={() => removeAccount(idx)}
                >
                  Remove
                </button>
              </div>
            </div>
            
            {expandedAccount === idx && (
              <div style={{ marginTop: 16, borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Gmail User</div>
                    <input className="input" style={{ background: '#041f22', border: 'none' }} value={acc.gmail_user} onChange={e => updateAccount(idx, 'gmail_user', e.target.value)} placeholder="email@gmail.com" />
                  </div>
                  <div>
                    <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>App Password</div>
                    <input className="input" style={{ background: '#041f22', border: 'none' }} type="password" value={acc.gmail_pass} onChange={e => updateAccount(idx, 'gmail_pass', e.target.value)} placeholder="App Password" />
                  </div>
                </div>
                <div style={{ marginTop: 12 }}>
                  <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Groq API Key</div>
                  <input className="input" style={{ background: '#041f22', border: 'none' }} type="password" value={acc.groq_key} onChange={e => updateAccount(idx, 'groq_key', e.target.value)} placeholder="xai-..." />
                </div>
              </div>
            )}
          </div>
        ))}
      </section>

      <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
        <button className="btn btn-primary" onClick={save} style={{ padding: '12px 24px', borderRadius: '10px' }}>Save All Settings</button>
        <button className="btn" onClick={logout} style={{ padding: '12px 24px', borderRadius: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: '#ffffff' }}>Logout</button>
      </div>
    </div>
  );
}
