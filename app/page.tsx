'use client';

import { useEffect, useState } from 'react';

type FeedItem = {
  id: string;
  title: string;
  clientName: string;
  postDate: string | null;
  mediaUrl: string | null;
  mediaType: 'image' | 'video' | null;
  caption: string | null;
};

function formatDate(input: string | null) {
  if (!input) return '';
  const date = new Date(input);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric'
  }).format(date);
}

export default function Page() {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [client, setClient] = useState('');
  const [secret, setSecret] = useState('');
  const [title, setTitle] = useState('Feed Preview');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextClient = params.get('client') || '';
    const nextSecret = params.get('secret') || '';
    const nextTitle = params.get('title') || `${nextClient} Feed Preview`;

    setClient(nextClient);
    setSecret(nextSecret);
    setTitle(nextTitle);
  }, []);

  useEffect(() => {
    async function run() {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(
          `/api/feed?client=${encodeURIComponent(client)}${secret ? `&secret=${encodeURIComponent(secret)}` : ''}`
        );
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load preview');
        setItems(data.items || []);
      } catch (err: any) {
        setError(err.message || 'Could not load preview');
      } finally {
        setLoading(false);
      }
    }

    if (!client) return;
    run();
  }, [client, secret]);

  useEffect(() => {
    if (!client) {
      setLoading(false);
      setError('Missing client in URL');
    }
  }, [client]);

  return (
    <main style={{ fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif', padding: 16 }}>
      <div
        style={{
          maxWidth: 420,
          margin: '0 auto',
          border: '1px solid #e5e7eb',
          borderRadius: 20,
          overflow: 'hidden',
          background: '#fff'
        }}
      >
        <div style={{ padding: 14, borderBottom: '1px solid #e5e7eb' }}>
          <div style={{ fontSize: 16, fontWeight: 700 }}>{title}</div>
          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{client}</div>
        </div>

        {loading && <div style={{ padding: 16, fontSize: 14 }}>Loading preview…</div>}
        {error && <div style={{ padding: 16, fontSize: 14, color: '#b91c1c' }}>{error}</div>}

        {!loading && !error && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 2,
              maxHeight: 520,
              overflowY: 'auto',
              background: '#f3f4f6'
            }}
          >
            {items.map((item) => (
              <div
                key={item.id}
                title={`${item.title}${item.postDate ? ` • ${formatDate(item.postDate)}` : ''}`}
                style={{
                  position: 'relative',
                  aspectRatio: '1 / 1',
                  background: '#e5e7eb'
                }}
              >
                {item.mediaUrl ? (
                  item.mediaType === 'video' ? (
                    <video
                      src={item.mediaUrl}
                      muted
                      playsInline
                      loop
                      controls={false}
                      preload="metadata"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <img
                      src={item.mediaUrl}
                      alt={item.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  )
                ) : null}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    padding: 6,
                    background: 'linear-gradient(transparent, rgba(0,0,0,0.65))',
                    color: '#fff'
                  }}
                >
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {item.title}
                  </div>
                  <div style={{ fontSize: 9, opacity: 0.9 }}>
                    {formatDate(item.postDate)}{item.mediaType === 'video' ? ' • video' : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
