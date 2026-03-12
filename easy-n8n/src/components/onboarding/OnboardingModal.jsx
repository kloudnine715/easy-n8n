import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Key,
  MessageSquare,
  Rocket,
  GitBranch,
  Settings,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '../../store/appStore';

/* ── CSS-only Illustrations ── */

function WelcomeIllust() {
  return (
    <div className="relative w-full flex items-center justify-center" style={{ height: 220 }}>
      <div className="absolute w-40 h-40 rounded-full bg-[#6c63ff]/[0.06] animate-pulse" />
      <div className="absolute w-56 h-56 rounded-full border border-[#6c63ff]/[0.08]" />
      <div className="absolute w-72 h-72 rounded-full border border-[#6c63ff]/[0.04]" />
      <div className="relative w-20 h-20 rounded-[24px] bg-gradient-to-br from-[#6c63ff] to-[#a78bfa] flex items-center justify-center shadow-[0_0_60px_rgba(108,99,255,0.5)]">
        <Zap size={32} className="text-white" strokeWidth={2.5} />
      </div>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <motion.div
          key={i}
          className="absolute w-1.5 h-1.5 rounded-full bg-[#a78bfa]"
          initial={{ opacity: 0, scale: 0 }}
          animate={{
            opacity: [0, 1, 0],
            scale: [0.5, 1, 0.5],
            x: Math.cos((i * Math.PI * 2) / 6) * 90,
            y: Math.sin((i * Math.PI * 2) / 6) * 90,
          }}
          transition={{ duration: 3, repeat: Infinity, delay: i * 0.4 }}
        />
      ))}
    </div>
  );
}

function N8nIllust() {
  const nodes = [
    { x: 20, y: 55, label: '트리거', color: '#f59e0b', icon: Zap },
    { x: 140, y: 20, label: 'AI 처리', color: '#6c63ff', icon: Sparkles },
    { x: 140, y: 90, label: '데이터', color: '#22d3a0', icon: GitBranch },
    { x: 260, y: 55, label: '결과', color: '#f472b6', icon: Rocket },
  ];

  return (
    <div className="w-full flex items-center justify-center" style={{ height: 200 }}>
      <div className="relative" style={{ width: 320, height: 160 }}>
        <svg width="320" height="160" viewBox="0 0 320 160" className="absolute inset-0">
          <defs>
            <linearGradient id="line-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6c63ff" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.3" />
            </linearGradient>
          </defs>
          <motion.path
            d="M60 75 L160 40" stroke="url(#line-grad)" strokeWidth="2" fill="none"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          />
          <motion.path
            d="M60 75 L160 110" stroke="url(#line-grad)" strokeWidth="2" fill="none"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          />
          <motion.path
            d="M180 40 L280 75" stroke="url(#line-grad)" strokeWidth="2" fill="none"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, delay: 0.7 }}
          />
          <motion.path
            d="M180 110 L280 75" stroke="url(#line-grad)" strokeWidth="2" fill="none"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, delay: 0.9 }}
          />
        </svg>
        {nodes.map((node, i) => {
          const Icon = node.icon;
          return (
            <motion.div
              key={i}
              className="absolute flex flex-col items-center gap-2"
              style={{ left: node.x, top: node.y }}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: i * 0.2 }}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
                style={{ background: `${node.color}20`, border: `1px solid ${node.color}40` }}
              >
                <Icon size={18} style={{ color: node.color }} />
              </div>
              <span className="text-[11px] text-white/50 font-medium">{node.label}</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function ApiKeyIllust() {
  return (
    <div className="relative w-full flex items-center justify-center" style={{ height: 200 }}>
      <div className="flex items-center gap-6">
        <motion.div
          className="flex flex-col items-center gap-3"
          initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="w-16 h-16 rounded-2xl bg-[#6c63ff]/[0.12] border border-[#6c63ff]/25 flex items-center justify-center">
            <Key size={26} className="text-[#a78bfa]" />
          </div>
          <span className="text-[12px] text-white/50 font-medium">AI API Key</span>
        </motion.div>

        <motion.div
          className="flex items-center gap-1"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-[#6c63ff]/40"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.3 }}
            />
          ))}
        </motion.div>

        <motion.div
          className="w-20 h-20 rounded-[20px] bg-gradient-to-br from-[#6c63ff] to-[#a78bfa] flex items-center justify-center shadow-[0_0_40px_rgba(108,99,255,0.35)]"
          initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <Zap size={28} className="text-white" strokeWidth={2.5} />
        </motion.div>

        <motion.div
          className="flex items-center gap-1"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-[#22d3a0]/40"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.3 }}
            />
          ))}
        </motion.div>

        <motion.div
          className="flex flex-col items-center gap-3"
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
        >
          <div className="w-16 h-16 rounded-2xl bg-[#22d3a0]/[0.12] border border-[#22d3a0]/25 flex items-center justify-center">
            <Key size={26} className="text-[#22d3a0]" />
          </div>
          <span className="text-[12px] text-white/50 font-medium">n8n API Key</span>
        </motion.div>
      </div>
    </div>
  );
}

