import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { ToastContainer } from './ui/Toast';
import {
  MessageSquare,
  Sparkles,
  Workflow,
  History,
  Settings,
  Zap,
  BookOpen,
  HelpCircle,
  Bug,
} from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { FeedbackModal } from './feedback/FeedbackModal';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getHealth, waitForServer, waitForSettingsSync } from '../api/client';

const nav = [
  {
    to: '/chat',
    icon: Sparkles,
    label: 'AI 생성',
    labelAccent: '생성',
    accentColor: '#a78bfa',
    desc: '워크플로우 생성·수정',
  },
  {
    to: '/consult',
    icon: MessageSquare,
    label: 'AI 상담',
    labelAccent: '상담',
    accentColor: '#22d3a0',
    desc: 'n8n 질문·분석·조언',
  },
  {
    to: '/workflows',
    icon: Workflow,
    label: '워크플로우',
    desc: '전체 목록 관리',
  },
  { to: '/history', icon: History, label: '히스토리', desc: '생성 기록' },
  { to: '/settings', icon: Settings, label: '설정', desc: 'API 키·모델' },
  { to: '/guide', icon: BookOpen, label: '사용자 가이드', desc: '기능 설명서' },
];

function ReplayOnboarding() {
  const { onboarded, setOnboarded, onboardingEnabled } = useAppStore();
  if (!onboarded) return null;
  return (
    <div className="px-4 pb-1">
      <button
        onClick={() => setOnboarded(false)}
        className={cn(
          'w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-150',
          'text-white/40 hover:bg-white/[0.04] hover:text-white/65 cursor-pointer',
        )}
      >
        <div className={cn(
          'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
          onboardingEnabled ? 'bg-[#6c63ff]/[0.08]' : 'bg-white/[0.04]',
        )}>
          <HelpCircle size={15} className={onboardingEnabled ? 'text-[#a78bfa]/50' : 'text-white/40'} />
        </div>
        <div className="flex flex-col items-start">
          <span className="text-[13px] font-medium">온보딩 다시 보기</span>
          {!onboardingEnabled && (
            <span className="text-[11px] text-white/25">자동 표시 꺼짐</span>
          )}
        </div>
      </button>
    </div>
  );
}

export function Layout({ children }) {
  const [serverReady, setServerReady] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  useEffect(() => {
    Promise.all([waitForServer(), waitForSettingsSync()])
      .then(() => setServerReady(true));
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    refetchInterval: (query) => {
      const n8nOk = query.state.data?.data?.n8n?.status === 'connected';
      return n8nOk ? 30_000 : 3_000;
    },
    enabled: serverReady,
  });

  const n8n = data?.data?.n8n;
  const connected = !isLoading && n8n?.status === 'connected';

  return (
    <div className="flex h-screen bg-[var(--bg-base)]">
      {/* ── Sidebar ── */}
      <aside
        className="w-[264px] shrink-0 flex flex-col bg-[var(--bg-surface)] border-r border-white/[0.06]"
        style={{ paddingTop: 6, paddingBottom: 6 }}
      >
        {/* Logo */}
        <div className="px-7 flex items-center" style={{ height: 62 }}>
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-[14px] bg-gradient-to-br from-[#6c63ff] to-[#a78bfa] flex items-center justify-center shadow-[0_0_20px_rgba(108,99,255,0.45)] shrink-0">
              <Zap size={18} className="text-white" strokeWidth={2.5} />
            </div>
            <div>
              <div className="text-[18px] font-bold text-white leading-tight tracking-tight">
                Easy n8n
              </div>
              <div className="text-[13px] text-white/55 mt-0.5">
                AI 워크플로우 빌더
              </div>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="mx-5 border-t border-white/[0.06]" />

        {/* Nav */}
        <nav
          className="flex-1 px-4 pb-4 flex flex-col overflow-y-auto"
          style={{ paddingTop: 28, gap: 6 }}
        >
          {nav.map(({ to, icon: Icon, label, labelAccent, accentColor, desc }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3.5 px-4 py-4 rounded-xl transition-all duration-150 group',
                  isActive
                    ? 'bg-[#6c63ff]/[0.14] text-white'
                    : 'text-white/60 hover:bg-white/[0.05] hover:text-white/85',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={cn(
                      'w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 transition-all',
                      isActive
                        ? 'bg-[#6c63ff]/[0.25] text-[#a78bfa]'
                        : 'bg-white/[0.04] text-white/50 group-hover:bg-white/[0.08] group-hover:text-white/75',
                    )}
                    style={isActive && accentColor ? { background: `${accentColor}20`, color: accentColor } : undefined}
                  >
                    <Icon size={19} strokeWidth={isActive ? 2.2 : 1.8} />
                  </div>
                  <div className="min-w-0">
                    <div
                      className={cn(
                        'text-[16px] font-semibold leading-tight',
                        isActive
                          ? 'text-white'
                          : 'text-white/75 group-hover:text-white/95',
                      )}
                    >
                      {labelAccent ? (
                        <>AI <span style={{ color: accentColor, opacity: isActive ? 1 : 0.7 }}>{labelAccent}</span></>
                      ) : label}
                    </div>
                    <div
                      className={cn(
                        'text-[13px] mt-1 truncate',
                        isActive ? 'text-white/60' : 'text-white/45',
                      )}
                    >
                      {desc}
                    </div>
                  </div>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Onboarding replay + Feedback */}
        <ReplayOnboarding />
        <div className="px-4 pb-1">
          <button
            onClick={() => setFeedbackOpen(true)}
            className={cn(
              'w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-150',
              'text-white/40 hover:bg-[#f43f5e]/[0.06] hover:text-[#fb7185]/70 cursor-pointer',
            )}
          >
            <div className="w-8 h-8 rounded-lg bg-[#f43f5e]/[0.08] flex items-center justify-center shrink-0">
              <Bug size={15} className="text-[#fb7185]/50" />
            </div>
            <span className="text-[13px] font-medium">버그 신고 · 피드백</span>
          </button>
        </div>

        {/* n8n Status */}
        <div className="pl-5 pr-4 pb-5 pt-2">
          <div
            style={{ paddingLeft: 16, paddingRight: 16 }}
            className={cn(
              'flex items-center gap-3 py-4 rounded-2xl border transition-all',
              connected
                ? 'bg-[#22d3a0]/[0.08] border-[#22d3a0]/[0.25]'
                : 'bg-white/[0.03] border-white/[0.1]',
            )}
          >
            <div
              className={cn(
                'w-2.5 h-2.5 rounded-full shrink-0',
                isLoading
                  ? 'bg-yellow-400 animate-pulse'
                  : connected
                    ? 'bg-[#22d3a0] shadow-[0_0_10px_rgba(34,211,160,0.8)]'
                    : 'bg-red-400/60',
              )}
            />
            <div className="flex-1 min-w-0">
              <div
                className={cn(
                  'text-[15px] font-bold tracking-tight',
                  connected ? 'text-[#22d3a0]' : 'text-white/75',
                )}
              >
                {isLoading
                  ? '확인 중...'
                  : connected
                    ? 'n8n 연결됨'
                    : 'n8n 미연결'}
              </div>
              {connected && n8n?.url && (
                <div className="text-[12px] text-white/50 truncate mt-0.5">
                  {n8n.url}
                </div>
              )}
              {!connected && !isLoading && (
                <div className="text-[12px] text-white/40 mt-0.5">
                  설정에서 연결하세요
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="flex-1 min-w-0 overflow-hidden bg-[var(--bg-base)]">
        {children}
      </main>

      <ToastContainer />
      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </div>
  );
}
