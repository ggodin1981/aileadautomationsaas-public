import { useEffect, useRef, useState } from 'react';

export function LeadForm({ onLeadCreated }: { onLeadCreated: () => void }) {
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [websiteLabel, setWebsiteLabel] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [widgetReady, setWidgetReady] = useState(false);
  const widgetRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

  useEffect(() => {
    if (!turnstileSiteKey || !widgetRef.current) {
      return;
    }

    let cancelled = false;

    const renderWidget = () => {
      if (cancelled || !widgetRef.current || !window.turnstile || widgetIdRef.current) {
        return false;
      }

      widgetIdRef.current = window.turnstile.render(widgetRef.current, {
        sitekey: turnstileSiteKey,
        theme: 'light',
        size: 'flexible',
        callback: (token) => {
          setTurnstileToken(token);
          setWidgetReady(true);
        },
        'expired-callback': () => {
          setTurnstileToken('');
          setWidgetReady(false);
          setMessage('Verification expired. Please complete the challenge again.');
        },
        'error-callback': () => {
          setTurnstileToken('');
          setWidgetReady(false);
          setMessage('Verification failed to load. Refresh and try again.');
        },
      });

      return true;
    };

    if (renderWidget()) {
      return () => {
        cancelled = true;
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.remove(widgetIdRef.current);
        }
        widgetIdRef.current = null;
      };
    }

    const intervalId = window.setInterval(() => {
      if (renderWidget()) {
        window.clearInterval(intervalId);
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
      }
      widgetIdRef.current = null;
    };
  }, [turnstileSiteKey]);

  function resetFormState() {
    setWebsiteUrl('');
    setWebsiteLabel('');
    setTurnstileToken('');
    setStartedAt(Date.now());
    setWidgetReady(false);

    if (widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!turnstileSiteKey) {
      setMessage('Turnstile is not configured. Set VITE_TURNSTILE_SITE_KEY.');
      return;
    }

    if (!turnstileToken) {
      setMessage('Complete the verification challenge before submitting.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const response = await fetch('/api/lead-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          websiteUrl,
          websiteLabel,
          startedAt,
          turnstileToken,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { message?: string }
        | null;

      if (!response.ok) {
        throw new Error(payload?.message || 'Lead submission failed.');
      }

      resetFormState();
      setMessage(payload?.message || 'Lead submitted successfully. AI processing started.');
      onLeadCreated();
    } catch (error) {
      console.error(error);
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.reset(widgetIdRef.current);
      }
      setTurnstileToken('');
      setWidgetReady(false);
      setMessage(
        error instanceof Error
          ? error.message
          : 'Something went wrong while submitting the lead.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        border: '1px solid #d1d5db',
        borderRadius: 16,
        padding: 20,
        background: '#fff',
        boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
      }}
    >
      <label
        style={{
          display: 'block',
          fontSize: 14,
          fontWeight: 600,
          marginBottom: 10,
          color: '#111827',
        }}
      >
        Company Website URL
      </label>
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={websiteLabel}
        onChange={(e) => setWebsiteLabel(e.target.value)}
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '-9999px',
          opacity: 0,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          display: 'flex',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <input
          type="url"
          required
          value={websiteUrl}
          onChange={(e) => setWebsiteUrl(e.target.value)}
          placeholder="https://example.com"
          style={{
            flex: '1 1 420px',
            minWidth: 0,
            borderRadius: 12,
            border: '1px solid #cbd5e1',
            padding: '12px 14px',
            fontSize: 15,
          }}
        />
        <button
          type="submit"
          disabled={loading}
          style={{
            border: 'none',
            borderRadius: 12,
            background: loading ? '#94a3b8' : '#0f172a',
            color: '#fff',
            padding: '12px 18px',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Processing...' : 'Submit'}
        </button>
      </div>
      <div
        ref={widgetRef}
        style={{
          marginTop: 14,
          minHeight: 70,
        }}
      />
      {!widgetReady && turnstileSiteKey ? (
        <p
          style={{
            marginTop: 8,
            fontSize: 13,
            color: '#64748b',
          }}
        >
          Complete the anti-bot verification before submitting.
        </p>
      ) : null}
      {message ? (
        <p
          style={{
            marginTop: 12,
            fontSize: 14,
            color: message.includes('successfully') ? '#166534' : '#b91c1c',
          }}
        >
          {message}
        </p>
      ) : null}
    </form>
  );
}
