import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { kv } from '@vercel/kv';

export async function getServerSideProps({ params }) {
  const link = await kv.get(`link:${params.slug}`);
  if (!link || !link.active) {
    return { notFound: true };
  }
  return { props: { slug: params.slug } };
}

export default function VerifyPage({ slug }) {
  const router = useRouter();
  const [status, setStatus] = useState('pending');
  const [message, setMessage] = useState('Waiting for verification…');

  useEffect(() => {
    window.onTurnstileSuccess = async (token) => {
      setStatus('verifying');
      setMessage('Verifying…');
      try {
        const res = await fetch('/api/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, slug }),
        });
        const data = await res.json();
        if (!res.ok) {
          setStatus('error');
          setMessage(data.error || 'Verification failed. Please refresh and try again.');
          return;
        }
        setStatus('success');
        setMessage('Verified! Redirecting…');
        setTimeout(() => {
          window.location.href = data.destUrl;
        }, 600);
      } catch (e) {
        setStatus('error');
        setMessage('Something went wrong. Please refresh and try again.');
      }
    };
    window.onTurnstileError = () => {
      setStatus('error');
      setMessage('Verification failed. Please refresh and try again.');
    };
  }, [slug]);

  return (
    <>
      <Head>
        <title>Verification required</title>
        <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
      </Head>
      <div style={styles.body}>
        <div style={styles.card}>
          <div style={styles.iconWrap}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ transform: 'rotate(-45deg)' }}>
              <path d="M12 2L4 5V11C4 16.5 7.5 21.5 12 23C16.5 21.5 20 16.5 20 11V5L12 2Z" stroke="#4f46e5" strokeWidth="1.6" strokeLinejoin="round"/>
              <path d="M9 12.5L11 14.5L15 10" stroke="#4f46e5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <h1 style={styles.h1}>Verification required</h1>
          <p style={styles.sub}>Please complete the quick check below to confirm you&apos;re human. You&apos;ll be redirected automatically once verified.</p>

          <div
            className="cf-turnstile"
            data-sitekey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
            data-callback="onTurnstileSuccess"
            data-error-callback="onTurnstileError"
            style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}
          />

          <p style={{ ...styles.status, color: status === 'success' ? '#059669' : status === 'error' ? '#dc2626' : '#6b7280' }}>
            {message}
          </p>

          <div style={styles.footer}>🔒 Secured by <strong style={{ color: '#6366f1' }}>Cloudflare Turnstile</strong></div>
        </div>
      </div>
    </>
  );
}

const styles = {
  body: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    background: 'linear-gradient(135deg, #c7d2fe 0%, #e0e7ff 35%, #fae8ff 70%, #fbcfe8 100%)',
  },
  card: {
    background: 'rgba(255,255,255,0.85)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255,255,255,0.5)',
    borderRadius: 24,
    padding: '48px 40px',
    maxWidth: 420,
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 20px 60px rgba(99,102,241,0.15)',
  },
  iconWrap: {
    width: 88, height: 88, margin: '0 auto 28px', borderRadius: 22,
    background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
    transform: 'rotate(45deg)', boxShadow: '0 8px 24px rgba(79,70,229,0.15)',
    border: '1.5px solid rgba(79,70,229,0.25)',
  },
  h1: { fontSize: 24, fontWeight: 700, color: '#1e1b4b', margin: '0 0 12px' },
  sub: { fontSize: 15, color: '#6b7280', margin: '0 0 28px', lineHeight: 1.6 },
  status: { fontSize: 13.5, fontWeight: 600, margin: '4px 0 0', minHeight: 20 },
  footer: { marginTop: 24, paddingTop: 20, borderTop: '1px solid rgba(107,114,128,0.15)', fontSize: 12.5, color: '#9ca3af' },
};
