import { useState, useEffect } from 'react';
import { getLatestPrice } from '@/app/actions/finance';

const CACHE_KEY = 'stock_prices_cache';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

export function useStockPrices(investments = []) {
  const [prices, setPrices] = useState({});
  const [loading, setLoading] = useState({});

  useEffect(() => {
    const fetchPrices = async () => {
      // 1. Identify unique tickers from MF/Stock investments
      const safeInvestments = investments || [];
      const tickers = [...new Set(safeInvestments
        .filter(inv => inv.type === 'MF/Stock' && inv.ticker)
        .map(inv => inv.ticker)
      )];

      if (tickers.length === 0) return;

      // 2. Load Cache
      let cache = {};
      try {
        const stored = localStorage.getItem(CACHE_KEY);
        if (stored) cache = JSON.parse(stored);
      } catch (e) {
        console.error("Failed to parse stock cache", e);
      }

      // 3. Determine which tickers need fetching
      const now = Date.now();
      const newPrices = { ...prices }; // Start with current state (or empty)
      const toFetch = [];

      tickers.forEach(t => {
        const cached = cache[t];
        // Valid if exists and not expired
        if (cached && (now - cached.timestamp < CACHE_DURATION)) {
          newPrices[t] = cached.price;
        } else {
          toFetch.push(t);
        }
      });

      // Update state with cached values immediately
      setPrices(prev => ({ ...prev, ...newPrices }));

      // 4. Fetch missing tickers
      if (toFetch.length > 0) {
        // specific loading states
        setLoading(prev => {
            const next = { ...prev };
            toFetch.forEach(t => next[t] = true);
            return next;
        });

        // We can fetch in parallel or sequence. Parallel is faster.
        // Google might rate limit, but usually fine for small batches.
        const promises = toFetch.map(async (ticker) => {
           try {
             // We can't import server action directly inside useEffect if not bound properly? 
             // Actually we can call it if imported at top level.
             const res = await getLatestPrice(ticker);
             if (res.success) {
               return { ticker, price: res.price, success: true };
             }
             return { ticker, error: res.error, success: false };
           } catch (err) {
             return { ticker, error: err.message, success: false };
           }
        });

        const results = await Promise.all(promises);
        
        // 5. Update Cache and State
        const finalPrices = { ...newPrices }; // Latest state
        const updatedCache = { ...cache };
        
        results.forEach(r => {
           if (r.success) {
             finalPrices[r.ticker] = r.price;
             updatedCache[r.ticker] = { price: r.price, timestamp: now };
           }
        });

        setPrices(finalPrices);
        setLoading(prev => {
            const next = { ...prev };
            toFetch.forEach(t => next[t] = false);
            return next;
        });
        
        localStorage.setItem(CACHE_KEY, JSON.stringify(updatedCache));
      }
    };

    fetchPrices();
  }, [investments]); // Re-run if investments list changes (e.g. new added)

  return { prices, loading };
}
