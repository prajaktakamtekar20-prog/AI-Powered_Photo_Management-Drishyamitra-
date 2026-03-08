import React, { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export default function History() {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ total_shared: 0 });
  const [filter, setFilter] = useState('All');

  const loadData = async () => {
    try {
      const [lRes, sRes] = await Promise.all([
        fetch(api('/api/email-log'), { cache: 'no-store' }),
        fetch(api('/api/stats'), { cache: 'no-store' })
      ]);
      
      if (lRes.ok) {
        const data = await lRes.json();
        setLogs(Array.isArray(data) ? data : []);
      }
      
      if (sRes.ok) {
        const sData = await sRes.json();
        setStats({ total_shared: sData.shared || 0 });
      }
    } catch (e) {
      console.error('Failed to load history', e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  async function handleDelete(logId) {
    if (!window.confirm('Are you sure you want to delete this delivery record?')) return;
    try {
      const r = await fetch(api(`/api/email-log/${logId}`), { method: 'DELETE' });
      if (r.ok) {
        loadData();
      }
    } catch (e) {
      console.error('Failed to delete log', e);
    }
  }

  const counts = {
    All: logs.length,
    Email: logs.filter(l => l.to && l.to.includes('@')).length
  };

  const filteredLogs = logs.filter(l => {
    if (filter === 'All') return true;
    if (filter === 'Email') return l.to && l.to.includes('@');
    return true;
  });

  return (
    <div className="container history-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, fontSize: '28px' }}>Delivery History</h2>
          <div className="muted" style={{ fontSize: '16px', marginTop: 8 }}>Track all your photo deliveries</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ color: '#a3b1b5', fontSize: '18px' }}>Total Shared: </span>
          <span style={{ fontSize: '28px', fontWeight: 'bold', color: 'var(--primary)', marginLeft: 8 }}>{stats.total_shared}</span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 32 }}>
        {['All', 'Email'].map(t => (
          <button 
            key={t} 
            className="btn" 
            onClick={() => setFilter(t)}
            style={{ 
              background: filter === t ? 'var(--primary)' : 'rgba(6, 47, 52, 0.8)', 
              color: filter === t ? '#013C42' : 'var(--primary)',
              border: 'none',
              padding: '10px 24px',
              borderRadius: '10px',
              fontWeight: '600',
              fontSize: '14px'
            }}
          >
            {t} ({counts[t]})
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {filteredLogs.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48, background: '#062F34' }}>
            <div className="muted">No delivery history found.</div>
          </div>
        ) : (
          filteredLogs.map((log, i) => (
            <div key={i} className="card" style={{ 
              display: 'flex', 
              alignItems: 'center', 
              padding: '20px 24px', 
              background: '#062F34',
              borderRadius: '16px',
              border: '1px solid rgba(255,255,255,0.05)',
              position: 'relative'
            }}>
              <div style={{ 
                width: 52, 
                height: 52, 
                borderRadius: '12px', 
                background: 'rgba(255,255,255,0.05)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                marginRight: 20,
                fontSize: '24px'
              }}>
                📧
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '700', fontSize: '18px', color: '#ffffff', marginBottom: 4 }}>Email Delivery</div>
                <div style={{ color: '#a3b1b5', fontSize: '14px', marginBottom: 8 }}>To: {log.to || 'Unknown'}</div>
                <div style={{ display: 'flex', gap: 20, color: '#a3b1b5', fontSize: '13px' }}>
                  <span>📦 {log.count} photos</span>
                  <span>🕒 {log.sent_on}</span>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
                <div style={{ 
                  background: log.emailed ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  color: log.emailed ? '#22c55e' : '#ef4444',
                  padding: '4px 12px',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  border: `1px solid ${log.emailed ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`
                }}>
                  {log.emailed ? 'SENT' : 'FAILED'}
                </div>
                {log.id && (
                  <button 
                    className="btn" 
                    onClick={() => handleDelete(log.id)}
                    style={{ 
                      padding: '4px 12px', 
                      fontSize: '13px', 
                      background: 'transparent',
                      border: '1px solid #ef4444',
                      color: '#ef4444',
                      borderRadius: '10px'
                    }}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
