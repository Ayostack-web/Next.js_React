"use client"
import React, { useState, useEffect, useCallback } from 'react';

// ---------- Custom Hook: Debounce ----------
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

// ---------- Type for a search result ----------
interface SearchResult {
  id: number;
  title: string;
}

// ---------- Main Component ----------
const SearchApp: React.FC = () => {
  const [query, setQuery] = useState<string>('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const debouncedQuery = useDebounce(query, 400);

  useEffect(() => {
    // Don't fetch for empty or very short queries
    if (debouncedQuery.trim().length < 2) {
      setResults([]);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    fetch(`https://jsonplaceholder.typicode.com/posts?title_like=${debouncedQuery}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error('Network response was not ok');
        return res.json();
      })
      .then((data: SearchResult[]) => {
        // Functional update in case multiple fetches complete out of order
        setResults(data.slice(0, 10)); // keep first 10
      })
      .catch((err) => {
        if (err.name !== 'AbortError') console.error('Fetch error:', err);
      })
      .finally(() => {
        // Only turn off loading if this request wasn't aborted
        if (!controller.signal.aborted) setLoading(false);
      });

    // Cleanup: abort fetch when debouncedQuery changes or component unmounts
    return () => controller.abort();
  }, [debouncedQuery]);

  const handleClear = useCallback(() => {
    setQuery('');
    // Functional update not strictly needed here (doesn't depend on previous),
    // but illustrates the pattern.
    setResults(() => []);
  }, []);

  return (
    <div className="min-h-0 bg-gray-50 flex items-start justify-center py-6 px-4 sm:py-8">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-lg p-4 sm:p-6">
        <h1 className="text-2xl font-semibold text-gray-800 mb-4">
          🔍 Advanced Search Demo
        </h1>

        {/* Search Input */}
        <div className="relative mb-6">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search posts (e.g., 'qui')..."
            className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 transition"
          />
          {query && (
            <button
              onClick={handleClear}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          )}
        </div>

        {/* Status */}
        {loading && (
          <div className="flex items-center gap-2 text-indigo-600 mb-3">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span>Searching...</span>
          </div>
        )}

        {/* Results List */}
        <ul className="space-y-2">
          {results.length === 0 && !loading && debouncedQuery.length >= 2 && (
            <li className="text-gray-500 italic">No results found.</li>
          )}
          {results.map((item) => (
            <li
              key={item.id}
              className="p-3 bg-gray-50 rounded-lg border border-gray-100 hover:border-indigo-200 hover:shadow-sm transition"
            >
              <span className="font-medium text-gray-700">{item.id}.</span>{' '}
              <span className="text-gray-600 capitalize">{item.title}</span>
            </li>
          ))}
        </ul>

        {/* Debug info (shows that debounced value is used) */}
        <p className="mt-6 text-xs text-gray-400">
          Raw input: <span className="font-mono">{query}</span> | Debounced: <span className="font-mono">{debouncedQuery}</span>
        </p>
      </div>
    </div>
  );
};

export default SearchApp;