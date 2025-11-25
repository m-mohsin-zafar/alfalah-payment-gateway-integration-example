'use client';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  image: string;
  category: string;
}

interface CustomerInfo {
  name: string;
  email: string;
  phone: string;
}

export default function CheckoutPage() {
  const searchParams = useSearchParams();
  const productId = searchParams.get('productId');
  
  const [product, setProduct] = useState<Product | null>(null);
  const [customer, setCustomer] = useState<CustomerInfo>({ name: '', email: '', phone: '' });
  const [transactionTypeId, setTransactionTypeId] = useState('3');
  const [loading, setLoading] = useState(false);
  const [fetchingProduct, setFetchingProduct] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const backend = process.env.NEXT_PUBLIC_APG_BACKEND_URL || 'http://localhost:4000';

  useEffect(() => {
    async function fetchProduct() {
      try {
        const res = await fetch(`${backend}/api/products/${productId}`);
        if (!res.ok) throw new Error('Product not found');
        const data = await res.json();
        setProduct(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load product');
      } finally {
        setFetchingProduct(false);
      }
    }

    if (!productId) {
      setError('No product selected');
      setFetchingProduct(false);
      return;
    }
    fetchProduct();
  }, [productId, backend]);

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const resp = await fetch(`${backend}/api/apg/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          productId, 
          customer,
          transactionTypeId: parseInt(transactionTypeId) 
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setError(json?.error || 'Payment init failed');
        return;
      }

      const { apgUrl, fields } = json;

      // Create form and auto-submit to bank
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = apgUrl;
      form.style.display = 'none';
      Object.entries(fields).forEach(([k, v]) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = k;
        input.value = String(v ?? '');
        form.appendChild(input);
      });
      document.body.appendChild(form);
      form.submit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setLoading(false);
    }
  }

  if (fetchingProduct) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-zinc-400">Loading product details...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-red-950 border border-red-800 rounded-lg p-6 text-center">
          <p className="text-red-200 mb-4">{error || 'Product not found'}</p>
          <Link href="/" className="inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition">
            Back to Store
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <Link href="/" className="inline-flex items-center text-zinc-400 hover:text-white mb-6 transition">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Store
        </Link>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Product Details */}
          <div className="bg-zinc-900 border border-zinc-700 rounded-lg overflow-hidden">
            <div className="aspect-square bg-zinc-800 relative">
              <Image 
                src={product.image} 
                alt={product.name}
                width={500}
                height={500}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6">
              <div className="text-xs text-zinc-500 uppercase mb-2">{product.category}</div>
              <h1 className="text-2xl font-bold mb-3">{product.name}</h1>
              <p className="text-zinc-400 mb-4">{product.description}</p>
              <div className="text-3xl font-bold text-blue-400">
                {product.currency} {product.price.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Customer Form */}
          <div className="bg-zinc-900 border border-zinc-700 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-6">Customer Information</h2>

            {error && (
              <div className="mb-4 rounded border border-red-900 bg-red-950 px-3 py-2 text-sm text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handlePay} className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="name" className="block text-sm font-medium text-zinc-300">
                  Full Name *
                </label>
                <input
                  id="name"
                  type="text"
                  value={customer.name}
                  onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                  className="w-full rounded border border-zinc-700 bg-zinc-800 text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="email" className="block text-sm font-medium text-zinc-300">
                  Email Address *
                </label>
                <input
                  id="email"
                  type="email"
                  value={customer.email}
                  onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                  className="w-full rounded border border-zinc-700 bg-zinc-800 text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="phone" className="block text-sm font-medium text-zinc-300">
                  Phone Number *
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  className="w-full rounded border border-zinc-700 bg-zinc-800 text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="transactionType" className="block text-sm font-medium text-zinc-300">
                  Payment Method
                </label>
                <select
                  id="transactionType"
                  value={transactionTypeId}
                  onChange={(e) => setTransactionTypeId(e.target.value)}
                  className="w-full rounded border border-zinc-700 bg-zinc-800 text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="3">Card Payment</option>
                  <option value="5">Buy Now Pay Later</option>
                </select>
              </div>

              {/* Order Summary */}
              <div className="border-t border-zinc-700 pt-4 mt-6">
                <h3 className="text-lg font-semibold mb-3">Order Summary</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Product</span>
                    <span>{product.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Price</span>
                    <span>{product.currency} {product.price.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Quantity</span>
                    <span>1</span>
                  </div>
                  <div className="border-t border-zinc-700 pt-2 mt-2 flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span className="text-blue-400">{product.currency} {product.price.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-700 disabled:cursor-not-allowed rounded-lg font-semibold transition mt-6"
              >
                {loading ? 'Processing...' : 'Proceed to Payment'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