function ChatIllust() {
  return (
    <div className="relative w-full flex items-center justify-center" style={{ height: 220 }}>
      <div className="w-[320px] rounded-2xl border border-white/[0.08] bg-white/[0.02] overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/[0.06] bg-white/[0.02]">
          <MessageSquare size={13} className="text-[#6c63ff]" />
          <span className="text-[12px] text-white/50 font-medium">AI 채팅</span>
        </div>
        <div className="p-4 space-y-3">
          <motion.div
            className="flex justify-end"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="bg-[#6c63ff]/20 border border-[#6c63ff]/25 rounded-2xl rounded-tr-md px-4 py-2.5 max-w-[85%]">
              <span className="text-[13px] text-white/80">매일 아침 뉴스를 요약해서 이메일로 보내줘</span>
            </div>
          </motion.div>
          <motion.div
            className="flex justify-start"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
          >
            <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl rounded-tl-md px-4 py-2.5 max-w-[85%]">
              <span className="text-[13px] text-white/60">워크플로우를 생성하고 있어요</span>
              <motion.span
                className="text-[#a78bfa] ml-1"
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
              >▋</motion.span>
            </div>
          </motion.div>
          <motion.div
            className="flex justify-start"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.5 }}
          >
            <div className="bg-[#22d3a0]/[0.08] border border-[#22d3a0]/20 rounded-2xl rounded-tl-md px-4 py-2.5">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-[#22d3a0]/20 flex items-center justify-center">
                  <Zap size={9} className="text-[#22d3a0]" />
                </div>
                <span className="text-[12px] text-[#22d3a0]/80 font-medium">배포 완료!</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function DoneIllust() {
  return (
    <div className="relative w-full flex items-center justify-center" style={{ height: 200 }}>
      <motion.div
        className="relative"
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, type: 'spring', bounce: 0.4 }}
      >
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#22d3a0] to-[#34d9aa] flex items-center justify-center shadow-[0_0_60px_rgba(34,211,160,0.4)]">
          <Rocket size={36} className="text-white" />
        </div>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 rounded-full"
            style={{
              background: i % 2 === 0 ? '#6c63ff' : '#22d3a0',
              left: '50%',
              top: '50%',
            }}
            animate={{
              x: Math.cos((i * Math.PI * 2) / 8) * 70 - 4,
              y: Math.sin((i * Math.PI * 2) / 8) * 70 - 4,
              opacity: [0, 1, 0],
              scale: [0, 1.2, 0],
            }}
            transition={{ duration: 2, repeat: Infinity, delay: i * 0.25 }}
          />
        ))}
      </motion.div>
    </div>
  );
}

/* ── Steps Config ── */

const STEPS = [
  {
    key: 'welcome',
    Illust: WelcomeIllust,
    title: 'Easy n8n에 오신 것을 환영합니다!',
    desc: 'AI가 자연어로 n8n 워크플로우를 자동으로 만들어주는 데스크톱 도구입니다.\nn8n을 처음 접하더라도 걱정하지 마세요. 이 가이드가 도와드릴게요.',
  },
  {
    key: 'what-is-n8n',
    Illust: N8nIllust,
    title: 'n8n 워크플로우란?',
    desc: '워크플로우는 여러 서비스를 연결해 작업을 자동화하는 흐름입니다.\n예를 들어: 이메일 수신 → AI로 내용 분석 → Slack으로 알림 전송\n이런 자동화를 코딩 없이 만들 수 있어요.',
    highlights: [
      { icon: Zap, text: '트리거로 시작해서' },
      { icon: GitBranch, text: '여러 노드를 거쳐' },
      { icon: Rocket, text: '원하는 결과를 자동으로' },
    ],
  },
  {
    key: 'api-setup',
    Illust: ApiKeyIllust,
    title: '시작 전 준비사항',
    desc: 'Easy n8n을 사용하려면 두 가지 API Key가 필요합니다.\n설정 페이지에서 간단히 입력할 수 있어요.',
    checklist: [
      { label: 'AI Gateway API Key', hint: '관리자에게 요청하거나 발급받으세요', color: '#6c63ff' },
      { label: 'n8n API Key', hint: 'n8n → Settings → API → Create API Key', color: '#22d3a0' },
    ],
  },
  {
    key: 'first-workflow',
    Illust: ChatIllust,
    title: '첫 워크플로우 만들기',
    desc: '채팅창에 원하는 자동화를 자연어로 설명하기만 하면 됩니다.\nAI가 워크플로우를 생성하고, n8n에 자동으로 배포해줍니다.',
    tips: [
      '구체적으로 설명할수록 정확한 워크플로우가 만들어져요',
      '기존 워크플로우를 선택하면 수정도 가능해요',
      '설정에서 외부 서비스 API Key를 등록하면 AI가 자동으로 연결해요',
    ],
  },
  {
    key: 'done',
    Illust: DoneIllust,
    title: '준비 완료!',
    desc: '이제 Easy n8n으로 워크플로우 자동화를 시작할 수 있어요.\n아래 바로가기로 빠르게 시작해보세요.',
    shortcuts: [
      { icon: Settings, label: 'API 키 설정하기', to: '/settings' },
      { icon: MessageSquare, label: '첫 워크플로우 만들기', to: '/chat' },
      { icon: Rocket, label: '사용자 가이드', to: '/guide' },
    ],
  },
];

