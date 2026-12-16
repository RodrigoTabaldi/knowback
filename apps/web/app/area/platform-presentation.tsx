'use client';

import { useState } from 'react';
import { ArrowDown, ArrowRight, BookOpen, Building2, CheckCircle2, FileText, HeartHandshake, MessageSquare, Play, Search, ShieldCheck, UserRound, Users } from 'lucide-react';
import { BrandSymbol } from '../brand-logo';
import { scrollToSection } from './top-bar';
import type { Organization } from './organizations-list';
import './presentation.css';

const perspectives = {
  pessoa: {
    title: 'Mais segurança para fazer seu trabalho.',
    text: 'Você não precisa começar do zero toda vez que surge uma dúvida. Encontre orientações da equipe e compartilhe o que aprendeu na prática.',
    points: ['Consulte experiências e procedimentos publicados.', 'Registre uma solução para ajudar outras pessoas.', 'Passe seu conhecimento adiante antes de uma ausência.'],
  },
  empresa: {
    title: 'O conhecimento continua com a equipe.',
    text: 'Ao organizar o que as pessoas sabem, a empresa reduz a dependência de informações que vivem apenas em conversas ou com poucos especialistas.',
    points: ['Preserve contexto quando pessoas ou funções mudam.', 'Apoie a integração e a continuidade do trabalho.', 'Mantenha revisão humana antes da publicação.'],
  },
} as const;

function youtubeEmbed(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase();
    const id = host === 'youtu.be' ? url.pathname.slice(1) : ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host) ? (url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]) : null;
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  } catch { return null; }
}

