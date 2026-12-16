'use client';

import { ArrowRight, BookOpen, Building2, FileText, GraduationCap, Lightbulb, MessagesSquare, Sparkles, UserRound } from 'lucide-react';
import type { Organization } from './organizations-list';
import { scrollToSection } from './top-bar';

const features = [
  { id: 'ambiente', title: 'Empresas e equipes', icon: Building2, status: 'Disponível em parte', text: 'Crie ou entre em uma empresa. Administradores podem organizar pessoas, departamentos e cargos.', example: 'Sua equipe reúne conhecimentos no mesmo espaço.', action: 'Ir para empresas', route: 'empresas' },
  { id: 'cargo', title: 'Meu cargo', icon: UserRound, status: 'Em desenvolvimento', text: 'A proposta é reunir orientações e experiências relacionadas à sua função.', example: 'Encontre o que é importante para começar em uma nova função.', action: null, route: null },
  { id: 'registro', title: 'Registrar conhecimento', icon: FileText, status: 'Texto disponível', text: 'Registre uma solução ou procedimento por texto. Áudio e documentos ainda não estão disponíveis.', example: 'Conte como resolveu um problema para ajudar outra pessoa.', action: 'Registrar conhecimento', route: 'registro' },
  { id: 'memoria', title: 'Base de conhecimento', icon: BookOpen, status: 'Disponível em parte', text: 'Pesquise por palavras-chave os registros publicados aos quais você tem acesso.', example: 'Encontre um procedimento que sua equipe já registrou.', action: 'Explorar conhecimentos', route: 'memoria' },
  { id: 'assistente', title: 'Assistente IA', icon: Sparkles, status: 'Em desenvolvimento', text: 'Hoje a consulta localiza registros publicados; respostas geradas por IA e pesquisa externa ainda não estão disponíveis.', example: 'A proposta é encontrar orientações com o contexto da sua equipe.', action: 'Consultar memória', route: 'assistente' },
  { id: 'aprendizado', title: 'Aprendizado', icon: GraduationCap, status: 'Disponível em parte', text: 'Administradores podem criar e listar trilhas. Etapas e acompanhamento ainda estão em desenvolvimento.', example: 'Organize materiais para apoiar quem está aprendendo.', action: 'Gerenciar trilhas', route: 'aprendizado' },
  { id: 'continuidade', title: 'Continuidade', icon: MessagesSquare, status: 'Disponível em parte', text: 'Crie entrevistas e registre respostas para preservar conhecimento antes de uma transição.', example: 'Registre o que outra pessoa precisará saber durante uma ausência.', action: 'Ver entrevistas', route: 'continuidade' },
  { id: 'inteligencia', title: 'Insights e riscos', icon: Lightbulb, status: 'Em desenvolvimento', text: 'A proposta é ajudar a identificar lacunas e riscos de perda de conhecimento. Os indicadores ainda não estão disponíveis.', example: 'Identifique onde a equipe precisa compartilhar mais conhecimento.', action: null, route: null },
] as const;

export function PlatformFeatures({ organization, onCompose }: { organization: Organization | null; onCompose?: () => void }) {
  const canCreate = organization && organization.role !== 'viewer';
  const canManage = organization && (organization.role === 'owner' || organization.role === 'admin');
  return <section className="platform-features platform-guide-section" aria-labelledby="features-title">
    <div className="platform-features-heading"><div><p className="platform-kicker">Conheça as funcionalidades</p><h2 id="features-title">O que você pode fazer na KnowBack.</h2></div><p>Veja como começar e acompanhe os recursos que ainda estão em desenvolvimento.</p></div>
    <div className="platform-guide-features">{features.map(item => {
      const Icon = item.icon;
      const showAction = item.route && (item.route === 'empresas' || (organization && (item.route !== 'registro' || (canCreate && onCompose)) && (item.route !== 'aprendizado' || canManage)));
      return <article className="platform-guide-feature" key={item.id}><div className="platform-guide-feature-marker"><Icon size={20} aria-hidden="true" /></div><div><div className="platform-guide-feature-heading"><h3>{item.title}</h3><span className="platform-feature-status">{item.status}</span></div><p>{item.text}</p>{showAction && <button type="button" className="platform-feature-action" onClick={() => { if (item.route === 'registro') onCompose?.(); else if (item.route) scrollToSection(item.route, item.route === 'memoria' ? 'knowledge-search' : undefined); }}>{item.action}<ArrowRight size={15} aria-hidden="true" /></button>}</div></article>;
    })}</div>
  </section>;
}
