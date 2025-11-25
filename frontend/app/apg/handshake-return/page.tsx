 'use client'
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

export default function HandshakeReturn() {
  const params = useSearchParams();
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const backend = process.env.NEXT_PUBLIC_APG_BACKEND_URL || 'http://localhost:4000';

  useEffect(()=>{
    const orderId = params.get('O') || params.get('orderId') || params.get('TransactionReferenceNumber');
    
    if (!orderId) {
      setError('Missing order ID in URL');
      setLoading(false);
      return;
    }

    (async ()=>{
      try {
        const resp = await fetch(`${backend}/api/apg/order-status?orderId=${encodeURIComponent(orderId)}`);
        const json = await resp.json();
        
        if (!resp.ok) {
          setError(json?.error || 'Failed to fetch order status');
        } else {
          setStatus(json);
        }
      } catch (err: any) {
        setError(err?.message || 'Network error');
      } finally {
        setLoading(false);
      }
    })();
  }, [params, backend]);

  const getStatusDisplay = () => {
    if (!status) return null;

    const transactionStatus = status.TransactionStatus || status.transaction_status || null;
    
    if (transactionStatus && transactionStatus.toLowerCase() === 'paid') {
      return {
        type: 'success',
        title: 'Payment Successful!',
        message: 'Your payment has been completed successfully.',
        icon: '✓'
      };
    } else if (!transactionStatus || transactionStatus.toLowerCase() === 'failed') {
      return {
        type: 'error',
        title: 'Payment Failed',
        message: 'Your payment could not be processed. Please try again.',
        icon: '✕'
      };
    } else {
      return {
        type: 'pending',
        title: 'Payment Pending',
        message: 'Please wait while we confirm your payment.',
        icon: '⏳'
      };
    }
  };

  const statusDisplay = getStatusDisplay();

  return (
    <main className="min-h-screen bg-black flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-2xl rounded-xl bg-zinc-900 shadow-2xl border border-zinc-800 p-6">
        <h1 className="text-2xl font-semibold mb-6 text-white text-center">
          Order & Payment Status
        </h1>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-700 border-t-blue-500 mb-4"></div>
            <p className="text-sm text-zinc-400">Fetching payment status...</p>
          </div>
        ) : error ? (
          <div className="rounded border border-red-900 bg-red-950 p-6 text-center">
            <div className="text-4xl mb-3">✕</div>
            <h2 className="text-lg font-semibold text-red-300 mb-2">Error</h2>
            <p className="text-sm text-red-400">{error}</p>
          </div>
        ) : statusDisplay ? (
          <div className={`rounded border p-6 text-center mb-6 ${
            statusDisplay.type === 'success' 
              ? 'border-green-900 bg-green-950' 
              : statusDisplay.type === 'error' 
              ? 'border-red-900 bg-red-950' 
              : 'border-yellow-900 bg-yellow-950'
          }`}>
            <div className="text-5xl mb-4">{statusDisplay.icon}</div>
            <h2 className={`text-xl font-semibold mb-2 ${
              statusDisplay.type === 'success' 
                ? 'text-green-300' 
                : statusDisplay.type === 'error' 
                ? 'text-red-300' 
                : 'text-yellow-300'
            }`}>
              {statusDisplay.title}
            </h2>
            <p className={`text-sm ${
              statusDisplay.type === 'success' 
                ? 'text-green-400' 
                : statusDisplay.type === 'error' 
                ? 'text-red-400' 
                : 'text-yellow-400'
            }`}>
              {statusDisplay.message}
            </p>
          </div>
        ) : null}

        {status && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-zinc-300 mb-3">Order Details:</h3>
            <div className="rounded border border-zinc-700 bg-zinc-800 p-4">
              <pre className="text-xs text-zinc-300 overflow-auto whitespace-pre-wrap word-break">
                {JSON.stringify(status, null, 2)}
              </pre>
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-3 justify-center">
          <a
            href="/"
            className="inline-flex items-center justify-center rounded bg-blue-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-500 transition-colors"
          >
            Back to Home
          </a>
          {statusDisplay?.type === 'error' && (
            <a
              href="/checkout"
              className="inline-flex items-center justify-center rounded bg-zinc-700 px-6 py-2.5 text-sm font-medium text-white hover:bg-zinc-600 transition-colors"
            >
              Try Again
            </a>
          )}
        </div>
      </div>
    </main>
  );
}
