'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Check, GitBranch, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';
import { copy } from './text';

export function ScrollEffects() {
  useEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function updateProgress() {
      const scrollable = root.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      root.style.setProperty('--scroll-progress', ratio.toFixed(4));
    }

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });

    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (reduced || typeof IntersectionObserver === 'undefined') {
      targets.forEach(el => el.setAttribute('data-reveal', 'visible'));
      return () => {
        window.removeEventListener('scroll', updateProgress);
        window.removeEventListener('resize', updateProgress);
      };
    }

    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-reveal', 'visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' },
    );

    targets.forEach(el => observer.observe(el));

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, []);

  return <div className="scroll-progress-bar" aria-hidden="true" />;
}

const PRINCIPLES = [
  {
    number: '01',
    stageId: 'capture',
    stageLabel: 'Captura simples',
    rule: 'Experiências e procedimentos nascem como rascunho para não perder contexto no dia a dia.',
    icon: BookOpen,
    title: copy.principles.capture.title,
    text: copy.principles.capture.text,
  },
  {
    number: '02',
    stageId: 'context',
    stageLabel: 'Vínculo e revisão',
    rule: 'Conteúdo é associado a cargo, departamento e empresa, passando por revisão humana antes de publicar.',
    icon: GitBranch,
    title: copy.principles.connect.title,
    text: copy.principles.connect.text,
  },
  {
    number: '03',
    stageId: 'find',
    stageLabel: 'Busca com fontes',
    rule: 'Consultas priorizam versões vigentes e aprovadas, citando referências reais e reconhecendo lacunas.',
    icon: Sparkles,
    title: copy.principles.find.title,
    text: copy.principles.find.text,
  },
] as const;

export function InteractivePrinciples() {
  const [selectedStage, setSelectedStage] = useState<(typeof PRINCIPLES)[number]['stageId']>('capture');
  const active = PRINCIPLES.find(item => item.stageId === selectedStage) ?? PRINCIPLES[0];

  function handleCardPointerMove(event: React.PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`);
  }

  return (
    <>
      <div className="flow-switcher" role="tablist" aria-label="Etapas do ciclo de conhecimento">
        {PRINCIPLES.map(item => {
          const isSelected = item.stageId === selectedStage;
          return (
            <button
              key={item.stageId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`flow-tab${isSelected ? ' is-active' : ''}`}
              onClick={() => setSelectedStage(item.stageId)}
            >
              <span className="flow-tab-num">{item.number}</span>
              <span>{item.stageLabel}</span>
            </button>
          );
        })}
      </div>

      <div className="principle-grid">
        {PRINCIPLES.map(({ number, stageId, icon: Icon, title, text }) => {
          const isHighlighted = stageId === selectedStage;
          return (
            <article
              key={number}
              className={`principle-card${isHighlighted ? ' is-highlighted' : ''}`}
              data-reveal=""
              onPointerMove={handleCardPointerMove}
              onClick={() => setSelectedStage(stageId)}
            >
              <div className="card-top">
                <div className="icon-box">
                  <Icon size={20} strokeWidth={1.6} aria-hidden="true" />
                </div>
                <span>{number}</span>
              </div>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
              <div className="card-line" />
            </article>
          );
        })}
      </div>

      <div className="flow-detail" role="status" aria-live="polite">
        <span className="flow-detail-badge">Regra prevista · {active.number}</span>
        <p>{active.rule}</p>
      </div>
    </>
  );
}

const HIERARCHY = [
  { id: 'role', step: '1', label: 'Cargo atual', detail: 'Procedimentos específicos da função exercida.' },
  { id: 'department', step: '2', label: 'Departamento', detail: 'Contexto restrito às áreas autorizadas.' },
  { id: 'company', step: '3', label: 'Empresa', detail: 'Base aprovada e vigente da organização.' },
  { id: 'external', step: '4', label: 'Externa autorizada', detail: 'Somente quando habilitada e sem dados internos.' },
] as const;

export function InteractiveTrust() {
  const [activeLayer, setActiveLayer] = useState<(typeof HIERARCHY)[number]['id']>('role');
  const currentLayer = HIERARCHY.find(layer => layer.id === activeLayer) ?? HIERARCHY[0];

  return (
    <div className="trust-grid">
      <div className="trust-intro" data-reveal="">
        <div className="trust-icon">
          <LockKeyhole size={20} aria-hidden="true" />
        </div>
        <h2>
          {copy.trust.heading}
          <br />
          <span>{copy.trust.accent}</span>
        </h2>
        <p>{copy.trust.text}</p>

        <div className="hierarchy-box">
          <div className="hierarchy-header">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Hierarquia prevista de evidências</span>
          </div>
          <div className="hierarchy-steps" role="group" aria-label="Hierarquia de busca autorizada">
            {HIERARCHY.map(layer => {
              const active = layer.id === activeLayer;
              return (
                <button
                  key={layer.id}
                  type="button"
                  className={`hierarchy-pill${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => setActiveLayer(layer.id)}
                >
                  <span>{layer.step}.</span> {layer.label}
                </button>
              );
            })}
          </div>
          <p className="hierarchy-detail" aria-live="polite">
            {currentLayer.detail}
          </p>
        </div>
      </div>

      <div className="trust-list" data-reveal="">
        {copy.trust.items.map(item => (
          <div className="trust-item" key={item.title}>
            <span className="check">
              <Check size={14} aria-hidden="true" />
            </span>
            <div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
