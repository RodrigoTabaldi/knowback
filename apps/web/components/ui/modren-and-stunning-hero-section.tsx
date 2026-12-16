'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Menu, X } from 'lucide-react';
import { BrandLogo } from '../../app/brand-logo';
import FluidFieldBackground from './fluid-field';

const PEEPS = Array.from({ length: 15 }, (_, index) => `/people/original-${index + 1}.svg`);

type Person = { wrapper: HTMLDivElement; element: HTMLDivElement; image: HTMLImageElement; x: number; depth: number; direction: number; speed: number };

function Crowd({ playing }: { playing: boolean }) {
  const crowdRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const crowd = crowdRef.current;
    if (!crowd) return;
    const people: Person[] = [];
    let frame = 0, last = performance.now(), mouse = 0, target = 0;
    const place = (person: Person, anywhere = false) => {
      const top = 31 + Math.random() * 54;
      const depth = (top - 31) / 54;
      const width = 146 + (top - 31.8) * 2.62;
      person.direction = Math.random() < .5 ? 1 : -1;
      person.speed = 108 / (7 + Math.random() * 16);
      person.x = anywhere ? -5 + Math.random() * 110 : person.direction > 0 ? -5 : 104;
      person.depth = depth;
      Object.assign(person.wrapper.style, { top: `${top}%`, width: `${width}px`, height: `${width * 1.35}px`, zIndex: `${Math.floor(top)}` });
      person.image.src = PEEPS[Math.floor(Math.random() * PEEPS.length)];
      person.image.style.filter = `blur(${Math.max(.04, (78 - top) * .05).toFixed(2)}px)`;
      person.image.style.setProperty('--walk-direction', String(person.direction));
      person.image.style.animationDuration = `${0.55 + Math.random() * 0.3}s`;
      person.image.style.animationDelay = `${-Math.random()}s`;
    };
    for (let i = 0; i < 64; i++) {
      const wrapper = document.createElement('div');
      const element = document.createElement('div');
      const image = document.createElement('img');
      wrapper.className = 'crowd-person'; element.className = 'crowd-person-inner';
      image.alt = ''; image.draggable = false; image.decoding = 'async';
      element.appendChild(image); wrapper.appendChild(element); crowd.appendChild(wrapper);
      const person: Person = { wrapper, element, image, x: 0, depth: 0, direction: 1, speed: 0 };
      place(person, true); people.push(person);
    }
    const pointer = (event: PointerEvent) => { target = event.clientX / window.innerWidth - .5; };
    const draw = (now: number) => {
      const dt = Math.min(.05, (now - last) / 1000); last = now; mouse += (target - mouse) * .06;
      people.forEach(person => {
        if (playing) person.x += person.direction * person.speed * dt;
        if (person.x > 104 || person.x < -6) place(person);
        person.element.style.transform = `translate3d(calc(-50% + ${person.x.toFixed(2)}vw), -50%, 0)`;
        person.wrapper.style.transform = `translate3d(${(-mouse * person.depth * 3).toFixed(2)}vw, 0, 0)`;
      });
      frame = requestAnimationFrame(draw);
    };
    window.addEventListener('pointermove', pointer); draw(last);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', pointer); crowd.replaceChildren(); };
  }, [playing]);
  return <div ref={crowdRef} className={`kb-crowd${playing ? '' : ' is-paused'}`} aria-hidden="true" />;
}

export function Component() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [word, setWord] = useState(0);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) return;
    const timer = window.setInterval(() => setWord(value => (value + 1) % 4), 3000);
    return () => window.clearInterval(timer);
  }, []);
  const words = ['experiências', 'soluções', 'processos', 'conhecimento'];
  return <div className="floo-home">
    <FluidFieldBackground />
    <header className="floo-header">
      <a className="floo-brand" href="/" aria-label="KnowBack - início"><BrandLogo /></a>
      <nav className={`floo-nav${menuOpen ? ' is-open' : ''}`} aria-label="Navegação principal">
        <a href="#sobre" onClick={() => setMenuOpen(false)}>A KnowBack</a>
        <a href="#como-funciona" onClick={() => setMenuOpen(false)}>Como funciona</a>
        <a href="#principios" onClick={() => setMenuOpen(false)}>Princípios</a>
      </nav>
      <div className="floo-header-actions"><a className="floo-header-login" href="/entrar">Entrar</a><a className="floo-header-cta" href="#sobre">Conheça a KnowBack</a>
        <button className="floo-menu" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button></div>
    </header>
    <main>
      <section className="floo-hero" id="sobre">
        <div className="floo-content">
          <h1>O conhecimento fica.<br /><span>A empresa avança.<svg viewBox="0 0 520 22" preserveAspectRatio="none" aria-hidden="true"><path d="M6 14C120 4 300 3 514 12" /></svg></span></h1>
          <div className="floo-actions"><a href="/entrar" className="floo-primary">Entrar <ArrowRight size={19} /></a><a href="#como-funciona" className="floo-secondary"><BookOpen size={19} /> Saber mais sobre</a></div>
          <div className="floo-composer" id="como-funciona"><h2>O conhecimento continua com as pessoas.</h2><p>Registre experiências e ajude sua equipe a seguir em frente.</p><div className="floo-composer-box"><span>Preserve <strong>{words[word]}</strong><i aria-hidden="true" /></span><a href="#principios">Conheça <ArrowRight size={17} /></a></div></div>
        </div>
        <Crowd playing={playing} />
        <button className="floo-motion-toggle" type="button" onClick={() => setPlaying(value => !value)}>{playing ? 'Pausar animação' : 'Animar pessoas'}</button>
      </section>
      <section className="floo-principles" id="principios"><p>CONHECIMENTO QUE PERMANECE</p><h2>Feito para continuar.</h2><div><article><h3>Registre o que importa</h3><p>Reúna experiências e soluções que fazem parte do dia a dia.</p></article><article><h3>Preserve o contexto</h3><p>Mantenha o conhecimento próximo das pessoas e dos processos.</p></article><article><h3>Pessoas no controle</h3><p>Revisão humana e acesso responsável orientam nossa abordagem.</p></article></div><small>Plataforma em desenvolvimento. Algumas funcionalidades ainda não estão disponíveis.</small></section>
    </main>
  </div>;
}
