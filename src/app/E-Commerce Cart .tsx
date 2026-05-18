"use client";

import React, { useEffect, useMemo, useState } from 'react';

type Product = {
  id: string;
  name: string;
  price: number;
  emoji: string;
};

type CartItem = Product & {
  quantity: number;
};

const MOCK_PRODUCTS: Product[] = [
  { id: '1', name: 'Wireless Headphones', price: 79.99, emoji: '🎧' },
  { id: '2', name: 'Mechanical Keyboard', price: 129.99, emoji: '⌨️' },
  { id: '3', name: 'Ultra HD Monitor', price: 449.99, emoji: '🖥️' },
  { id: '4', name: 'Ergonomic Mouse', price: 49.99, emoji: '🖱️' },
];

const CART_STORAGE_KEY = 'simple-cart-items';

const loadInitialCart = (): CartItem[] => {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
};

const ECommerceCartApp: React.FC = () => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setItems(loadInitialCart());
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const addItem = (product: Product) => {
    setItems(current => {
      const existing = current.find(item => item.id === product.id);
      if (existing) {
        return current.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...current, { ...product, quantity: 1 }];
    });
    setIsOpen(true);
  };

  const updateQuantity = (id: string, quantity: number) => {
    setItems(current =>
      current
        .map(item =>
          item.id === id ? { ...item, quantity: Math.max(1, quantity) } : item
        )
    );
  };

  const removeItem = (id: string) => {
    setItems(current => current.filter(item => item.id !== id));
  };

  const clearCart = () => {
    setItems([]);
  };

  return (
    <main className="min-h-0 bg-gradient-to-br from-orange-50 via-white to-slate-50 px-4 py-6 sm:py-8">
      <div className="mx-auto max-w-5xl space-y-5 sm:space-y-6">
        <section className="rounded-3xl bg-slate-900 p-5 sm:p-8 text-white shadow-2xl shadow-slate-900/10">
          <p className="text-sm uppercase tracking-[0.3em] text-orange-200">E-Commerce Cart</p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-bold">Simple shopping experience</h1>
          <p className="mt-3 max-w-2xl text-sm text-slate-300">
            A lightweight cart demo using React state and localStorage, built to fit smaller screens cleanly.
          </p>
        </section>

        <section className="rounded-3xl bg-white p-4 sm:p-6 shadow-sm ring-1 ring-slate-200">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Products</h2>
              <p className="text-sm text-slate-500">Tap Add to place an item in your cart.</p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(open => !open)}
              className="inline-flex items-center justify-center rounded-full bg-orange-100 px-4 py-2 text-sm font-semibold text-orange-700 transition hover:bg-orange-200"
            >
              Cart ({itemCount})
            </button>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {MOCK_PRODUCTS.map(product => (
              <article
                key={product.id}
                className="flex items-center gap-4 rounded-2xl border border-slate-200 p-4"
              >
                <span className="text-4xl" aria-hidden="true">
                  {product.emoji}
                </span>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-900">{product.name}</h3>
                  <p className="text-sm text-slate-500">${product.price.toFixed(2)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => addItem(product)}
                  className="rounded-full bg-orange-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
                >
                  Add
                </button>
              </article>
            ))}
          </div>
        </section>

        {isOpen && (
          <section className="rounded-3xl bg-white p-4 sm:p-6 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Your Cart</h2>
                <p className="text-sm text-slate-500">{itemCount} item(s) selected</p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-200"
              >
                Close
              </button>
            </div>

            {items.length === 0 ? (
              <p className="mt-4 text-sm italic text-slate-400">Cart is empty.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {items.map(item => (
                  <div key={item.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl" aria-hidden="true">{item.emoji}</span>
                      <div>
                        <p className="font-medium text-slate-900">{item.name}</p>
                        <p className="text-sm text-slate-500">${item.price.toFixed(2)} each</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="h-8 w-8 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-sm font-medium text-slate-700">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="h-8 w-8 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="ml-2 rounded-full bg-red-50 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-100"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {items.length > 0 && (
              <div className="mt-5 flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-slate-500">Total</p>
                  <p className="text-2xl font-bold text-orange-600">${total.toFixed(2)}</p>
                </div>
                <button
                  type="button"
                  onClick={clearCart}
                  className="rounded-full bg-red-100 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-200"
                >
                  Clear Cart
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
};

export default ECommerceCartApp;
