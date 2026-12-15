import { ArrowDown, ArrowRight, BookOpen, Boxes, Check, CircleHelp, GitBranch, LockKeyhole, Sparkles } from 'lucide-react';
import { copy } from './text';
import { ThemeToggle } from './theme-toggle';

const principles = [
  { number: '01', icon: BookOpen, title: copy.principles.capture.title, text: copy.principles.capture.text },
  { number: '02', icon: GitBranch, title: copy.principles.connect.title, text: copy.principles.connect.text },
  { number: '03', icon: Sparkles, title: copy.principles.find.title, text: copy.principles.find.text },
];
function Brand() {
  return <a className="brand" href="#inicio" aria-label="KnowBack — início"><span className="brand-mark" aria-hidden="true"><span /><span /><span /><span /></span><span>knowback<span className="brand-dot">.</span></span></a>;
}
export default function Home() {
  return <>
    <a className="skip-link" href="#conteudo">{copy.skip}</a>
    <header className="header" id="inicio"><div className="header-inner">
      <Brand /><nav className="desktop-nav" aria-label={copy.navLabel}><a href="#problema">{copy.nav.problem}</a><a href="#abordagem">{copy.nav.approach}</a><a href="#principios">{copy.nav.principles}</a></nav>
      <div className="header-actions"><ThemeToggle />{process.env.NEXT_PUBLIC_IDENTITY_ENABLED === 'true' && <a className="header-link" href="/entrar">Entrar</a>}<a className="header-link" href="#abordagem">{copy.nav.discover}<ArrowRight size={15} aria-hidden="true" /></a></div>
    </div></header>
    <main id="conteudo"><section className="hero"><div className="hero-inner">
      <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" />{copy.eyebrow}</div>
        <h1>{copy.hero.first}<br /><span>{copy.hero.second}</span></h1><p className="hero-description">{copy.hero.description}</p>
        <div className="hero-actions"><a className="button button-primary" href="#abordagem">{copy.hero.action}<ArrowRight size={17} aria-hidden="true" /></a><a className="text-link" href="#problema">{copy.hero.secondary}<ArrowDown size={15} aria-hidden="true" /></a></div>
        <p className="availability"><span />{copy.availability}</p></div>
      <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
        <div className="node node-a"><BookOpen size={18} /></div><div className="node node-b"><GitBranch size={18} /></div><div className="node node-c"><Boxes size={18} /></div><div className="node node-d"><CircleHelp size={18} /></div>
        <div className="core"><span className="core-mark"><span /><span /><span /><span /></span><small>KNOWBACK</small></div>
        <span className="art-label art-label-one">conhecimento</span><span className="art-label art-label-two">continuidade</span><span className="art-label art-label-three">contexto</span>
      </div></div><div className="hero-bottom"><span>{copy.hero.bottomLeft}</span><span>{copy.hero.bottomRight} <span className="tiny-star">✳</span></span></div></section>
      <section className="problem section-wrap" id="problema"><div className="section-kicker"><span>01 / {copy.problem.label}</span><span className="kicker-line" /></div>
        <div className="problem-grid"><h2>{copy.problem.heading}<span>{copy.problem.accent}</span></h2><div><p>{copy.problem.text}</p><p>{copy.problem.second}</p></div></div></section>
      <section className="approach" id="abordagem"><div className="section-wrap"><div className="section-kicker"><span>02 / {copy.approach.label}</span><span className="kicker-line" /></div>
        <div className="section-heading"><div><h2>{copy.approach.heading}<br /><span>{copy.approach.accent}</span></h2></div><p>{copy.approach.text}</p></div>
        <div className="principle-grid">{principles.map(({ number, icon: Icon, title, text }) => <article className="principle-card" key={number}><div className="card-top"><div className="icon-box"><Icon size={20} strokeWidth={1.6} aria-hidden="true" /></div><span>{number}</span></div><div><h3>{title}</h3><p>{text}</p></div><div className="card-line" /></article>)}</div><p className="roadmap-note">{copy.approach.note}</p>
      </div></section>
      <section className="trust section-wrap" id="principios"><div className="section-kicker"><span>03 / {copy.trust.label}</span><span className="kicker-line" /></div><div className="trust-grid"><div className="trust-intro"><div className="trust-icon"><LockKeyhole size={20} /></div><h2>{copy.trust.heading}<br /><span>{copy.trust.accent}</span></h2><p>{copy.trust.text}</p></div><div className="trust-list">{copy.trust.items.map((item) => <div className="trust-item" key={item.title}><span className="check"><Check size={14} /></span><div><h3>{item.title}</h3><p>{item.text}</p></div></div>)}</div></div></section>
      <section className="closing"><div className="section-wrap closing-inner"><div><span className="closing-label">{copy.closing.label}</span><h2>{copy.closing.heading}<br /><span>{copy.closing.accent}</span></h2></div><a className="button button-light" href="#inicio">{copy.closing.action}<ArrowRight size={17} aria-hidden="true" /></a></div></section>
    </main><footer className="footer"><div className="section-wrap footer-inner"><div><Brand /><p>{copy.footer.description}</p></div><div className="footer-right"><span>{copy.footer.note}</span><span>© {new Date().getFullYear()} KNOWBACK</span></div></div></footer>
  </>;
}
