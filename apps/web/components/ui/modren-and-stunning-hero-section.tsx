'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUp, BookOpen, Building2, CheckCircle2, FileText, Search, ShieldCheck, Users, Menu, X } from 'lucide-react';
import { BrandLogo } from '../../app/brand-logo';
import { SmokeyBackground } from './login-form';

const PEEPS = Array.from({ length: 15 }, (_, index) => `/people/original-${index + 1}.svg`);

type Person = { wrapper: HTMLDivElement; element: HTMLDivElement; image: HTMLImageElement; x: number; depth: number; direction: number; speed: number };

function Crowd({ playing }: { playing: boolean }) {
  const crowdRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const crowd = crowdRef.current;
    if (!crowd) return;
    const people: Person[] = [];
    let frame = 0, last = performance.now(), mouse = 0, target = 0, visible = true;
    const place = (person: Person, anywhere = false) => {
      const top = 31 + Math.random() * 54;
      const depth = (top - 31) / 54;
      const width = 146 + (top - 31.8) * 2.62;
      person.direction = Math.random() < .5 ? 1 : -1;
      person.speed = 76 / (7 + Math.random() * 16);
      person.x = anywhere ? -5 + Math.random() * 110 : person.direction > 0 ? -5 : 104;
      person.depth = depth;
      Object.assign(person.wrapper.style, { top: `${top}%`, width: `${width}px`, height: `${width * 1.35}px`, zIndex: `${Math.floor(top)}` });
      person.image.src = PEEPS[Math.floor(Math.random() * PEEPS.length)];
      // Keep sprites opaque (brightness instead of opacity/blur) so background figures don't bleed through.
      person.image.style.filter = `brightness(${(0.68 + depth * 0.32).toFixed(2)})`;
      person.image.style.setProperty('--walk-direction', String(person.direction));
      person.image.style.animationDuration = `${0.75 + Math.random() * 0.35}s`;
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
      if (document.hidden || !visible) { frame = 0; return; }
      const dt = Math.min(.05, (now - last) / 1000); last = now; mouse += (target - mouse) * .06;
      people.forEach(person => {
        if (playing) person.x += person.direction * person.speed * dt;
        if (person.x > 104 || person.x < -6) place(person);
        person.element.style.transform = `translate3d(calc(-50% + ${person.x.toFixed(2)}vw), -50%, 0)`;
        person.wrapper.style.transform = `translate3d(${(-mouse * person.depth * 3).toFixed(2)}vw, 0, 0)`;
      });
      frame = requestAnimationFrame(draw);
    };
    const resume = () => {
      if (!document.hidden && visible && !frame) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    };
    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(entries => {
          visible = entries[0]?.isIntersecting ?? true;
          crowd.classList.toggle('is-paused', !playing || !visible);
          if (visible) resume();
        }, { threshold: 0.01 })
      : null;
    observer?.observe(crowd);
    window.addEventListener('pointermove', pointer, { passive: true });
    document.addEventListener('visibilitychange', resume);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('pointermove', pointer);
      document.removeEventListener('visibilitychange', resume);
      crowd.replaceChildren();
    };
  }, [playing]);
  return <div ref={crowdRef} className={`kb-crowd${playing ? '' : ' is-paused'}`} aria-hidden="true" />;
}

