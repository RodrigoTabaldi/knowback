'use client';

import { useState } from 'react';
import {
  Bell,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  LogOut,
  Plus,
  Search,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../../app/brand-logo';
import { Organization, OrganizationsList } from '../../app/area/organizations-list';
import { CreateOrganization } from '../../app/area/create-organization';
import { AcceptInvitation } from '../../app/area/invitation-form';

type TabId = 'overview' | 'knowledge' | 'reviews' | 'ai' | 'organizations' | 'roles' | 'settings';

interface KnowBackDashboardProps {
  userId: string;
  organizations: Organization[] | null;
  orgError: boolean;
  selectedId: string | null;
  onSelectOrg: (id: string) => void;
  onRefreshOrgs: () => void;
  onLogout: () => void;
  signingOut: boolean;
}

const CHART_SERIES = {
  Dia: [12, 18, 15, 24, 22, 31, 28, 36],
  Semana: [22, 34, 29, 45, 41, 58, 52, 68],
  Mês: [30, 42, 38, 56, 62, 74, 81, 94],
  Ano: [18, 32, 48, 55, 70, 82, 90, 98],
};

const RECENT_ITEMS = [
  { id: 'KB-104', title: 'Fechamento mensal financeiro', role: 'Financeiro', status: 'Publicado', time: 'Hoje, 09:12' },
  { id: 'KB-103', title: 'Recuperação de falha no gateway', role: 'Engenharia', status: 'Em revisão', time: 'Ontem' },
  { id: 'KB-102', title: 'Onboarding para novos analistas', role: 'Operações', status: 'Publicado', time: '14 Dez' },
];

export function KnowBackDashboard({
  userId,
  organizations,
  orgError,
  selectedId,
  onSelectOrg,
  onRefreshOrgs,
  onLogout,
  signingOut,
}: KnowBackDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [period, setPeriod] = useState<'Dia' | 'Semana' | 'Mês' | 'Ano'>('Mês');
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);

  const orgCount = organizations?.length ?? 0;
  const activeOrg = organizations?.find((o) => o.id === selectedId) ?? organizations?.[0] ?? null;

  const tabs: { id: TabId; label: string; icon: typeof BookOpen }[] = [
    { id: 'overview', label: 'Visão Geral', icon: BookOpen },
    { id: 'knowledge', label: 'Base de Conhecimento', icon: FileText },
    { id: 'reviews', label: 'Revisões', icon: CheckCircle2 },
    { id: 'ai', label: 'Assistente IA', icon: Sparkles },
    { id: 'organizations', label: 'Empresas', icon: Building2 },
    { id: 'roles', label: 'Cargos', icon: Users },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  const points = CHART_SERIES[period];
  const svgPoints = points
    .map((val, idx) => `${(idx / (points.length - 1)) * 560},${120 - (val / 100) * 100}`)
    .join(' ');

  return (
    <div className="h-screen w-full overflow-hidden bg-[#08080d] text-[#f7f5ff] flex flex-col relative">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(124,58,237,0.12),_transparent_55%)]" />

      {/* Top Navigation Bar */}
      <header className="relative z-10 shrink-0 border-b border-white/[0.08] bg-[#0c0913]/90 backdrop-blur-xl px-6 pt-3 pb-0">
        <div className="flex items-center justify-between gap-4 pb-3">
          <div className="flex items-center gap-4">
            <BrandLogo />
            <div className="relative">
              <select
                aria-label="Selecionar empresa"
                value={activeOrg?.id ?? ''}
                onChange={(e) => onSelectOrg(e.target.value)}
                className="appearance-none pl-3 pr-8 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-medium text-[#e7dcff] focus:outline-none focus:border-[#a982ff] cursor-pointer"
              >
                {organizations && organizations.length > 0 ? (
                  organizations.map((org) => (
                    <option key={org.id} value={org.id} className="bg-[#13101b] text-white">
                      {org.name}
                    </option>
                  ))
                ) : (
                  <option value="" className="bg-[#13101b] text-white">
                    Nenhuma empresa
                  </option>
                )}
              </select>
              <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8e889c]" />
            </div>
          </div>

          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8e889c]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar procedimentos, cargos, soluções..."
              className="w-full pl-9 pr-4 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs text-white placeholder:text-[#7e788c] focus:outline-none focus:border-[#a982ff]"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveTab('knowledge')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] hover:opacity-95 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(124,58,237,0.35)] transition cursor-pointer"
            >
              <Plus size={14} />
              Novo Conhecimento
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              aria-label="Notificações"
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-[#bcb8ca] hover:text-white transition cursor-pointer"
            >
              <Bell size={15} />
            </button>
            <button
              type="button"
              onClick={onLogout}
              disabled={signingOut}
              title={`Sessão: ${userId}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-red-500/15 border border-white/10 hover:border-red-400/30 text-xs font-medium text-[#d5d0df] hover:text-red-200 transition cursor-pointer"
            >
              <LogOut size={13} />
              {signingOut ? 'Saindo...' : 'Sair'}
            </button>
          </div>
        </div>

        {/* Horizontal Tabs */}
        <nav className="flex items-center gap-1 overflow-x-auto" aria-label="Navegação do workspace">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 text-xs font-medium border-b-2 transition cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'border-[#a982ff] text-white'
                    : 'border-transparent text-[#8e889c] hover:text-[#d5d0df]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content — Single Viewport, No Scroll */}
      <main className="relative z-10 flex-1 min-h-0 p-4 flex flex-col gap-3.5 max-w-[1440px] w-full mx-auto">
        {/* Row 1: 4 KPI Cards */}
        <section className="grid grid-cols-4 gap-3.5 shrink-0">
          <div className="p-4 rounded-2xl bg-[#110e19]/90 border border-white/[0.08] hover:border-[#a982ff]/30 transition flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] text-[#ada8b8]">
              <span>Empresas Ativas</span>
              <Building2 size={14} className="text-[#a982ff]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <p className="text-2xl font-bold text-white">{orgCount}</p>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">Online</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#110e19]/90 border border-white/[0.08] hover:border-[#a982ff]/30 transition flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] text-[#ada8b8]">
              <span>Conhecimentos Publicados</span>
              <FileText size={14} className="text-[#a982ff]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <p className="text-2xl font-bold text-white">34</p>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#7c3aed]/20 text-[#c8b3ff]">+14% mês</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#110e19]/90 border border-white/[0.08] hover:border-[#a982ff]/30 transition flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] text-[#ada8b8]">
              <span>Revisões Pendentes</span>
              <Clock size={14} className="text-amber-300" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <p className="text-2xl font-bold text-white">3</p>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">Aprovação</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#110e19]/90 border border-white/[0.08] hover:border-[#a982ff]/30 transition flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] text-[#ada8b8]">
              <span>Cobertura de Cargos</span>
              <Users size={14} className="text-[#a982ff]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <p className="text-2xl font-bold text-white">82%</p>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">Meta 85%</span>
            </div>
          </div>
        </section>

        {/* Row 2: Growth Chart + Category Donut */}
        <section className="grid grid-cols-3 gap-3.5 flex-1 min-h-0">
          <div className="col-span-2 p-4 rounded-2xl bg-[#110e19]/90 border border-white/[0.08] flex flex-col justify-between min-h-0">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">Crescimento da Base & Revisões</h2>
                <p className="text-[11px] text-[#8e889c]">Conhecimento capturado e validado pela equipe</p>
              </div>
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.05] border border-white/10">
                {(['Dia', 'Semana', 'Mês', 'Ano'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                      period === p ? 'bg-[#7c3aed] text-white' : 'text-[#8e889c] hover:text-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative flex-1 min-h-0 flex items-center pt-2">
              <svg viewBox="0 0 560 130" className="w-full h-full max-h-[150px] overflow-visible">
                <defs>
                  <linearGradient id="kbAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon points={`0,125 ${svgPoints} 560,125`} fill="url(#kbAreaGrad)" />
                <polyline
                  fill="none"
                  stroke="#a982ff"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={svgPoints}
                />
                {points.map((val, idx) => {
                  const cx = (idx / (points.length - 1)) * 560;
                  const cy = 120 - (val / 100) * 100;
                  return (
                    <g key={idx} onMouseEnter={() => setHoveredPoint(idx)} onMouseLeave={() => setHoveredPoint(null)} className="cursor-pointer">
                      <circle cx={cx} cy={cy} r={hoveredPoint === idx ? 5 : 3.5} fill="#c8b3ff" />
                      {hoveredPoint === idx && (
                        <text x={cx} y={cy - 10} textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600">
                          {val} registros
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#110e19]/90 border border-white/[0.08] flex flex-col justify-between min-h-0">
            <h2 className="text-sm font-semibold text-white">Distribuição por Tipo</h2>
            <div className="flex items-center justify-between gap-4 my-auto">
              <svg viewBox="0 0 120 120" className="w-28 h-28 shrink-0">
                <circle cx="60" cy="60" r="44" fill="none" stroke="#1f1a2e" strokeWidth="14" />
                <circle cx="60" cy="60" r="44" fill="none" stroke="#7c3aed" strokeWidth="14" strokeDasharray="120 276" strokeDashoffset="0" />
                <circle cx="60" cy="60" r="44" fill="none" stroke="#a982ff" strokeWidth="14" strokeDasharray="80 276" strokeDashoffset="-120" />
                <circle cx="60" cy="60" r="44" fill="none" stroke="#34d399" strokeWidth="14" strokeDasharray="76 276" strokeDashoffset="-200" />
                <text x="60" y="64" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="700">34</text>
              </svg>
              <div className="space-y-2 text-xs flex-1">
                <div className="flex items-center justify-between"><span className="text-[#bcb8ca]">Procedimentos</span><span className="font-semibold text-white">43%</span></div>
                <div className="flex items-center justify-between"><span className="text-[#bcb8ca]">Soluções</span><span className="font-semibold text-white">29%</span></div>
                <div className="flex items-center justify-between"><span className="text-[#bcb8ca]">Cargos</span><span className="font-semibold text-white">28%</span></div>
              </div>
            </div>
          </div>
        </section>

        {/* Row 3: 3 Compact Bottom Panels */}
        <section className="grid grid-cols-3 gap-3.5 flex-1 min-h-0">
          <div className="p-4 rounded-2xl bg-[#110e19]/90 border border-white/[0.08] flex flex-col justify-between min-h-0 overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-white">Registros Recentes</h2>
              <span className="text-[11px] text-[#a982ff]">Ver todos</span>
            </div>
            <div className="space-y-2 overflow-y-auto pr-1">
              {RECENT_ITEMS.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.03] border border-white/[0.05]">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white truncate">{item.title}</p>
                    <p className="text-[10px] text-[#8e889c]">{item.role} • {item.time}</p>
                  </div>
                  <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-medium ${item.status === 'Publicado' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#110e19]/90 border border-white/[0.08] flex flex-col justify-between min-h-0 overflow-y-auto">
            <h2 className="text-sm font-semibold text-white mb-2">Empresas & Convites</h2>
            <div className="space-y-2.5 text-xs">
              <OrganizationsList
                organizations={organizations}
                error={orgError}
                activeOrg={activeOrg}
                userId={userId}
                onCompose={() => setActiveTab('knowledge')}
              />
              <CreateOrganization onCreated={onRefreshOrgs} />
              <AcceptInvitation onJoined={onRefreshOrgs} />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#110e19]/90 border border-white/[0.08] flex flex-col justify-between min-h-0">
            <h2 className="text-sm font-semibold text-white">Continuidade & IA</h2>
            <div className="grid grid-cols-3 gap-2 my-auto text-center">
              {[
                { label: 'Verificada', pct: 78 },
                { label: 'Cargos', pct: 82 },
                { label: 'IA RAG', pct: 64 },
              ].map((ring) => (
                <div key={ring.label} className="flex flex-col items-center gap-1.5">
                  <svg viewBox="0 0 64 64" className="w-14 h-14">
                    <circle cx="32" cy="32" r="24" fill="none" stroke="#1f1a2e" strokeWidth="6" />
                    <circle
                      cx="32"
                      cy="32"
                      r="24"
                      fill="none"
                      stroke="#8b5cf6"
                      strokeWidth="6"
                      strokeDasharray={`${(ring.pct / 100) * 150.8} 150.8`}
                      strokeLinecap="round"
                      transform="rotate(-90 32 32)"
                    />
                    <text x="32" y="36" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">
                      {ring.pct}%
                    </text>
                  </svg>
                  <span className="text-[11px] text-[#bcb8ca]">{ring.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