export function PlatformPresentation({ organization, onCompose }: { organization: Organization | null; onCompose?: () => void }) {
  const [perspective, setPerspective] = useState<'pessoa' | 'empresa'>('pessoa');
  const [showVideo, setShowVideo] = useState(false);
  const videoUrl = youtubeEmbed(process.env.NEXT_PUBLIC_KNOWBACK_YOUTUBE_URL);
  const view = perspectives[perspective];
  return (
    <div className="platform-presentation">
      <section className="platform-hero" aria-labelledby="workspace-title">
        <div className="platform-hero-copy">
          <p className="platform-eyebrow"><span aria-hidden="true" /> {organization ? `Seu espaço em ${organization.name}` : 'Conheça a KnowBack'}</p>
          <h1 id="workspace-title">{organization && <span className="sr-only">Empresa selecionada: {organization.name}. </span>}O conhecimento fica.<br /><span>A equipe segue em frente.</span></h1>
          <p className="platform-lead">O que uma pessoa aprende no trabalho pode ajudar muitas outras. A KnowBack reúne experiências, procedimentos e soluções para que esse conhecimento não se perca.</p>
          <div className="platform-hero-actions">
            <a className="platform-button platform-button-primary" href="#conheca-knowback">Conheça a plataforma <ArrowDown size={17} aria-hidden="true" /></a>
            {organization ? <button className="platform-button platform-button-outline" type="button" onClick={() => scrollToSection('memoria', 'knowledge-search')}>Explorar conhecimento <ArrowRight size={17} aria-hidden="true" /></button> : <a className="platform-button platform-button-outline" href="#empresas">Criar ou entrar em uma empresa <ArrowRight size={17} aria-hidden="true" /></a>}
          </div>
          <p className="platform-hero-note"><ShieldCheck size={16} aria-hidden="true" /> Conhecimento da sua equipe, com acesso autorizado.</p>
        </div>
        <div className="platform-hero-art" aria-hidden="true"><div className="platform-orbit platform-orbit-outer" /><div className="platform-orbit platform-orbit-inner" /><div className="platform-symbol"><BrandSymbol /></div><span className="platform-art-label platform-art-one"><FileText size={16} /> Experiências</span><span className="platform-art-label platform-art-two"><BookOpen size={16} /> Procedimentos</span><span className="platform-art-label platform-art-three"><Users size={16} /> Pessoas</span></div>
      </section>

      <section className="platform-problem" id="conheca-knowback" aria-labelledby="problem-title">
        <div><p className="platform-kicker">Por que isso importa?</p><h2 id="problem-title">Quando alguém sai, o que ela sabe não precisa ir junto.</h2></div>
        <div className="platform-problem-copy"><p>Sabe aquela solução que só uma pessoa conhece? Ou o procedimento que fica perdido em mensagens? Quando essa pessoa muda de função, tira férias ou deixa a empresa, encontrar respostas pode ficar mais difícil.</p><p>A KnowBack ajuda a guardar esse contexto em um lugar organizado, para que a experiência de hoje continue ajudando amanhã.</p></div>
      </section>

      <section className="platform-how" aria-labelledby="how-title">
        <div className="platform-section-heading"><div><p className="platform-kicker">Na prática</p><h2 id="how-title">Do que você sabe ao que todos podem aprender.</h2></div><p>Um caminho simples, com pessoas no centro de cada etapa.</p></div>
        <div className="platform-steps">
          <article><span className="platform-step-icon"><FileText size={22} /></span><h3>1. Registre</h3><p>Descreva um procedimento, uma experiência ou como você resolveu um problema.</p></article>
          <article><span className="platform-step-icon"><CheckCircle2 size={22} /></span><h3>2. Revise</h3><p>O registro começa como rascunho e passa por revisão antes de ser publicado.</p></article>
          <article><span className="platform-step-icon"><Search size={22} /></span><h3>3. Encontre e compartilhe</h3><p>Quem tem acesso pode pesquisar registros publicados e levar o aprendizado adiante.</p></article>
        </div>
      </section>

      <section className="platform-benefits" aria-labelledby="benefits-title">
        <div className="platform-benefits-intro"><p className="platform-kicker">Bom para as pessoas. Melhor para a equipe.</p><h2 id="benefits-title">O mesmo conhecimento, mais possibilidades.</h2><p>Escolha uma perspectiva para entender como a KnowBack pode ajudar no dia a dia.</p><div className="platform-switch" aria-label="Escolher perspectiva"><button type="button" aria-pressed={perspective === 'pessoa'} onClick={() => setPerspective('pessoa')}><UserRound size={16} /> Para você</button><button type="button" aria-pressed={perspective === 'empresa'} onClick={() => setPerspective('empresa')}><Building2 size={16} /> Para a empresa</button></div></div>
        <div className="platform-benefits-detail" aria-live="polite"><div className="platform-benefit-icon">{perspective === 'pessoa' ? <HeartHandshake size={28} /> : <Users size={28} />}</div><h3>{view.title}</h3><p>{view.text}</p><ul>{view.points.map(point => <li key={point}><CheckCircle2 size={17} aria-hidden="true" />{point}</li>)}</ul></div>
      </section>

      <section className="platform-difference" aria-labelledby="difference-title"><div><p className="platform-kicker">O diferencial</p><h2 id="difference-title">Feita para preservar o contexto, não só arquivos.</h2></div><div><p>Conhecimento é mais do que um documento: é entender o que aconteceu, o que funcionou e por quê. A KnowBack conecta esse aprendizado às pessoas e à empresa, com revisão humana e permissões de acesso.</p><p>O assistente com respostas geradas por IA ainda está em desenvolvimento. Hoje, a consulta encontra registros publicados por palavras-chave.</p></div></section>

      <section className="platform-video" aria-labelledby="video-title"><div><p className="platform-kicker">Conheça em poucos minutos</p><h2 id="video-title">Veja a KnowBack em ação.</h2><p>Uma apresentação para entender a proposta e compartilhar com sua equipe.</p></div><div className="platform-video-frame">{videoUrl && showVideo ? <iframe src={videoUrl} title="Vídeo de apresentação da KnowBack" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /> : videoUrl ? <button type="button" className="platform-video-play" onClick={() => setShowVideo(true)} aria-label="Reproduzir vídeo de apresentação"><Play size={24} fill="currentColor" /><span>Assistir apresentação</span></button> : <div className="platform-video-placeholder"><span><Play size={24} aria-hidden="true" /></span><strong>Vídeo de apresentação</strong><p>Em breve, você poderá assistir aqui.</p></div>}</div></section>

      <section className="platform-next" aria-labelledby="next-title"><div><p className="platform-kicker">O conhecimento permanece</p><h2 id="next-title">Comece com o que você já sabe.</h2><p>Uma experiência compartilhada hoje pode ajudar alguém amanhã.</p></div>{organization ? <div className="platform-hero-actions">{organization.role !== 'viewer' && onCompose && <button type="button" className="platform-button platform-button-primary" onClick={onCompose}>Registrar conhecimento <ArrowRight size={17} /></button>}<button type="button" className="platform-button platform-button-outline" onClick={() => scrollToSection('memoria')}>Consultar registros</button></div> : <a href="#empresas" className="platform-button platform-button-primary">Conhecer minhas empresas <ArrowRight size={17} /></a>}</section>
      <p className="platform-footer"><MessageSquare size={16} aria-hidden="true" /> O conhecimento permanece, mesmo quando as pessoas vão embora.</p>
    </div>
  );
}
