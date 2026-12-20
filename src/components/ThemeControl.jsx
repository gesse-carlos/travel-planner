import React, { useEffect, useLayoutEffect, useState } from 'react';

const THEME_KEY = 'rota-interface-theme';
const mediaQuery = '(prefers-color-scheme: dark)';

function readPreference() {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch (error) {
    console.warn('Não foi possível ler a preferência de tema.', error);
    return null;
  }
}

export default function ThemeControl() {
  const [preference, setPreference] = useState(readPreference);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.(mediaQuery).matches ?? false);
  const [storageError, setStorageError] = useState(false);
  const theme = preference || (systemDark ? 'dark' : 'light');

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const media = window.matchMedia?.(mediaQuery);
    if (!media) return undefined;
    const onChange = (event) => setSystemDark(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === THEME_KEY || event.key === null) setPreference(readPreference());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setPreference(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
      setStorageError(false);
    } catch (error) {
      console.warn('Não foi possível salvar a preferência de tema.', error);
      setStorageError(true);
    }
  };

  return <div className="theme-control">
    <button className="button secondary theme-toggle" type="button" aria-label="Modo escuro" aria-pressed={theme === 'dark'} onClick={toggle}>
      {theme === 'dark' ? '☀ Tema claro' : '☾ Tema escuro'}
    </button>
    {storageError && <span role="status">Não foi possível salvar o tema neste navegador.</span>}
  </div>;
}
