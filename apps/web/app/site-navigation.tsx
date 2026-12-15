'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { ThemeToggle } from './theme-toggle';
import { copy } from './text';

const SECTIONS = ['problema', 'abordagem', 'principios'] as const;

export function SiteNavigation({ identityEnabled }: { identityEnabled: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');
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

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const elements = SECTIONS.map(id => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(entry => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) {
          setActiveSection(visible.target.id);
        }
      },
      { threshold: [0.2, 0.5], rootMargin: '-18% 0px -45% 0px' },
    );

    elements.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <>
      <nav className={`desktop-nav${menuOpen ? ' is-open' : ''}`} id="site-navigation" aria-label={copy.navLabel}>
        <a href="#problema" className={activeSection === 'problema' ? 'is-current' : ''} onClick={closeMenu}>
          {copy.nav.problem}
        </a>
        <a href="#abordagem" className={activeSection === 'abordagem' ? 'is-current' : ''} onClick={closeMenu}>
          {copy.nav.approach}
        </a>
        <a href="#principios" className={activeSection === 'principios' ? 'is-current' : ''} onClick={closeMenu}>
          {copy.nav.principles}
        </a>
      </nav>
      <div className="header-actions">
        <ThemeToggle />
        {identityEnabled && (
          <a className="header-link" href="/entrar">
            Entrar
          </a>
        )}
        <a className="header-link header-discover" href="#abordagem" onClick={closeMenu}>
          {copy.nav.discover}
          <ArrowRight size={15} aria-hidden="true" />
        </a>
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
    </>
  );
}
