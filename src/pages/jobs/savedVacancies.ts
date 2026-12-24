import { useCallback, useEffect, useState } from 'react';

const SAVED_KEY = 'jf_saved_vacancies';
const SAVED_EVENT = 'jf-saved-vacancies-change';

export function readSavedVacancyIds(): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && id.length > 0).slice(0, 200);
  } catch {
    return [];
  }
}

export function writeSavedVacancyIds(ids: string[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const unique = Array.from(new Set(ids)).slice(0, 200);
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(unique));
    window.dispatchEvent(new Event(SAVED_EVENT));
  } catch {
    // ignore quota / storage disabled errors
  }
}

export function useSavedVacancies() {
  const [ids, setIds] = useState<string[]>(() => readSavedVacancyIds());

  useEffect(() => {
    const sync = () => setIds(readSavedVacancyIds());
    window.addEventListener('storage', sync);
    window.addEventListener(SAVED_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(SAVED_EVENT, sync);
    };
  }, []);

  const savedSet = new Set(ids);

  const toggleSaved = useCallback((id: string) => {
    const current = readSavedVacancyIds();
    const exists = current.includes(id);
    const next = exists ? current.filter((x) => x !== id) : [...current, id];
    writeSavedVacancyIds(next);
    setIds(next);
  }, []);

  const isSaved = useCallback((id: string) => savedSet.has(id), [ids]);

  return {
    savedIds: savedSet,
    savedCount: ids.length,
    isSaved,
    toggleSaved,
  };
}
