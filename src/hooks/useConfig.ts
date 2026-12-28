import { useState, useEffect } from 'react';
import { CACHE_TTL, cachedJson } from '@/lib/client-cache';

interface ConfigState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

// 同一份静态 JSON 常被不同组件重复请求（site-data / playlist 等）。
// 交给统一缓存层：内存去重、localStorage 跨刷新复用，过期后后台重验证。
function loadConfig<T>(url: string): Promise<T> {
  return cachedJson<T>(url, { ttl: CACHE_TTL.staticData, persist: true });
}

export function useConfig<T>(url: string): ConfigState<T> {
  const [state, setState] = useState<ConfigState<T>>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    setState({ data: null, loading: true, error: null });

    loadConfig<T>(url)
      .then((data) => {
        if (active) setState({ data, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            data: null,
            loading: false,
            error: error instanceof Error ? error : new Error('Unknown error'),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [url]);

  return state;
}
