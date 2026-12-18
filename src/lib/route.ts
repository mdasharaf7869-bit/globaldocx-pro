import { useCallback, useEffect, useState } from 'react';
import type { CategoryId } from '../data/types';
import { CATEGORY_MAP } from '../data/categories';
import { TEMPLATE_MAP } from '../data';

export type Route =
  | { name: 'home' }
  | { name: 'category'; id: CategoryId }
  | { name: 'doc'; id: string };

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#\/?/, '');
  const [kind, id] = h.split('/');
  if (kind === 'c' && id && id in CATEGORY_MAP) return { name: 'category', id: id as CategoryId };
  if (kind === 'd' && id && id in TEMPLATE_MAP) return { name: 'doc', id };
  return { name: 'home' };
}

export const hrefFor = (r: Route): string => {
  if (r.name === 'category') return `#/c/${r.id}`;
  if (r.name === 'doc') return `#/d/${r.id}`;
  return '#/';
};

export function useRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((r: Route) => {
    const next = hrefFor(r);
    if (window.location.hash === next || (next === '#/' && !window.location.hash)) {
      setRoute(r);
      window.scrollTo({ top: 0 });
    } else {
      window.location.hash = next;
    }
  }, []);
  return [route, go];
}
