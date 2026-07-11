import { useEffect, useState } from 'react';

export default function Dashboard() {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [destUrl, setDestUrl] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [error, setError] = useState('');
  const [copiedSlug, setCopiedSlug] = useState('');
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
    loadLinks();
  }, []);

  async function loadLinks() {
    setLoading(true);
    const res = await fetch('/api/links');
    const data = await res.json();
    setLinks(data.links || []);
    setLoading(false);
  }

  async function createLink(e) {
    e.preventDefault();
    setError('');
    if (!destUrl.trim()) { setError('Enter a destination URL.'); return; }

    const res = await fetch('/api/links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ destUrl, customSlug }),
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error || 'Something went wrong.');
      return;
    }

    setLinks((prev) => [data.link, ...prev]);
    setDestUrl('');
    setCustomSlug('');
  }

  async function deleteLink(slug) {
    await fetch('/api/links', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug }),
    });
    setLinks((prev) => prev.filter((l) => l.slug !== slug));
  }

  async function toggleActive(slug, active) {
    const res = await fetch('/api/links', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, active: !active }),
    });
    const data = await res.json();
    if (res.ok) {
      setLinks((prev) => prev.map((l) => (l.slug === slug ? data.link : l)));
    }
  }

  function copyLink(slug) {
    const url = `${origin}/${slug}`;
    if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(''), 1500);
  }

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '40px 16px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 600, margin: '0 0 4px', color: '#111827' }}>Protected links</h1>
        <p style={{ fontSize: 14, color: '#6b7280', margin: 0 }}>Create and manage verification-gated redirect links.</p>
      </div>

      <form onSubmit={createLink} style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 12, padding: 20, marginBottom: 28 }}>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>Destination URL</label>
          <input
            type="text"
            value={destUrl}
            onChange={(e) => setDestUrl(e.target.value)}
            placeholder="https://example.com/your-page"
            style={{ width: '100%', padding: '10px 12px', fontSize: 14, border: '1px solid #d1d5db', borderRadius: 8, boxSizing: 'border-box' }}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>Custom slug (optional)</label>
          <input
            type="text"
            value={customSlug}
            onChange={(e) => setCustomSlug(e.target.value)}
            placeholder="e.g. my-launch"
            style={{ width: '100%', padding: '10px 12px', fontSize: 14, border: '1px solid #d1d5db', borderRadius: 8, boxSizing: 'border-box' }}
          />
        </div>
        {error && <p style={{ color: '#dc2626', fontSize: 13, margin: '0 0 12px' }}>{error}</p>}
        <button type="submit" style={{ background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 18px', fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>
          Create link
        </button>
      </form>

      <div>
        <h2 style={{ fontSize: 15, fontWeight: 600, color: '#374151', marginBottom: 12 }}>
          Your links {links.length > 0 && `(${links.length})`}
        </h2>

        {loading && <p style={{ fontSize: 14, color: '#9ca3af' }}>Loading…</p>}

        {!loading && links.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9ca3af', fontSize: 14, border: '1px dashed #e5e7eb', borderRadius: 12 }}>
            No links yet. Create your first one above.
          </div>
        )}

        {!loading && links.map((link) => (
          <div key={link.slug} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: '14px 16px', marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>/{link.slug}</span>
                <span style={{ fontSize: 11, fontWeight: 500, padding: '2px 8px', borderRadius: 999, background: link.active ? '#dcfce7' : '#f3f4f6', color: link.active ? '#166534' : '#6b7280' }}>
                  {link.active ? 'Active' : 'Paused'}
                </span>
              </div>
              <p style={{ fontSize: 13, color: '#6b7280', margin: '0 0 2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                → {link.destUrl}
              </p>
              <p style={{ fontSize: 12, color: '#9ca3af', margin: 0 }}>
                {link.clicks} clicks · created {new Date(link.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
              <button onClick={() => copyLink(link.slug)} style={btnStyle}>{copiedSlug === link.slug ? 'Copied' : 'Copy'}</button>
              <button onClick={() => toggleActive(link.slug, link.active)} style={btnStyle}>{link.active ? 'Pause' : 'Resume'}</button>
              <button onClick={() => deleteLink(link.slug)} style={{ ...btnStyle, color: '#dc2626', borderColor: '#fecaca' }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const btnStyle = {
  fontSize: 12, fontWeight: 500, padding: '6px 10px', borderRadius: 6,
  border: '1px solid #d1d5db', background: '#fff', color: '#374151', cursor: 'pointer',
};