/* ── Main Component ── */

export function OnboardingModal() {
  const { onboarded, setOnboarded, onboardingEnabled, setOnboardingEnabled } = useAppStore();
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [open, setOpen] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(() => {
    if (!onboarded) {
      setStep(0);
      setDontShowAgain(false);
      const timer = setTimeout(() => setOpen(true), 600);
      return () => clearTimeout(timer);
    }
  }, [onboarded]);

  if (onboarded || !open) return null;

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const isFirst = step === 0;

  const finish = () => {
    setOnboarded(true);
    if (dontShowAgain) setOnboardingEnabled(false);
  };

  const goNext = () => {
    if (isLast) { finish(); return; }
    setDirection(1);
    setStep((s) => s + 1);
  };

  const goPrev = () => {
    if (isFirst) return;
    setDirection(-1);
    setStep((s) => s - 1);
  };

  const skip = () => finish();

  const handleShortcut = (to) => {
    finish();
    setTimeout(() => { window.location.hash = `#${to}`; }, 100);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <motion.div
        className="absolute inset-0 bg-black/80 backdrop-blur-xl"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />

      <motion.div
        className={cn(
          'relative z-10 w-[620px] rounded-3xl',
          'bg-[#12141b] border border-white/[0.08]',
          'shadow-[0_40px_100px_rgba(0,0,0,0.8),_0_0_1px_rgba(255,255,255,0.05)]',
          'overflow-hidden',
        )}
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Progress bar */}
        <div className="h-1 bg-white/[0.04]">
          <motion.div
            className="h-full bg-gradient-to-r from-[#6c63ff] to-[#a78bfa] rounded-full"
            animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>

        {/* Skip */}
        {!isLast && (
          <button
            onClick={skip}
            className="absolute top-5 right-6 text-[13px] text-white/30 hover:text-white/60 transition-colors z-20 cursor-pointer"
          >
            건너뛰기
          </button>
        )}

        {/* Content */}
        <div style={{ padding: '40px 48px 32px' }}>
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={current.key}
              custom={direction}
              initial={{ opacity: 0, x: direction * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -40 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
            >
              {/* Illustration */}
              <current.Illust />

              {/* Title */}
              <h2 className="text-[24px] font-bold text-white text-center mt-4 mb-3 tracking-tight">
                {current.title}
              </h2>

              {/* Description */}
              <p className="text-[15px] text-white/50 text-center leading-relaxed whitespace-pre-line max-w-[460px] mx-auto">
                {current.desc}
              </p>

              {/* Highlights (Step 2) */}
              {current.highlights && (
                <div className="flex items-center justify-center gap-3 mt-7">
                  {current.highlights.map((h, i) => {
                    const Icon = h.icon;
                    return (
                      <div key={i} className="flex items-center gap-2">
                        {i > 0 && <ChevronRight size={14} className="text-white/20" />}
                        <div className="flex items-center gap-2 bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-2.5">
                          <Icon size={15} className="text-[#a78bfa]" />
                          <span className="text-[13px] text-white/60 font-medium">{h.text}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Checklist (Step 3) */}
              {current.checklist && (
                <div className="mt-7 space-y-3 max-w-[420px] mx-auto">
                  {current.checklist.map((item, i) => (
                    <motion.div
                      key={i}
                      className="flex items-start gap-4 bg-white/[0.03] border border-white/[0.07] rounded-xl px-5 py-4"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 + i * 0.15 }}
                    >
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                        style={{ background: `${item.color}15`, border: `1px solid ${item.color}30` }}
                      >
                        <Key size={14} style={{ color: item.color }} />
                      </div>
                      <div>
                        <div className="text-[14px] font-semibold text-white/80">{item.label}</div>
                        <div className="text-[13px] text-white/40 mt-1">{item.hint}</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Tips (Step 4) */}
              {current.tips && (
                <div className="mt-7 space-y-2.5 max-w-[440px] mx-auto">
                  {current.tips.map((tip, i) => (
                    <motion.div
                      key={i}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.06]"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + i * 0.12 }}
                    >
                      <div className="w-5 h-5 rounded-md bg-[#6c63ff]/15 flex items-center justify-center shrink-0">
                        <Sparkles size={10} className="text-[#a78bfa]" />
                      </div>
                      <span className="text-[13px] text-white/55 leading-snug">{tip}</span>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Shortcuts (Step 5) */}
              {current.shortcuts && (
                <div className="flex items-center justify-center gap-4 mt-8">
                  {current.shortcuts.map((sc, i) => {
                    const Icon = sc.icon;
                    return (
                      <button
                        key={i}
                        onClick={() => handleShortcut(sc.to)}
                        className={cn(
                          'flex items-center gap-3 rounded-xl border transition-all duration-200 cursor-pointer',
                          i === 0
                            ? 'bg-white/[0.04] border-white/[0.1] hover:border-white/[0.2] hover:bg-white/[0.06]'
                            : 'bg-[#6c63ff]/[0.12] border-[#6c63ff]/30 hover:bg-[#6c63ff]/[0.2] hover:border-[#6c63ff]/50',
                        )}
                        style={{ padding: '14px 24px' }}
                      >
                        <Icon size={16} className={i === 0 ? 'text-white/60' : 'text-[#a78bfa]'} />
                        <span className={cn('text-[14px] font-medium', i === 0 ? 'text-white/70' : 'text-[#a78bfa]')}>
                          {sc.label}
                        </span>
                        <ExternalLink size={12} className={i === 0 ? 'text-white/30' : 'text-[#a78bfa]/50'} />
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between border-t border-white/[0.06]"
          style={{ padding: '20px 48px' }}
        >
          {/* Left: step dots + don't show checkbox */}
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-2">
              {STEPS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setDirection(i > step ? 1 : -1);
                    setStep(i);
                  }}
                  className={cn(
                    'transition-all duration-300 rounded-full cursor-pointer',
                    i === step
                      ? 'w-6 h-2 bg-[#6c63ff]'
                      : i < step
                        ? 'w-2 h-2 bg-[#6c63ff]/40 hover:bg-[#6c63ff]/60'
                        : 'w-2 h-2 bg-white/[0.12] hover:bg-white/[0.2]',
                  )}
                />
              ))}
            </div>
            <label className="flex items-center gap-2 cursor-pointer select-none group">
              <div
                className={cn(
                  'w-4 h-4 rounded border flex items-center justify-center transition-all',
                  dontShowAgain
                    ? 'bg-[#6c63ff] border-[#6c63ff]'
                    : 'border-white/20 bg-white/[0.04] group-hover:border-white/30',
                )}
                onClick={(e) => { e.preventDefault(); setDontShowAgain((v) => !v); }}
              >
                {dontShowAgain && (
                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                    <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              <span className="text-[12px] text-white/35 group-hover:text-white/50 transition-colors">
                다시 보지 않기
              </span>
            </label>
          </div>

          {/* Nav buttons */}
          <div className="flex items-center gap-3">
            {!isFirst && (
              <button
                onClick={goPrev}
                className={cn(
                  'flex items-center gap-2 rounded-xl text-[14px] font-medium transition-all cursor-pointer',
                  'bg-white/[0.04] border border-white/[0.08] text-white/60',
                  'hover:bg-white/[0.07] hover:border-white/[0.14] hover:text-white/80',
                )}
                style={{ height: 42, paddingLeft: 18, paddingRight: 18 }}
              >
                <ArrowLeft size={14} />
                이전
              </button>
            )}
            <button
              onClick={goNext}
              className={cn(
                'flex items-center gap-2 rounded-xl text-[14px] font-semibold transition-all cursor-pointer',
                'bg-[#6c63ff] hover:bg-[#7b74ff] active:bg-[#5a52ee] text-white',
                'shadow-[0_2px_16px_rgba(108,99,255,0.35)] hover:shadow-[0_4px_24px_rgba(108,99,255,0.5)]',
              )}
              style={{ height: 42, paddingLeft: 24, paddingRight: 20 }}
            >
              {isLast ? '시작하기' : '다음'}
              {!isLast && <ArrowRight size={14} />}
              {isLast && <Rocket size={14} />}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
