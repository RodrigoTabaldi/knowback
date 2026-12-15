'use client';

import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, LogOut, Plus, Search, ShieldAlert, UserRound } from 'lucide-react';
import { BrandLogo } from '../brand-logo';
import { ThemeToggle } from '../theme-toggle';
import { useDismiss } from './use-dismiss';
import type { Organization } from './organizations-list';
import { initials, roleLabels } from './organizations-list';

export interface NavSection {
  id: string;
  label: string;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function scrollToSection(id: string, focusId?: string) {
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  if (focusId) window.setTimeout(() => document.getElementById(focusId)?.focus({ preventScroll: true }), prefersReducedMotion() ? 0 : 420);
}

/** Tracks which section crosses the upper third of the viewport. Robust to sections that mount after data loads. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? '');
  useEffect(() => {
    let frame = 0;
    function measure() {
      frame = 0;
      const line = window.innerHeight * 0.34;
      let current = ids[0] ?? '';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top - line <= 0) current = id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = ids[ids.length - 1] ?? current;
      setActive(current);
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ids]);
  return active;
}

function SectionNav({ sections }: { sections: NavSection[] }) {
  const key = sections.map(section => section.id).join('|');
  const ids = useMemo(() => key.split('|'), [key]);
  const active = useActiveSection(ids);
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    function place() {
      const link = listRef.current?.querySelector<HTMLElement>(`[data-section="${active}"]`);
      if (link) setIndicator({ x: link.offsetLeft, w: link.offsetWidth });
    }
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [active, key]);

  useEffect(() => {
    const link = listRef.current?.querySelector<HTMLElement>(`[data-section="${active}"]`);
    if (link && listRef.current && listRef.current.scrollWidth > listRef.current.clientWidth) {
      link.scrollIntoView({ block: 'nearest', inline: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  }, [active]);

  return (
    <nav className="kb-nav" aria-label="Seções do espaço de trabalho">
      <div className="kb-nav-track" ref={listRef}>
        {indicator && (
          <span className="kb-nav-indicator" aria-hidden="true" style={{ transform: `translateX(${indicator.x}px)`, width: indicator.w }} />
        )}
        {sections.map(section => (
          <a
            key={section.id}
            href={`#${section.id}`}
            data-section={section.id}
            className={`kb-nav-link${active === section.id ? ' is-active' : ''}`}
            aria-current={active === section.id ? 'location' : undefined}
            onClick={event => {
              event.preventDefault();
              scrollToSection(section.id);
              history.replaceState(null, '', `#${section.id}`);
            }}
          >
            {section.label}
          </a>
        ))}
      </div>
    </nav>
  );
}

function OrgSwitcher({
  organizations,
  activeOrg,
  onSelect,
  onAddCompany,
}: {
  organizations: Organization[];
  activeOrg: Organization;
  onSelect: (id: string) => void;
  onAddCompany: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  return (
    <div className="kb-pop-anchor" ref={ref}>
      <button
        type="button"
        className="kb-org-trigger"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`Empresa atual: ${activeOrg.name}. Trocar empresa`}
        onClick={() => setOpen(value => !value)}
      >
        <span className="kb-org-mark" aria-hidden="true">
          {initials(activeOrg.name)}
        </span>
        <span className="kb-org-name">{activeOrg.name}</span>
        <ChevronDown className="kb-chevron" size={14} aria-hidden="true" />
      </button>
      <div className="kb-popover kb-org-popover" hidden={!open}>
        <p className="kb-popover-title">Suas empresas</p>
        <ul className="kb-org-list">
          {organizations.map(organization => {
            const selected = organization.id === activeOrg.id;
            return (
              <li key={organization.id}>
                <button
                  type="button"
                  className={`kb-org-option${selected ? ' is-selected' : ''}`}
                  aria-pressed={selected}
                  onClick={() => {
                    onSelect(organization.id);
                    setOpen(false);
                  }}
                >
                  <span className="kb-org-mark" aria-hidden="true">
                    {initials(organization.name)}
                  </span>
                  <span className="kb-org-option-text">
                    <span>{organization.name} ({organization.slug})</span>
                    <small>{roleLabels[organization.role] ?? organization.role}</small>
                  </span>
                  <span className="sr-only">Selecionar {organization.name}</span>
                  {selected && <Check size={15} aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          className="kb-popover-action"
          onClick={() => {
            setOpen(false);
            onAddCompany();
          }}
        >
          <Plus size={15} aria-hidden="true" />
          Criar ou entrar em outra empresa
        </button>
      </div>
    </div>
  );
}

function AccountMenu({ disabled, onLogout }: { disabled: boolean; onLogout: (allDevices: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  return (
    <div className="kb-pop-anchor" ref={ref}>
      <button
        type="button"
        className="kb-icon-btn kb-account-trigger"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Conta"
        title="Conta"
        onClick={() => setOpen(value => !value)}
      >
        <UserRound size={17} aria-hidden="true" />
      </button>
      <div className="kb-popover kb-account-popover" hidden={!open}>
        <p className="kb-popover-title">Sessão</p>
        <button className="kb-menu-item" type="button" disabled={disabled} onClick={() => onLogout(false)}>
          <LogOut size={15} aria-hidden="true" />
          Sair da conta
        </button>
        <button className="kb-menu-item is-danger" type="button" disabled={disabled} onClick={() => onLogout(true)}>
          <ShieldAlert size={15} aria-hidden="true" />
          Encerrar todas as sessões
        </button>
      </div>
    </div>
  );
}

export function TopBar({
  organizations,
  activeOrg,
  sections,
  busy,
  onSelectOrg,
  onAddCompany,
  onSearch,
  onCreate,
  onLogout,
}: {
  organizations: Organization[] | null;
  activeOrg: Organization | null;
  sections: NavSection[];
  busy: boolean;
  onSelectOrg: (id: string) => void;
  onAddCompany: () => void;
  onSearch: () => void;
  onCreate: () => void;
  onLogout: (allDevices: boolean) => void;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [shortcut, setShortcut] = useState('Ctrl K');
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut('⌘ K');
  }, []);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`kb-topbar${scrolled ? ' is-scrolled' : ''}`}>
      <div className="kb-topbar-inner">
        <div className="kb-topbar-start">
          <Link className="kb-brand" href="/" aria-label="Início da KnowBack">
            <BrandLogo />
          </Link>
          {activeOrg && organizations && (
            <>
              <span className="kb-slash" aria-hidden="true" />
              <OrgSwitcher organizations={organizations} activeOrg={activeOrg} onSelect={onSelectOrg} onAddCompany={onAddCompany} />
            </>
          )}
        </div>

        {sections.length > 0 && <SectionNav sections={sections} />}

        <div className="kb-topbar-end">
          {activeOrg && (
            <>
              <button type="button" className="kb-search-btn" onClick={onSearch} aria-label={`Buscar na memória (${shortcut})`}>
                <Search size={15} aria-hidden="true" />
                <span className="kb-search-label">Buscar</span>
                <kbd>{shortcut}</kbd>
              </button>
              <button type="button" className="kb-btn kb-btn-primary kb-topbar-cta" aria-label="Novo registro" onClick={onCreate}>
                <Plus size={15} aria-hidden="true" />
                <span>Novo registro</span>
              </button>
            </>
          )}
          <ThemeToggle />
          <AccountMenu disabled={busy} onLogout={onLogout} />
        </div>
      </div>
    </header>
  );
}
