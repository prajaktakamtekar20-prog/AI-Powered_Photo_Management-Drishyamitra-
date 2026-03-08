import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as faceapi from '@vladmandic/face-api';

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

function FaceOverlay({ boxes, hovered, width, height, onHover }) {
  return (
    <div style={{ position: 'relative', width, height }}>
      {boxes.map((b, i) => (
        <div
          key={i}
          onMouseEnter={() => onHover(i)}
          onMouseLeave={() => onHover(-1)}
          style={{
            position: 'absolute',
            left: b.x,
            top: b.y,
            width: b.w,
            height: b.h,
            border: `2px solid ${hovered === i ? '#22c55e' : 'transparent'}`,
            boxShadow: hovered === i ? '0 0 0 2px rgba(34,197,94,.25)' : 'none',
            borderRadius: 6,
            pointerEvents: 'auto',
            transition: 'border-color 0.2s ease-in-out'
          }}
        />
      ))}
    </div>
  );
}

export default function LabelFaces() {
  const navigate = useNavigate();
  const imgRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [src, setSrc] = useState('');
  const [boxes, setBoxes] = useState([]);
  const [hovered, setHovered] = useState(-1);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [viewSize, setViewSize] = useState({ w: 0, h: 0 });
  const [editingIdx, setEditingIdx] = useState(-1);

  const stats = {
    total: results.length,
    labeled: results.filter(r => r.name !== 'Unknown').length,
    unlabeled: results.filter(r => r.name === 'Unknown').length
  };

  useEffect(() => {
    (async () => {
      try {
        await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
        await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
        await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
        setReady(true);
      } catch {
        setReady(false);
      }
    })();
  }, []);

  async function buildLabeledDescriptors() {
    const r = await fetch('/api/people');
    const people = await r.json();
    const entries = [];
    for (const p of people) {
      if (!p.profileImage) continue;
      const img = await faceapi.fetchImage(p.profileImage);
      const det = await faceapi
        .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();
      if (det && det.descriptor) {
        entries.push({ name: p.name, descriptor: det.descriptor, profileImage: p.profileImage });
      }
    }
    return entries;
  }

  function toViewBox(bb, naturalW, naturalH, viewW, viewH) {
    const sx = viewW / naturalW;
    const sy = viewH / naturalH;
    return { x: bb.x * sx, y: bb.y * sy, w: bb.width * sx, h: bb.height * sy };
  }

  async function extractFace(img, box) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 120;
    canvas.height = 120;
    ctx.drawImage(img, box.x, box.y, box.width, box.height, 0, 0, 120, 120);
    return canvas.toDataURL();
  }

  async function detect(fileUrl) {
    if (!ready) return;
    setLoading(true);
    try {
      const img = imgRef.current;
      if (!img) return;
      const dets = await faceapi
        .detectAllFaces(img, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptors();
      const labeled = await buildLabeledDescriptors();
      const out = [];
      const visBoxes = [];
      const vw = img.clientWidth;
      const vh = img.clientHeight;
      for (const d of dets) {
        let bestName = 'Unknown';
        let bestDist = 1;
        let bestImg = null;
        for (const e of labeled) {
          const dist = faceapi.euclideanDistance(d.descriptor, e.descriptor);
          if (dist < bestDist) {
            bestDist = dist;
            bestName = e.name;
            bestImg = e.profileImage;
          }
        }
        const conf = bestName !== 'Unknown' ? 1 : 0;
        const faceThumb = await extractFace(img, d.detection.box);
        out.push({ name: bestName, confidence: conf, profileImage: bestImg, faceThumb });
        visBoxes.push(toViewBox(d.detection.box, img.naturalWidth, img.naturalHeight, vw, vh));
      }
      setViewSize({ w: vw, h: vh });
      setBoxes(visBoxes);
      setResults(out);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <button className="btn btn-primary" onClick={() => navigate('/people')} style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>←</span> Back
        </button>
        <h2 className="page-title" style={{ margin: 0 }}>Label Faces</h2>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
        <div className="stat" style={{ padding: '12px' }}>
          <div className="stat-value" style={{ fontSize: '20px' }}>{stats.total}</div>
          <div className="stat-label">Total Faces</div>
        </div>
        <div className="stat" style={{ padding: '12px', borderColor: '#db2777' }}>
          <div className="stat-value" style={{ fontSize: '20px', color: '#db2777' }}>{stats.labeled}</div>
          <div className="stat-label">Labeled</div>
        </div>
        <div className="stat" style={{ padding: '12px', borderColor: '#ef4444' }}>
          <div className="stat-value" style={{ fontSize: '20px', color: '#ef4444' }}>{stats.unlabeled}</div>
          <div className="stat-label">Unlabeled</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        <div>
          <div className="card" style={{ padding: 12, marginBottom: 12, textAlign: 'center' }}>
            <div 
              onClick={() => document.getElementById('lf-uploader').click()} 
              style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
            >
              <div style={{ fontSize: '20px' }}>📷</div>
              <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--primary)' }}>{src ? 'Change Photo' : 'Upload Photo'}</div>
            </div>
          </div>
          <input
            id="lf-uploader"
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={e => {
              const f = e.target.files?.[0];
              if (!f) return;
              const url = URL.createObjectURL(f);
              setSrc(url);
              // Small delay to ensure image element exists
              setTimeout(() => detect(url), 100);
            }}
          />
          {src ? (
            <div style={{ position: 'relative' }}>
              <img
                ref={imgRef}
                src={src}
                alt=""
                style={{ width: '100%', maxHeight: 520, objectFit: 'contain', display: 'block', borderRadius: 12 }}
                onLoad={() => detect(src)}
              />
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                <FaceOverlay boxes={boxes} hovered={hovered} width={viewSize.w} height={viewSize.h} onHover={setHovered} />
              </div>
            </div>
          ) : (
            <div className="card" style={{ height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#041f22', border: '1px dashed var(--border)' }}>
               <div className="muted">Upload a photo to see faces</div>
            </div>
          )}
        </div>
        <div className="card" style={{ alignSelf: 'start', padding: '16px 12px', background: '#126e82', border: 'none' }}>
          <div style={{ color: '#ffffff', fontWeight: '500', fontSize: '14px', marginBottom: '16px', textAlign: 'center' }}>Hover a face to highlight it</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {results.length === 0 && !loading && (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontWeight: '500', color: '#ffffff', fontSize: '14px' }}>No faces detected yet</div>
              </div>
            )}
            {results.map((r, i) => (
              <div 
                key={i} 
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(-1)}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 12, 
                  padding: '10px', 
                  borderRadius: '12px', 
                  background: 'rgba(255,255,255,0.05)',
                  border: `1px solid ${hovered === i ? '#22c55e' : 'rgba(255,255,255,0.1)'}`,
                  transition: 'all 0.2s'
                }}
              >
                <img 
                  src={r.faceThumb || r.profileImage} 
                  alt="" 
                  style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', border: '1px solid rgba(255,255,255,0.2)' }} 
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '600', color: '#ffffff', fontSize: '14px' }}>{r.name}</div>
                  <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)' }}>Confidence: 100%</div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                   <button className="btn" style={{ padding: '4px 10px', fontSize: '11px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff' }}>Edit</button>
                   <button className="btn" style={{ padding: '4px 6px', fontSize: '11px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,77,77,0.3)', color: '#ff4d4d' }}>🗑️</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
