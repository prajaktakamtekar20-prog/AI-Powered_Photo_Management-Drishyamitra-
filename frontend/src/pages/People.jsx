import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function People() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const load = async () => {
    const r = await fetch('/api/people');
    const d = await r.json();
    setItems(d);
  };

  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      const r = await fetch('/api/people', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
      const d = await r.json();
      if (r.ok) {
        setName('');
        await load();
        navigate(`/people/${d.id}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h2 className="page-title">People</h2>
      <div className="card" style={{ marginBottom: 24, padding: '12px 20px' }}>
        <form onSubmit={create} style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <input 
            className="input" 
            placeholder="New person name" 
            value={name} 
            onChange={e => setName(e.target.value)} 
            style={{ flex: 1, background: 'transparent', border: 'none', borderBottom: '1px solid var(--border)', borderRadius: 0, padding: '8px 0' }}
          />
          <button 
            className="btn btn-primary" 
            disabled={loading}
            style={{ padding: '10px 24px', borderRadius: '10px', height: 'fit-content' }}
          >
            {loading ? 'Creating...' : 'Add Person'}
          </button>
        </form>
      </div>
      <div className="tiles">
        {items.map(p => (
          <Link 
            key={p.id} 
            to={`/people/${p.id}`} 
            className="tile" 
            style={{ 
              alignItems: 'center', 
              textAlign: 'center',
              padding: '24px 16px'
            }}
          >
            <div style={{ 
              width: 100, 
              height: 100, 
              borderRadius: '50%', 
              border: '2px solid #ffffff',
              background: '#041f22', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              overflow: 'hidden', 
              marginBottom: 16 
            }}>
              {p.profileImage ? (
                <img src={p.profileImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontSize: 40 }}>👤</span>
              )}
            </div>
            <div style={{ fontWeight: '700', fontSize: '16px', color: 'var(--primary)', marginBottom: 8 }}>{p.name}</div>
            <div style={{ 
              fontSize: '11px', 
              color: '#a3b1b5', 
              border: '1px solid #a3b1b5', 
              padding: '3px 12px', 
              borderRadius: '12px',
              fontWeight: '500'
            }}>
              {p.count} photos
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