export function Component() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [word, setWord] = useState(0);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) return;
    const timer = window.setInterval(() => setWord(value => (value + 1) % 4), 3000);
    return () => window.clearInterval(timer);
  }, []);
  const words = ['experiências', 'soluções', 'processos', 'conhecimento'];
  const steps = [
    { title: 'Experiências e soluções', text: 'Registre procedimentos, problemas enfrentados e soluções para que a experiência de cada função possa ser compartilhada.', icon: FileText },
    { title: 'Demandas do cargo', text: 'A proposta é deixar claras as demandas e atividades recorrentes de cada função, ajudando a equipe a saber por onde começar.', icon: BookOpen },
    { title: 'Consulta com IA', text: 'A visão é permitir perguntas à IA considerando o contexto do cargo, os problemas e as soluções registrados, sempre respeitando o acesso autorizado.', icon: Search },
    { title: 'Informações confiáveis', text: 'O conhecimento registrado pode ser conferido por pessoas. A proposta é que a IA apresente respostas fundamentadas nas informações disponíveis e em suas fontes.', icon: CheckCircle2 },
    { title: 'Treinamento e continuidade', text: 'O conhecimento organizado poderá apoiar a integração de novos colaboradores e a transferência de experiências entre equipes.', icon: Users },
  ];
  return <div className="floo-home">
    <SmokeyBackground color="#6D28D9" backdropBlurAmount="none" className="!fixed inset-0 z-0 pointer-events-none" />
    <a className="skip-link" href="#conteudo">Ir para o conteúdo</a>
    <header className="floo-header" id="inicio">
      <a className="floo-brand" href="/" aria-label="KnowBack - início"><BrandLogo /></a>
      <nav className={`floo-nav${menuOpen ? ' is-open' : ''}`} aria-label="Navegação principal">
        <a href="#sobre" onClick={() => setMenuOpen(false)}>A KnowBack</a>
        <a href="#como-funciona" onClick={() => setMenuOpen(false)}>Como funciona</a>
        <a href="#modelo-de-negocio" onClick={() => setMenuOpen(false)}>Modelo de negócio</a>
      </nav>
      <div className="floo-header-actions"><Link className="floo-header-login spinning-border" href="/entrar">Entrar</Link><a className="floo-header-cta spinning-border" href="#sobre">Tenho interesse</a>
        <button className="floo-menu" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button></div>
    </header>
    <main id="conteudo">
      <section className="floo-hero">
        <div className="floo-content">
          <h1><span className="floo-title-first">O conhecimento fica.</span><br /><span className="floo-title-second">A empresa avança.<svg viewBox="0 0 520 22" preserveAspectRatio="none" aria-hidden="true"><path d="M6 14C120 4 300 3 514 12" /></svg></span></h1>
          <div className="floo-actions"><Link href="/entrar" className="floo-primary spinning-border">Entrar <ArrowRight size={19} /></Link><a href="#como-funciona" className="floo-secondary spinning-border"><BookOpen size={19} /> Saber mais sobre</a></div>
          <div className="floo-composer"><h2>O conhecimento continua com as pessoas.</h2><p>Registre experiências e ajude sua equipe a seguir em frente.</p><div className="floo-composer-box"><span>Preserve <strong>{words[word]}</strong><i aria-hidden="true" /></span><a href="#sobre">Conheça <ArrowRight size={17} /></a></div></div>
        </div>
        <Crowd playing />
      </section>
      <section className="kb-story" id="sobre" aria-labelledby="sobre-titulo">
        <h2 className="kb-main-title" id="sobre-titulo">A KnowBack<span>.</span></h2>
        <div className="kb-story-heading"><h3>A experiência de uma pessoa pode ajudar toda a equipe.</h3><p>A KnowBack é uma startup que desenvolve uma memória empresarial: um sistema web para reunir procedimentos, decisões, problemas resolvidos e aprendizados que muitas vezes ficam apenas com quem executa o trabalho.</p><p>Quando alguém muda de função, sai de férias ou deixa a empresa, a equipe não precisa começar do zero. O objetivo é preservar esse contexto e ajudar quem chega a entender como o trabalho acontece.</p></div>
        <div className="kb-story-panel"><div className="kb-story-brand"><BrandLogo /></div><h3>Conhecimento com contexto.</h3><p>O diferencial proposto é reunir a experiência prática das pessoas ao contexto de cargos e equipes, com revisão humana e uma futura consulta por IA fundamentada em fontes autorizadas.</p><p>Para a empresa, isso pode reduzir retrabalho e tempo de treinamento. Para as pessoas, significa valorizar quem compartilha e dar mais autonomia a quem aprende. Esses resultados ainda precisam ser medidos em pilotos.</p><a href="#como-funciona">Conheça a proposta <ArrowRight size={17} /></a></div>
      </section>
      <section className="kb-workflow" id="como-funciona" aria-labelledby="fluxo-titulo">
        <div className="kb-section-inner"><h2 className="kb-main-title" id="fluxo-titulo">Como funciona<span>.</span></h2><div className="kb-two-column"><div className="kb-story-heading"><h3>Da experiência de cada cargo para o conhecimento da empresa.</h3><p>A KnowBack é um sistema web para guardar o conhecimento que as pessoas usam no trabalho: demandas de um cargo, procedimentos, problemas enfrentados e soluções encontradas. A ideia é que essas informações possam ser consultadas por quem precisa delas.</p><p>O objetivo é evitar que a empresa perca experiência quando alguém sai, muda de função ou se afasta. Com o conhecimento organizado, quem assume o trabalho pode entender melhor as atividades e encontrar orientações sem depender tanto de uma única pessoa.</p><p>Para a empresa, a proposta é diminuir o tempo de busca, o retrabalho e o esforço de treinamento. Para os colaboradores, é uma forma de valorizar o que sabem e dar mais segurança e autonomia a quem está aprendendo. Esses ganhos ainda precisam ser medidos.</p><p>O diferencial planejado é combinar a experiência real da empresa com o contexto de cada cargo e uma consulta por IA. Assim, uma pessoa poderá buscar orientações relacionadas às suas demandas e aos problemas já registrados. A IA contextual e as demandas por cargo ainda estão em desenvolvimento.</p></div>
          <div className="kb-story-panel kb-feature-panel"><div className="kb-feature-eyebrow">O QUE A KNOWBACK PROPÕE</div><div className="kb-feature-list">{steps.map(item => <article key={item.title} className="kb-feature-item"><div className="kb-feature-icon"><item.icon size={21} strokeWidth={1.5} /></div><div><h3>{item.title}</h3><p>{item.text}</p></div></article>)}</div></div></div></div>
      </section>
      <section className="kb-audience" id="modelo-de-negocio" aria-labelledby="publico-titulo"><div className="kb-section-inner"><h2 className="kb-main-title" id="publico-titulo">Modelo de negócio<span>.</span></h2><div className="kb-two-column"><div className="kb-story-heading"><h3>Uma parceria que acompanha a sua equipe.</h3><p>A KnowBack está sendo pensada como uma plataforma web para empresas, com contratação por assinatura. A proposta inicial considera organizações com equipes, cargos e processos que precisam continuar funcionando mesmo quando as pessoas mudam.</p><p>O valor que buscamos entregar está em reduzir o tempo gasto procurando respostas, repetindo soluções e treinando quem chega — e em preservar a experiência de quem conhece o trabalho. Esses benefícios são objetivos a validar, não economias garantidas.</p></div><div className="kb-story-panel kb-business-panel"><div className="kb-business-icon"><Building2 size={26} /><Users size={26} /><ShieldCheck size={26} /></div><h3>Uma conversa antes de uma proposta.</h3><p>Cada empresa tem seu tamanho, seus times e suas necessidades. Por isso, os formatos de contratação e valores serão discutidos conforme a realidade de cada organização.</p><p>Planos, limites e preços ainda estão em estudo. Queremos construir uma solução útil para as equipes e sustentável para as empresas.</p></div></div></div></section>
    </main>
    <footer className="kb-footer">
      <div className="kb-footer-inner">
        <div className="kb-footer-grid">
          <div className="kb-footer-about"><a href="#inicio" aria-label="KnowBack - voltar ao início"><BrandLogo /></a><p>O conhecimento permanece, mesmo quando as pessoas vão embora.</p><span>Uma memória para as pessoas e para o futuro das empresas.</span></div>
          <nav className="kb-footer-links" aria-label="Links rápidos"><h2>Links rápidos</h2><a href="#inicio">Início</a><a href="#sobre">A KnowBack</a><a href="#como-funciona">Como funciona</a><a href="#modelo-de-negocio">Modelo de negócio</a></nav>
          <div className="kb-footer-contact"><h2>Vamos conversar</h2><p>Quer conhecer a proposta da KnowBack? Em breve, compartilharemos nossos canais de contato.</p><a href="#sobre">Conheça a KnowBack <ArrowRight size={16} /></a></div>
        </div>
        <div className="kb-footer-bottom"><span>© {new Date().getFullYear()} KnowBack</span><span>Conhecimento que continua.</span><a href="#inicio">Voltar ao topo <ArrowUp size={15} /></a></div>
      </div>
    </footer>
  </div>;
}
