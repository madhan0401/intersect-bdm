import { useEffect, useState } from 'react';
import { loadAndProcessAllData } from '../data/dataProcessor.js';

export function useAppData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    loadAndProcessAllData()
      .then((processed) => {
        if (active) {
          setData(processed);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Failed to load CSV datasets');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { data, loading, error };
}
