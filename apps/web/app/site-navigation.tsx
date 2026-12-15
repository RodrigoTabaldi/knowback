'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { ThemeToggle } from './theme-toggle';
import { copy } from './text';

export function SiteNavigation({ identityEnabled }: { identityEnabled: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
  }

  return <>
    <nav className={`desktop-nav${menuOpen ? ' is-open' : ''}`} id="site-navigation" aria-label={copy.navLabel}>
      <a href="#problema" onClick={closeMenu}>{copy.nav.problem}</a>
      <a href="#abordagem" onClick={closeMenu}>{copy.nav.approach}</a>
      <a href="#principios" onClick={closeMenu}>{copy.nav.principles}</a>
    </nav>
    <div className="header-actions">
      <ThemeToggle />
      {identityEnabled && <a className="header-link" href="/entrar">Entrar</a>}
      <a className="header-link header-discover" href="#abordagem" onClick={closeMenu}>{copy.nav.discover}<ArrowRight size={15} aria-hidden="true" /></a>
      <button
        ref={menuButton}
        className="mobile-menu-toggle"
        type="button"
        aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
        aria-expanded={menuOpen}
        aria-controls="site-navigation"
        onClick={() => setMenuOpen(value => !value)}
      >
        {menuOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
      </button>
    </div>
  </>;
}
