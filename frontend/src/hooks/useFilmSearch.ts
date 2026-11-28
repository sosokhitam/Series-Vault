import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../lib/api';
import type { Film } from '../types';

type FilmSearchResponse = {
  items: Film[];
  total: number;
  fuzzy?: boolean;
};

export function useFilmSearch(limit = 50) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Film[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fuzzy, setFuzzy] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestRef = useRef(0);

  function clearTimer() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  async function runSearch(value: string) {
    const requestId = ++requestRef.current;
    setLoading(true);
    setAttempted(true);
    setError(null);

    try {
      const data = await apiFetch<FilmSearchResponse>(
        `/films?q=${encodeURIComponent(value)}&limit=${limit}&sort=created_at&order=desc`
      );

      if (requestId !== requestRef.current) return;

      setResults(data.items);
      setFuzzy(Boolean(data.fuzzy));
    } catch (reason: unknown) {
      if (requestId !== requestRef.current) return;

      setResults([]);
      setError(reason instanceof Error ? reason.message : 'Gagal mencari film');
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    const value = query.trim();

    if (value.length < 2) {
      requestRef.current += 1;
      clearTimer();
      setResults(null);
      setAttempted(false);
      setLoading(false);
      setError(null);
      setFuzzy(false);
      return;
    }

    requestRef.current += 1;
    clearTimer();
    setResults(null);
    setAttempted(false);
    setLoading(false);
    setError(null);
    setFuzzy(false);

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void runSearch(value);
    }, 3000);

    return () => {
      clearTimer();
      requestRef.current += 1;
    };
  }, [query, limit]);

  function submit() {
    const value = query.trim();

    if (value.length < 2) return;

    clearTimer();
    void runSearch(value);
  }

  function reset() {
    requestRef.current += 1;
    clearTimer();
    setQuery('');
    setResults(null);
    setAttempted(false);
    setLoading(false);
    setError(null);
    setFuzzy(false);
  }

  return {
    query,
    setQuery,
    results,
    loading,
    attempted,
    error,
    fuzzy,
    submit,
    reset
  };
}
