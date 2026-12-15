'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpen, Boxes, CircleHelp, GitBranch } from 'lucide-react';
import { BrandSymbol } from './brand-logo';

const NODES = [
  {
    id: 'capture',
    positionClass: 'node-a',
    label: 'Registro',
    tag: '01 · Captura',
    summary: 'Problemas, decisões e soluções viram rascunhos estruturados.',
    icon: BookOpen,
  },
  {
    id: 'context',
    positionClass: 'node-b',
    label: 'Contexto',
    tag: '02 · Contexto',
    summary: 'Vínculo claro com cargo, departamento e processos da empresa.',
    icon: GitBranch,
  },
  {
    id: 'review',
    positionClass: 'node-c',
    label: 'Revisão',
    tag: '03 · Revisão humana',
    summary: 'Nada gerado por IA é publicado sem aprovação de quem entende.',
    icon: Boxes,
  },
  {
    id: 'evidence',
    positionClass: 'node-d',
    label: 'Evidência',
    tag: '04 · Fontes reais',
    summary: 'Respostas apontam para a versão aprovada e reconhecem limites.',
    icon: CircleHelp,
  },
] as const;

export function HeroConstellation() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<(typeof NODES)[number]['id']>('capture');
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(media.matches);
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (reducedMotion || event.pointerType !== 'mouse') return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: Number((nx * 14).toFixed(2)), y: Number((ny * 14).toFixed(2)) });
  }

  function handlePointerLeave() {
    setTilt({ x: 0, y: 0 });
  }

  const activeNode = NODES.find(node => node.id === activeId) ?? NODES[0];

  return (
    <div
      ref={containerRef}
      className="hero-art hero-art-interactive"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        {
          '--tilt-x': `${tilt.x}px`,
          '--tilt-y': `${tilt.y}px`,
        } as React.CSSProperties
      }
    >
      <div className="orbit orbit-one" aria-hidden="true" />
      <div className="orbit orbit-two" aria-hidden="true" />
      <div className="orbit orbit-three" aria-hidden="true" />

      <svg className="constellation-lines" viewBox="0 0 400 400" aria-hidden="true">
        <line className={activeId === 'capture' ? 'is-active' : ''} x1="200" y1="200" x2="190" y2="78" />
        <line className={activeId === 'context' ? 'is-active' : ''} x1="200" y1="200" x2="334" y2="194" />
        <line className={activeId === 'review' ? 'is-active' : ''} x1="200" y1="200" x2="142" y2="314" />
        <line className={activeId === 'evidence' ? 'is-active' : ''} x1="200" y1="200" x2="70" y2="182" />
      </svg>

      {NODES.map(node => {
        const Icon = node.icon;
        const isActive = node.id === activeId;
        return (
          <button
            key={node.id}
            type="button"
            className={`node ${node.positionClass}${isActive ? ' is-active' : ''}`}
            aria-label={`${node.label}: ${node.summary}`}
            aria-pressed={isActive}
            onClick={() => setActiveId(node.id)}
            onMouseEnter={() => setActiveId(node.id)}
          >
            <Icon size={18} aria-hidden="true" />
            <span className="node-caption">{node.label}</span>
          </button>
        );
      })}

      <div className="core" aria-hidden="true">
        <BrandSymbol />
        <small>KNOWBACK</small>
      </div>

      <span className="art-label art-label-one" aria-hidden="true">conhecimento</span>
      <span className="art-label art-label-two" aria-hidden="true">continuidade</span>
      <span className="art-label art-label-three" aria-hidden="true">contexto</span>

      <div className="constellation-readout" aria-live="polite">
        <span className="constellation-tag">{activeNode.tag}</span>
        <p>{activeNode.summary}</p>
      </div>
    </div>
  );
}
