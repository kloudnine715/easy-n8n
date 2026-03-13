import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  Rocket, Settings, MessageSquare, Workflow, History,
  KeyRound, ChevronRight, Lightbulb, AlertTriangle, CheckCircle2,
  ArrowRight, RotateCcw, Play, Power, Trash2, Bot, RefreshCw,
  Search, Layers, CloudUpload, Bug, FolderOpen, X as XIcon,
  Zap, Sparkles, GitBranch, Key, Link2, ExternalLink,
  Plus, Shield, Eye, HelpCircle, BookOpen,
} from "lucide-react";

/* ── Section Navigation Config ── */

const SECTIONS = [
  { id: "start",       icon: Rocket,        label: "시작하기" },
  { id: "settings",    icon: Settings,      label: "설정하기" },
  { id: "chat",        icon: Sparkles,      label: "AI 생성" },
  { id: "consult",     icon: MessageSquare, label: "AI 상담" },
  { id: "workflows",   icon: Workflow,      label: "워크플로우 관리" },
  { id: "history",     icon: History,       label: "히스토리" },
  { id: "credentials", icon: KeyRound,      label: "크레덴셜" },
  { id: "services",    icon: Link2,         label: "서비스 연결" },
  { id: "feedback",    icon: Bug,           label: "피드백" },
  { id: "tips",        icon: Lightbulb,     label: "팁 & 기타" },
];

/* ── Reusable Components ── */

function Tip({ children }) {
  return (
    <div className="flex gap-4 rounded-2xl bg-[#6c63ff]/[0.08] border border-[#6c63ff]/[0.22] px-7 py-5 my-8">
      <Lightbulb size={20} className="text-[#a78bfa] shrink-0 mt-0.5" />
      <p className="text-[16px] text-[#c4b5fd]/90 leading-[1.9]">{children}</p>
    </div>
  );
}

function Warning({ children }) {
  return (
    <div className="flex gap-4 rounded-2xl bg-[#f59e0b]/[0.08] border border-[#f59e0b]/[0.25] px-7 py-5 my-8">
      <AlertTriangle size={20} className="text-[#fbbf24] shrink-0 mt-0.5" />
      <p className="text-[16px] text-[#fde68a]/90 leading-[1.9]">{children}</p>
    </div>
  );
}

function Step({ number, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div className="flex gap-5 rounded-2xl bg-white/[0.02] border border-white/[0.05] px-7 py-6">
        <div className="w-9 h-9 rounded-full bg-[#6c63ff]/25 border border-[#6c63ff]/40 flex items-center justify-center shrink-0 mt-0.5">
          <span className="text-[15px] font-bold text-[#a78bfa]">{number}</span>
        </div>
        <div className="text-[16px] text-white/80 leading-[1.9] pt-1">{children}</div>
      </div>
    </div>
  );
}

function H2({ children }) {
  return (
    <h2 className="text-[28px] font-bold text-white mt-14 mb-8 flex items-center gap-3">
      {children}
    </h2>
  );
}

function H3({ children }) {
  return (
    <h3 className="text-[20px] font-bold text-white/95 mt-12 mb-6 pb-4 flex items-center gap-3 border-b border-white/[0.08]">
      <ChevronRight size={18} className="text-[#6c63ff]/70 shrink-0" />
      {children}
    </h3>
  );
}

function GuideBadge({ children, color = "purple" }) {
  const colors = {
    purple: "bg-[#6c63ff]/15 text-[#a78bfa] border-[#6c63ff]/25",
    green:  "bg-[#22d3a0]/15 text-[#22d3a0] border-[#22d3a0]/25",
    red:    "bg-[#fb7185]/15 text-[#fb7185] border-[#fb7185]/25",
    yellow: "bg-[#fbbf24]/15 text-[#fbbf24] border-[#fbbf24]/25",
    blue:   "bg-[#60a5fa]/15 text-[#60a5fa] border-[#60a5fa]/25",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 text-[13px] font-semibold px-3 py-0.5 rounded-full border", colors[color])}>
      {children}
    </span>
  );
}

function Divider() {
  return <div className="border-t border-white/[0.08] my-12" />;
}

function ExampleBox({ title, items }) {
  return (
    <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] px-7 py-6 my-8">
      {title && <p className="text-[13px] font-bold uppercase tracking-widest text-white/35 mb-4">{title}</p>}
      <div className="space-y-4">
        {items.map((item, i) => (
          <div key={i} className="flex items-start gap-3">
            <ArrowRight size={15} className="text-[#6c63ff]/60 shrink-0 mt-1" />
            <span className="text-[16px] text-white/72 leading-[1.9]">{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CheckList({ title, items }) {
  return (
    <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] px-7 py-6 my-8">
      {title && <p className="text-[16px] font-semibold text-white/80 mb-4">{title}</p>}
      <div className="space-y-4">
        {items.map((item, i) => (
          <div key={i} className="flex items-start gap-3">
            <CheckCircle2 size={17} className="text-[#22d3a0] shrink-0 mt-0.5" />
            <span className="text-[16px] text-white/72 leading-[1.9]">{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Section Hero Illustrations ── */

function HeroCard({ children, gradient = "from-[#6c63ff]/[0.12] to-[#a78bfa]/[0.05]", borderColor = "border-[#6c63ff]/[0.2]" }) {
  return (
    <motion.div
      className={cn("relative rounded-3xl border overflow-hidden mb-12", borderColor)}
      style={{ background: `linear-gradient(135deg, var(--tw-gradient-stops))` }}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      <div className={cn("bg-gradient-to-br", gradient, "px-12 py-10")}>
        {children}
      </div>
    </motion.div>
  );
}

function StartIllust() {
  return (
    <div className="relative flex items-center justify-center" style={{ height: 160 }}>
      <div className="absolute w-32 h-32 rounded-full bg-[#6c63ff]/[0.08] animate-pulse" />
      <div className="absolute w-48 h-48 rounded-full border border-[#6c63ff]/[0.08]" />
      <div className="absolute w-60 h-60 rounded-full border border-[#6c63ff]/[0.04]" />
      <motion.div
        className="relative w-16 h-16 rounded-[20px] bg-gradient-to-br from-[#6c63ff] to-[#a78bfa] flex items-center justify-center shadow-[0_0_50px_rgba(108,99,255,0.5)]"
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6, type: "spring", bounce: 0.4 }}
      >
        <Zap size={26} className="text-white" strokeWidth={2.5} />
      </motion.div>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <motion.div
          key={i}
          className="absolute w-1.5 h-1.5 rounded-full bg-[#a78bfa]"
          initial={{ opacity: 0 }}
          animate={{
            opacity: [0, 0.8, 0],
            x: Math.cos((i * Math.PI * 2) / 6) * 70,
            y: Math.sin((i * Math.PI * 2) / 6) * 70,
          }}
          transition={{ duration: 3, repeat: Infinity, delay: i * 0.4 }}
        />
      ))}
    </div>
  );
}

function SettingsIllust() {
  const items = [
    { icon: Key, color: "#6c63ff", label: "AI API" },
    { icon: Zap, color: "#a78bfa", label: "Easy n8n" },
    { icon: Key, color: "#22d3a0", label: "n8n API" },
  ];
  return (
    <div className="flex items-center justify-center gap-6" style={{ height: 120 }}>
      {items.map((item, i) => (
        <motion.div
          key={i}
          className="flex flex-col items-center gap-2"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.15 }}
        >
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center"
            style={{ background: `${item.color}15`, border: `1px solid ${item.color}30` }}
          >
            <item.icon size={22} style={{ color: item.color }} />
          </div>
          <span className="text-[12px] text-white/45 font-medium">{item.label}</span>
        </motion.div>
      ))}
      {[0, 1].map((i) => (
        <motion.div
          key={`dot-${i}`}
          className="absolute flex items-center gap-1"
          style={{ left: `calc(50% + ${i === 0 ? -52 : 32}px)` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          {[0, 1, 2].map((j) => (
            <motion.div
              key={j}
              className="w-1 h-1 rounded-full"
              style={{ background: i === 0 ? "#6c63ff" : "#22d3a0" }}
              animate={{ opacity: [0.3, 0.8, 0.3] }}
              transition={{ duration: 1.5, repeat: Infinity, delay: j * 0.3 }}
            />
          ))}
        </motion.div>
      ))}
    </div>
  );
}

function ChatIllust() {
  return (
    <div className="flex items-center justify-center" style={{ height: 140 }}>
      <div className="w-[300px] rounded-2xl border border-white/[0.08] bg-white/[0.02] overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2 border-b border-white/[0.06] bg-white/[0.02]">
          <Sparkles size={12} className="text-[#6c63ff]" />
          <span className="text-[11px] text-white/45 font-medium">AI 생성</span>
        </div>
        <div className="p-3 space-y-2.5">
          <motion.div className="flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            <div className="bg-[#6c63ff]/15 border border-[#6c63ff]/20 rounded-xl rounded-tr-sm px-3 py-2 max-w-[80%]">
              <span className="text-[12px] text-white/75">뉴스 요약 메일 보내줘</span>
            </div>
          </motion.div>
          <motion.div className="flex justify-start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
            <div className="bg-[#22d3a0]/[0.08] border border-[#22d3a0]/15 rounded-xl rounded-tl-sm px-3 py-2">
              <div className="flex items-center gap-1.5">
                <Zap size={10} className="text-[#22d3a0]" />
                <span className="text-[11px] text-[#22d3a0]/80 font-medium">워크플로우 배포 완료!</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function WorkflowIllust() {
  const nodes = [
    { color: "#f59e0b", icon: Zap, label: "시작" },
    { color: "#6c63ff", icon: Sparkles, label: "처리" },
    { color: "#22d3a0", icon: Rocket, label: "완료" },
  ];
  return (
    <div className="flex items-center justify-center gap-4" style={{ height: 100 }}>
      {nodes.map((n, i) => (
        <motion.div
          key={i}
          className="flex items-center gap-4"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.15 }}
        >
          <div className="flex flex-col items-center gap-1.5">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center"
              style={{ background: `${n.color}18`, border: `1px solid ${n.color}35` }}
            >
              <n.icon size={18} style={{ color: n.color }} />
            </div>
            <span className="text-[11px] text-white/40">{n.label}</span>
          </div>
          {i < nodes.length - 1 && (
            <div className="flex items-center gap-1 -mt-5">
              {[0, 1, 2].map((j) => (
                <motion.div
                  key={j}
                  className="w-1 h-1 rounded-full bg-white/20"
                  animate={{ opacity: [0.2, 0.7, 0.2] }}
                  transition={{ duration: 1.2, repeat: Infinity, delay: j * 0.2 + i * 0.3 }}
                />
              ))}
              <ChevronRight size={12} className="text-white/20" />
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}

function HistoryIllust() {
  return (
    <div className="flex items-center justify-center" style={{ height: 100 }}>
      <div className="flex items-center gap-5">
        {[
          { label: "오늘", opacity: 1, scale: 1 },
          { label: "어제", opacity: 0.6, scale: 0.92 },
          { label: "3일 전", opacity: 0.35, scale: 0.84 },
        ].map((item, i) => (
          <motion.div
            key={i}
            className="flex flex-col items-center gap-2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: item.opacity, y: 0 }}
            transition={{ delay: i * 0.12 }}
            style={{ transform: `scale(${item.scale})` }}
          >
            <div className="w-14 h-10 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
              <History size={14} className="text-[#a78bfa]" style={{ opacity: item.opacity }} />
            </div>
            <span className="text-[11px] text-white/40">{item.label}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function CredentialIllust() {
  return (
    <div className="flex items-center justify-center gap-3" style={{ height: 100 }}>
      {[
        { icon: Eye, color: "#6c63ff", label: "감지" },
        { icon: RefreshCw, color: "#22d3a0", label: "스캔" },
        { icon: Shield, color: "#f59e0b", label: "보안" },
      ].map((item, i) => (
        <motion.div
          key={i}
          className="flex flex-col items-center gap-2"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: i * 0.12 }}
        >
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ background: `${item.color}12`, border: `1px solid ${item.color}25` }}
          >
            <item.icon size={18} style={{ color: item.color }} />
          </div>
          <span className="text-[11px] text-white/40">{item.label}</span>
        </motion.div>
      ))}
    </div>
  );
}

function ServiceIllust() {
  const services = [
    { emoji: "📝", label: "Notion" },
    { emoji: "🤖", label: "OpenAI" },
    { emoji: "✈️", label: "Telegram" },
    { emoji: "🐙", label: "GitHub" },
    { emoji: "💳", label: "Stripe" },
  ];
  return (
    <div className="flex items-center justify-center gap-3" style={{ height: 100 }}>
      {services.map((svc, i) => (
        <motion.div
          key={i}
          className="flex flex-col items-center gap-1.5"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.08 }}
        >
          <div className="w-11 h-11 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
            <span className="text-[16px]">{svc.emoji}</span>
          </div>
          <span className="text-[10px] text-white/35">{svc.label}</span>
        </motion.div>
      ))}
    </div>
  );
}

function FeedbackIllust() {
  return (
    <div className="flex items-center justify-center" style={{ height: 100 }}>
      <motion.div
        className="flex items-center gap-5"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="w-14 h-14 rounded-2xl bg-[#f43f5e]/[0.1] border border-[#f43f5e]/20 flex items-center justify-center">
          <Bug size={22} className="text-[#fb7185]" />
        </div>
        <div className="flex items-center gap-1">
          {[0, 1, 2].map((j) => (
            <motion.div
              key={j}
              className="w-1.5 h-1.5 rounded-full bg-[#fb7185]/40"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: j * 0.25 }}
            />
          ))}
        </div>
        <div className="flex gap-2">
          {["🐛", "💡", "❓", "💬"].map((e, i) => (
            <motion.div
              key={i}
              className="w-10 h-10 rounded-lg bg-white/[0.03] border border-white/[0.06] flex items-center justify-center"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 + i * 0.08 }}
            >
              <span className="text-[14px]">{e}</span>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function TipsIllust() {
  return (
    <div className="flex items-center justify-center" style={{ height: 100 }}>
      <motion.div
        className="relative"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="absolute -inset-6 rounded-full bg-[#fbbf24]/[0.06] animate-pulse" />
        <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-[#fbbf24]/20 to-[#f59e0b]/10 border border-[#fbbf24]/25 flex items-center justify-center">
          <Lightbulb size={26} className="text-[#fbbf24]" />
        </div>
      </motion.div>
    </div>
  );
}


/* ====================================================================== */
/*  Section: 시작하기                                                       */
/* ====================================================================== */

function SectionStart() {
  return (
    <div>
      <HeroCard>
        <StartIllust />
        <h1 className="text-[32px] font-extrabold text-white mb-4 text-center mt-4">
          Easy n8n에 오신 것을 환영합니다!
        </h1>
        <p className="text-[18px] text-white/60 leading-[1.9] text-center mx-auto">
          AI에게 말하듯 설명하면 n8n 워크플로우가 자동으로 만들어지는 도구입니다. 코딩 없이, 자연어만으로 자동화를 시작해보세요.
        </p>
      </HeroCard>

      <H2><Rocket size={24} className="text-[#a78bfa]" /> Easy n8n이란?</H2>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        Easy n8n은 복잡한 n8n 워크플로우를 AI와 대화하듯 만들 수 있게 도와주는 앱입니다.
        n8n을 몰라도 괜찮습니다. 원하는 자동화를 글로 설명하면 AI가 알아서 만들어줍니다.
      </p>

      <div className="grid grid-cols-3 gap-5 my-8">
        {[
          { icon: MessageSquare, color: "#6c63ff", title: "자연어로 요청", desc: "채팅으로 원하는 자동화를 설명하세요" },
          { icon: Sparkles, color: "#a78bfa", title: "AI가 자동 생성", desc: "워크플로우를 자동으로 만들어줍니다" },
          { icon: Zap, color: "#22d3a0", title: "n8n에 즉시 배포", desc: "생성 즉시 n8n에 배포되어 실행됩니다" },
        ].map((item, i) => (
          <motion.div
            key={i}
            className="flex items-center gap-4 rounded-2xl bg-white/[0.02] border border-white/[0.06]"
            style={{ padding: '20px 24px' }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: `${item.color}15`, border: `1px solid ${item.color}28` }}
            >
              <item.icon size={18} style={{ color: item.color }} />
            </div>
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-white/80">{item.title}</div>
              <div className="text-[13px] text-white/45 mt-0.5">{item.desc}</div>
            </div>
          </motion.div>
        ))}
      </div>

      <Tip>
        예: &ldquo;매일 아침 9시에 뉴스를 요약해서 Slack으로 보내줘&rdquo; — 이렇게 말하면 끝!
      </Tip>

      <Divider />

      <H2>처음 시작 시 해야 할 일 (3단계)</H2>
      <Step number="1">
        <strong className="text-white">설정 탭</strong>으로 이동합니다. 왼쪽 사이드바에서 <GuideBadge>설정</GuideBadge>을 클릭하세요.
      </Step>
      <Step number="2">
        <strong className="text-white">AI API Key</strong>를 입력합니다. AI Gateway에서 발급받은 키를 <GuideBadge>API Key</GuideBadge> 입력란에 붙여넣고 저장하세요.
      </Step>
      <Step number="3">
        <strong className="text-white">n8n 연결</strong>을 설정합니다. n8n 서버 주소와 API Key를 입력하면 연결이 완료됩니다.
        좌측 하단에 <GuideBadge color="green">n8n 연결됨</GuideBadge> 상태가 뜨면 준비 완료!
      </Step>
      <Tip>앱 시작 시 n8n 연결과 워크플로우·모델 목록이 자동으로 로드됩니다. 준비가 되지 않았으면 3초 간격으로 자동 재시도하므로 별도 새로고침이 필요 없습니다.</Tip>
      <Warning>세 가지 중 하나라도 빠지면 워크플로우 생성이 안 됩니다. 설정을 먼저 완료해주세요.</Warning>
    </div>
  );
}


/* ====================================================================== */
/*  Section: 설정하기                                                       */
/* ====================================================================== */

function SectionSettings() {
  return (
    <div>
      <HeroCard gradient="from-[#6c63ff]/[0.1] to-[#22d3a0]/[0.05]" borderColor="border-[#6c63ff]/[0.15]">
        <SettingsIllust />
        <h1 className="text-[26px] font-bold text-white text-center mt-4">설정하기</h1>
        <p className="text-[16px] text-white/50 text-center mt-2">AI API와 n8n 연결을 설정하세요</p>
      </HeroCard>

      <H2><Settings size={24} className="text-[#a78bfa]" /> 설정하기</H2>

      <H3>AI 설정 — Gateway 주소</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        AI Gateway는 GPT, Claude, Gemini 등 여러 AI 모델을 하나의 키로 사용할 수 있게 해주는 창구입니다.
      </p>
      <div className="space-y-5 mb-8">
        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] px-7 py-5">
          <div className="flex items-center gap-3 mb-2">
            <GuideBadge color="green">공개 (권장)</GuideBadge>
            <span className="text-[14px] text-white/50 font-mono">ai-gateway.neowiz.com</span>
          </div>
          <p className="text-[16px] text-white/65 leading-[1.9]">사내망 밖에서도 사용 가능. 일반적인 경우 이걸 선택하세요.</p>
        </div>
        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] px-7 py-5">
          <div className="flex items-center gap-3 mb-2">
            <GuideBadge>사내 전용</GuideBadge>
            <span className="text-[14px] text-white/50 font-mono">ai-gateway.corp.nwz.cloud</span>
          </div>
          <p className="text-[16px] text-white/65 leading-[1.9]">사내 네트워크 환경에서만 접속 가능. VPN 또는 사무실 내에서만 사용하세요.</p>
        </div>
      </div>
      <Tip>어떤 걸 선택해야 할지 모르겠다면 <strong>공개 (권장)</strong>을 선택하세요.</Tip>

      <H3>AI 설정 — API Key</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        AI Gateway에서 발급받은 API Key를 입력합니다. 입력 후 <GuideBadge>저장</GuideBadge> 버튼을 누르세요.
        저장된 키는 보안을 위해 항상 <span className="font-mono text-white/50">••••••••••••••••</span> 로 가려집니다.
      </p>
      <Tip>키를 수정하려면 <GuideBadge>수정</GuideBadge> 버튼을 누르면 입력란이 다시 열립니다.</Tip>

      <H3>기본 AI 모델</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        워크플로우 생성에 사용할 기본 AI 모델을 선택합니다. 드롭다운에서 원하는 모델을 고른 뒤 오른쪽 <GuideBadge>저장</GuideBadge> 버튼을 누르세요.
      </p>
      <Tip>모델은 AI 생성/AI 상담 화면에서도 임시로 변경할 수 있습니다. 여기서 설정한 값이 기본값으로 사용됩니다.</Tip>

      <H3>n8n 연결 — URL</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        n8n 서버 주소를 입력합니다. 예: <span className="font-mono text-white/60 text-[15px]">https://n8n.corp.nwz.cloud</span><br />
        입력 후 <GuideBadge>저장</GuideBadge>을 누르면 자동으로 연결을 시도합니다.
      </p>

      <H3>n8n 연결 — API Key</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">n8n 서버의 API Key를 입력합니다.</p>
      <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] px-7 py-6 my-8">
        <p className="text-[16px] text-white/75 font-semibold mb-4">n8n API Key 발급 방법</p>
        <Step number="1">n8n 웹 화면에서 오른쪽 상단 아이콘 클릭 → <strong>Settings</strong></Step>
        <Step number="2">왼쪽 메뉴에서 <strong>API</strong> 클릭</Step>
        <Step number="3"><strong>Create an API key</strong> 버튼 클릭 → 키 복사</Step>
        <Step number="4">Easy n8n 설정 탭의 n8n API Key 입력란에 붙여넣기 후 저장</Step>
      </div>

      <H3>온보딩 가이드 설정</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        설정 탭의 <GuideBadge><BookOpen size={12} className="inline" /> 온보딩 가이드</GuideBadge> 섹션에서
        앱 시작 시 온보딩 팝업이 자동으로 표시되는지 여부를 제어할 수 있습니다.
      </p>
      <CheckList
        title="온보딩 관련 동작:"
        items={[
          "토글 ON → 다음 앱 시작 시 온보딩 팝업이 자동으로 표시됩니다",
          "토글 OFF → 앱 시작 시 온보딩이 표시되지 않습니다",
          "사이드바 하단의 \"온보딩 다시 보기\" 버튼으로 언제든 수동으로 볼 수 있습니다",
        ]}
      />

      <Divider />

      <H3>모든 설정 초기화</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        설정 탭 맨 아래 <GuideBadge color="red">위험 구역</GuideBadge>의 <GuideBadge color="red">초기화</GuideBadge> 버튼을 누르면
        입력한 모든 키와 n8n 설정이 삭제됩니다.
      </p>
      <Warning>초기화 후에는 복원이 불가능합니다. 신중하게 사용하세요.</Warning>
    </div>
  );
}


/* ====================================================================== */
/*  Section: AI 생성                                                        */
/* ====================================================================== */

function SectionChat() {
  return (
    <div>
      <HeroCard>
        <ChatIllust />
        <h1 className="text-[26px] font-bold text-white text-center mt-4">AI 생성</h1>
        <p className="text-[16px] text-white/50 text-center mt-2">자연어로 워크플로우를 생성하고 수정하세요</p>
      </HeroCard>

      <H2><Sparkles size={24} className="text-[#a78bfa]" /> AI 생성</H2>

      <H3>워크플로우 생성하기</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        채팅 입력창에 원하는 자동화를 자연어로 설명합니다. AI가 이해하고 n8n 워크플로우를 자동으로 만들어 배포합니다.
      </p>
      <ExampleBox
        title="요청 예시"
        items={[
          "매일 아침 AI 뉴스를 요약해서 이메일로 보내줘",
          "Slack 메시지를 받으면 ChatGPT로 분석하는 워크플로우 만들어줘",
          "구글 시트가 업데이트되면 자동으로 알림 보내줘",
          "웹훅으로 받은 데이터를 DB에 저장하는 플로우 만들어줘",
        ]}
      />
      <Tip>요청이 구체적일수록 더 정확한 워크플로우가 만들어집니다. 사용할 서비스 이름(Gmail, Slack 등)을 명시하면 좋습니다.</Tip>

      <H3>워크플로우 수정하기</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        생성 후 채팅을 이어가면 AI가 기존 워크플로우를 수정합니다. 새로 만드는 게 아니라 이전 워크플로우 위에서 변경합니다.
      </p>
      <ExampleBox
        title="수정 요청 예시"
        items={[
          "이메일 대신 Slack으로 보내줘",
          "매일이 아니라 월요일만 실행되게 해줘",
          "에러가 나면 로그를 기록하는 노드도 추가해줘",
        ]}
      />

      <H3>수정 대상 선택하기</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        기존 워크플로우를 수정하려면 상단 툴바의 <GuideBadge>수정 대상</GuideBadge> 드롭다운에서 워크플로우를 선택합니다.
        선택하면 해당 워크플로우의 노드 구성과 상태를 분석한 요약이 채팅에 표시됩니다.
      </p>

      <H3>연관 워크플로우 찾기</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        수정 대상을 선택한 후, 옆의 <GuideBadge><Search size={12} className="inline" /> 연관 찾기</GuideBadge> 버튼을 클릭하면
        해당 워크플로우와 연결된 다른 워크플로우를 자동으로 검색합니다.
      </p>
      <CheckList
        title="감지되는 연결 유형:"
        items={[
          "Execute Workflow / Tool Workflow 노드로 직접 호출하는 관계",
          "Webhook을 통해 데이터를 주고받는 관계 (HTTP Request → Webhook)",
          "HTML이나 Code 노드 안에 Webhook URL이 포함된 경우 (딥 스캔)",
          "Error Workflow로 연결된 에러 처리 워크플로우",
          "n8n API를 통해 다른 워크플로우를 참조하는 경우",
        ]}
      />
      <Tip>연관 찾기는 선택 사항입니다. 단일 워크플로우만 수정할 때는 누르지 않아도 됩니다.</Tip>

      <H3>멀티 수정 (여러 워크플로우 참조)</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        <GuideBadge><Layers size={12} className="inline" /> 멀티 수정</GuideBadge> 드롭다운에서 추가 참조할 워크플로우를 수동으로 선택할 수 있습니다 (최대 5개).
        연관 찾기로 자동 감지된 워크플로우와 함께, 선택된 모든 워크플로우의 내용이 AI에게 컨텍스트로 전달됩니다.
      </p>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        하단에 표시되는 칩을 클릭하면 수정 대상을 전환할 수 있고, <XIcon size={12} className="inline text-white/50" /> 버튼으로 제거할 수 있습니다.
      </p>
      <Tip>AI는 한 번에 하나의 워크플로우만 수정합니다. 여러 워크플로우를 참조하더라도 순차적으로 하나씩 수정을 진행합니다.</Tip>

      <H3>JSON 불러오기</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        상단 툴바의 <GuideBadge><FolderOpen size={12} className="inline" /> JSON 불러오기</GuideBadge> 버튼을 클릭하면
        파일 선택 대화상자가 열립니다. 선택한 JSON 파일이 바로 n8n에 새 워크플로우로 배포됩니다.
      </p>

      <H3>n8n 반영 / 자동 디버깅</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        <GuideBadge><CloudUpload size={12} className="inline" /> n8n 반영</GuideBadge> — 현재 수정 중인 워크플로우를 n8n에 즉시 배포합니다.
        Webhook이 포함된 경우 자동으로 재등록(비활성화→활성화)되어 URL이 정상 작동합니다.
      </p>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        <GuideBadge><Bug size={12} className="inline" /> 자동 디버깅</GuideBadge> — n8n에서 최근 실행 에러를 가져와 AI가 자동으로 분석하고 수정합니다.
      </p>

      <H3>AI 생성 취소하기</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        AI가 응답을 생성하는 중에 전송 버튼이 <GuideBadge color="red">취소</GuideBadge>로 변합니다.
        클릭하면 생성을 즉시 중단합니다.
      </p>

      <H3>AI 모델 변경하기 (임시)</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        툴바의 <Bot size={16} className="inline text-[#a78bfa]" /> 아이콘 옆 드롭다운에서 현재 채팅에서만 사용할 모델을 바꿀 수 있습니다.
        설정 탭의 기본 모델은 변경되지 않습니다.
      </p>

      <Divider />

      <H3>이전 버전으로 되돌리기</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        채팅 기록에서 이전에 만들어진 워크플로우 메시지를 찾으면, 해당 메시지 아래에
        <GuideBadge>이 버전으로 되돌리기</GuideBadge> 버튼이 나타납니다.
      </p>
      <CheckList
        title="되돌리기를 누르면:"
        items={[
          "해당 시점 이후의 채팅 기록이 잘려나갑니다.",
          "n8n에 해당 버전의 워크플로우가 즉시 반영됩니다.",
          "이전 버전에서 다시 수정 요청을 이어갈 수 있습니다.",
        ]}
      />
      <Warning>최신 워크플로우에는 되돌리기 버튼이 표시되지 않습니다. 이미 최신 상태이기 때문입니다.</Warning>

      <Divider />

      <H3>새 채팅</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        툴바의 <GuideBadge>새 채팅</GuideBadge> 버튼을 누르면 현재 대화가 저장되고 새로운 채팅 세션이 시작됩니다.
        이전 세션은 세션 드롭다운이나 히스토리 페이지에서 다시 열 수 있습니다.
      </p>
      <Tip>현재 세션에 대화가 없으면 새 채팅 버튼을 눌러도 중복 생성되지 않습니다.</Tip>
      <Warning>AI가 응답 중일 때는 새 채팅 및 세션 전환이 비활성화됩니다. 응답이 완료된 후 전환할 수 있습니다.</Warning>

      <H3>채팅 세션 관리</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        모든 채팅은 로컬에 자동 저장됩니다. 툴바의 세션 드롭다운에서 이전 대화를 전환하거나,
        세션 목록에서 마우스를 올려 <GuideBadge color="red">삭제</GuideBadge> 버튼으로 불필요한 세션을 삭제할 수 있습니다.
        히스토리 페이지의 "채팅 세션" 탭에서도 이름 변경·삭제가 가능합니다.
      </p>
      <Tip>AI는 현재 세션의 대화 내용만 참고합니다. 새로운 주제의 워크플로우를 만들 때는 "새 채팅"으로 시작하는 것이 좋습니다.</Tip>
    </div>
  );
}


/* ====================================================================== */
/*  Section: AI 상담                                                        */
/* ====================================================================== */

function ConsultIllust() {
  return (
    <div className="flex items-center justify-center" style={{ height: 140 }}>
      <div className="w-[300px] rounded-2xl border border-white/[0.08] bg-white/[0.02] overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2 border-b border-white/[0.06] bg-white/[0.02]">
          <MessageSquare size={12} className="text-[#22d3a0]" />
          <span className="text-[11px] text-white/45 font-medium">AI 상담</span>
        </div>
        <div className="p-3 space-y-2.5">
          <motion.div className="flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            <div className="bg-[#6c63ff]/15 border border-[#6c63ff]/20 rounded-xl rounded-tr-sm px-3 py-2 max-w-[80%]">
              <span className="text-[12px] text-white/75">이 워크플로우 구조를 분석해줘</span>
            </div>
          </motion.div>
          <motion.div className="flex justify-start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
            <div className="bg-[#22d3a0]/[0.08] border border-[#22d3a0]/15 rounded-xl rounded-tl-sm px-3 py-2">
              <div className="flex items-center gap-1.5">
                <MessageSquare size={10} className="text-[#22d3a0]" />
                <span className="text-[11px] text-[#22d3a0]/80 font-medium">분석 결과를 정리했어요</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function SectionConsult() {
  return (
    <div>
      <HeroCard gradient="from-[#22d3a0]/[0.1] to-[#6c63ff]/[0.05]" borderColor="border-[#22d3a0]/[0.18]">
        <ConsultIllust />
        <h1 className="text-[26px] font-bold text-white text-center mt-4">AI 상담</h1>
        <p className="text-[16px] text-white/50 text-center mt-2">n8n에 대해 질문하고, 워크플로우를 분석·조언받으세요</p>
      </HeroCard>

      <H2><MessageSquare size={24} className="text-[#22d3a0]" /> AI 상담</H2>

      <H3>AI 상담이란?</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        AI 상담은 워크플로우를 직접 생성하거나 수정하지 않고, n8n과 자동화에 대한
        <strong className="text-white"> 질문·분석·조언</strong>을 받을 수 있는 상담 전용 채팅입니다.
        AI 생성과 별도의 채팅 세션으로 관리됩니다.
      </p>

      <ExampleBox
        title="상담 요청 예시"
        items={[
          "이 워크플로우의 구조를 분석해서 설명해줘",
          "Notion과 Slack을 연동하는 자동화가 가능할까?",
          "워크플로우 에러가 자주 나는 원인이 뭘까?",
          "이 워크플로우의 상세 문서를 작성해줘",
        ]}
      />

      <H3>AI 생성과의 차이</H3>
      <div className="grid grid-cols-2 gap-5 my-8">
        <div className="rounded-2xl bg-[#a78bfa]/[0.06] border border-[#a78bfa]/[0.15] px-6 py-5">
          <div className="flex items-center gap-3 mb-3">
            <Sparkles size={16} className="text-[#a78bfa]" />
            <span className="text-[15px] font-semibold text-[#a78bfa]/80">AI 생성</span>
          </div>
          <p className="text-[14px] text-white/50 leading-relaxed">
            워크플로우를 <strong className="text-white/65">생성·수정·배포</strong>합니다.
            새 워크플로우, JSON 불러오기, n8n 반영, 자동 디버깅 기능을 사용할 수 있습니다.
          </p>
        </div>
        <div className="rounded-2xl bg-[#22d3a0]/[0.06] border border-[#22d3a0]/[0.15] px-6 py-5">
          <div className="flex items-center gap-3 mb-3">
            <MessageSquare size={16} className="text-[#22d3a0]" />
            <span className="text-[15px] font-semibold text-[#22d3a0]/80">AI 상담</span>
          </div>
          <p className="text-[14px] text-white/50 leading-relaxed">
            워크플로우에 대해 <strong className="text-white/65">질문·분석·조언</strong>을 받습니다.
            참고 대상을 선택하면 해당 워크플로우를 맥락으로 더 정확한 답변을 받을 수 있습니다.
          </p>
        </div>
      </div>

      <H3>참고 대상 / 멀티 참고</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        AI 상담에서도 워크플로우를 <GuideBadge color="green">참고 대상</GuideBadge>으로 선택할 수 있습니다.
        선택한 워크플로우의 JSON이 AI에게 전달되어 더 정확한 분석과 답변이 가능합니다.
        <GuideBadge color="green">멀티 참고</GuideBadge>로 여러 워크플로우를 동시에 참고할 수도 있습니다.
      </p>
      <Tip>참고 대상은 필수가 아닙니다. 선택하지 않아도 n8n 전반에 대한 자유로운 질문이 가능합니다.</Tip>

      <H3>워크플로우 문서화 요청</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        참고 대상을 선택한 뒤 "이 워크플로우의 상세 문서를 작성해줘"라고 요청하면,
        AI가 워크플로우의 목적, 처리 흐름, 노드별 상세 설명, 이슈, 확장 포인트까지 포함한
        체계적인 문서를 생성합니다.
      </p>

      <CheckList
        title="문서에 포함되는 내용:"
        items={[
          "워크플로우의 목적과 해결하는 문제",
          "기대 효과 및 사용자가 얻는 가치",
          "전체 처리 흐름 (단계별 요약)",
          "노드별 역할, 설계 의도, 운영 팁",
          "자주 발생하는 이슈와 해결법",
          "확장 및 커스터마이징 포인트",
        ]}
      />

      <Divider />

      <H3>채팅 세션 관리</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        AI 상담도 AI 생성과 동일하게 세션별로 자동 저장됩니다.
        세션 드롭다운에서 이전 상담을 전환하거나, 마우스를 올려 삭제할 수 있습니다.
        AI가 응답 중일 때는 새 채팅 및 세션 전환이 비활성화됩니다.
      </p>
    </div>
  );
}


/* ====================================================================== */
/*  Section: 워크플로우 관리                                                  */
/* ====================================================================== */

function SectionWorkflows() {
  return (
    <div>
      <HeroCard gradient="from-[#22d3a0]/[0.08] to-[#6c63ff]/[0.05]" borderColor="border-[#22d3a0]/[0.15]">
        <WorkflowIllust />
        <h1 className="text-[26px] font-bold text-white text-center mt-4">워크플로우 관리</h1>
        <p className="text-[16px] text-white/50 text-center mt-2">배포된 워크플로우를 확인하고 제어하세요</p>
      </HeroCard>

      <H2><Workflow size={24} className="text-[#a78bfa]" /> 워크플로우 관리</H2>

      <H3>워크플로우 목록 확인</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        왼쪽 사이드바의 <GuideBadge>워크플로우</GuideBadge> 탭에서 n8n에 배포된 모든 워크플로우 목록을 확인할 수 있습니다.
        각 워크플로우의 이름, 활성화 상태, 최종 수정일이 표시됩니다.
      </p>
      <Tip>목록이 오래됐을 경우 우측 상단의 <RefreshCw size={14} className="inline" /> 새로고침 버튼으로 최신 상태로 갱신할 수 있습니다.</Tip>

      <H3>워크플로우 활성화 / 비활성화</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        각 워크플로우 행의 오른쪽에 있는 토글 버튼으로 활성화 상태를 바꿀 수 있습니다.
      </p>
      <div className="space-y-5 mb-8">
        <div className="flex items-center gap-4 rounded-2xl bg-[#22d3a0]/[0.08] border border-[#22d3a0]/20 px-7 py-5">
          <Power size={18} className="text-[#22d3a0] shrink-0" />
          <span className="text-[16px] text-[#22d3a0]/85 font-medium">활성화 — 스케줄/트리거에 따라 자동 실행됨</span>
        </div>
        <div className="flex items-center gap-4 rounded-2xl bg-white/[0.04] border border-white/[0.1] px-7 py-5">
          <Power size={18} className="text-white/35 shrink-0" />
          <span className="text-[16px] text-white/45 font-medium">비활성화 — 자동 실행 중지, 수동 실행만 가능</span>
        </div>
      </div>

      <H3>워크플로우 수동 실행</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        워크플로우 행의 <GuideBadge><Play size={12} className="inline" /> 실행</GuideBadge> 버튼을 누르면 즉시 한 번 실행합니다.
        실행 결과(성공/실패, 응답 데이터)가 화면에 표시됩니다.
      </p>
      <Tip>스케줄을 기다리지 않고 즉시 테스트할 때 유용합니다.</Tip>

      <H3>워크플로우 삭제</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        워크플로우 행의 <GuideBadge color="red"><Trash2 size={12} className="inline" /> 삭제</GuideBadge> 버튼을 누르면 확인 모달이 뜹니다.
        확인 후 삭제하면 n8n에서 완전히 제거됩니다.
      </p>
      <Warning>삭제된 워크플로우는 복구할 수 없습니다. 신중하게 사용하세요.</Warning>
    </div>
  );
}


/* ====================================================================== */
/*  Section: 히스토리                                                       */
/* ====================================================================== */

function SectionHistory() {
  return (
    <div>
      <HeroCard gradient="from-[#a78bfa]/[0.08] to-[#6c63ff]/[0.04]" borderColor="border-[#a78bfa]/[0.15]">
        <HistoryIllust />
        <h1 className="text-[26px] font-bold text-white text-center mt-4">히스토리</h1>
        <p className="text-[16px] text-white/50 text-center mt-2">AI가 만든 워크플로우 생성 기록을 확인하세요</p>
      </HeroCard>

      <H2><History size={24} className="text-[#a78bfa]" /> 히스토리</H2>

      <H3>생성 기록이란?</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        AI 생성으로 워크플로우를 생성할 때마다 기록이 자동으로 쌓입니다.
        최대 50개까지 보관되며, 이전에 만든 워크플로우를 다시 확인하거나 내용을 참고할 수 있습니다.
        채팅 세션은 AI 생성과 AI 상담이 분리되어 별도로 관리됩니다.
      </p>

      <H3>기록 보는 방법</H3>
      <Step number="1">왼쪽 사이드바에서 <GuideBadge>히스토리</GuideBadge> 탭을 클릭합니다.</Step>
      <Step number="2">목록에서 원하는 항목을 클릭하면 상세 정보가 표시됩니다.</Step>
      <Step number="3">상세 보기에서 AI가 생성한 워크플로우 JSON과 원본 요청 내용을 확인할 수 있습니다.</Step>

      <H3>기록 전체 삭제</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        히스토리 페이지 오른쪽 상단의 <GuideBadge color="red">기록 삭제</GuideBadge> 버튼으로 전체 기록을 한 번에 삭제할 수 있습니다.
      </p>
      <Warning>히스토리 삭제는 Easy n8n의 기록만 지웁니다. n8n에 배포된 실제 워크플로우는 영향을 받지 않습니다.</Warning>
    </div>
  );
}


/* ====================================================================== */
/*  Section: 크레덴셜                                                       */
/* ====================================================================== */

function SectionCredentials() {
  return (
    <div>
      <HeroCard gradient="from-[#f59e0b]/[0.08] to-[#6c63ff]/[0.04]" borderColor="border-[#f59e0b]/[0.15]">
        <CredentialIllust />
        <h1 className="text-[26px] font-bold text-white text-center mt-4">n8n 크레덴셜</h1>
        <p className="text-[16px] text-white/50 text-center mt-2">n8n에 등록된 인증 정보를 자동으로 감지하고 관리하세요</p>
      </HeroCard>

      <H2><KeyRound size={24} className="text-[#a78bfa]" /> n8n 크레덴셜</H2>

      <H3>크레덴셜이란?</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        크레덴셜은 Gmail, Slack, Google Sheets 등 외부 서비스에 접근하기 위한 인증 정보입니다.
        n8n에 등록된 크레덴셜 목록을 Easy n8n에 알려주면, AI가 워크플로우를 만들 때 자동으로 연결해줍니다.
      </p>

      <div className="grid grid-cols-2 gap-4 my-8">
        <div className="rounded-2xl bg-[#22d3a0]/[0.06] border border-[#22d3a0]/[0.15] px-6 py-5">
          <div className="flex items-center gap-3 mb-3">
            <Eye size={16} className="text-[#22d3a0]" />
            <span className="text-[15px] font-semibold text-[#22d3a0]/80">읽기 전용 뷰어</span>
          </div>
          <p className="text-[14px] text-white/50 leading-relaxed">
            n8n 크레덴셜 섹션은 워크플로우에서 감지된 크레덴셜 목록을 <strong className="text-white/65">보여주는 용도</strong>입니다.
            직접 수정이나 삭제는 이 섹션에서 하지 않습니다.
          </p>
        </div>
        <div className="rounded-2xl bg-[#6c63ff]/[0.06] border border-[#6c63ff]/[0.15] px-6 py-5">
          <div className="flex items-center gap-3 mb-3">
            <Plus size={16} className="text-[#a78bfa]" />
            <span className="text-[15px] font-semibold text-[#a78bfa]/80">새 서비스 추가</span>
          </div>
          <p className="text-[14px] text-white/50 leading-relaxed">
            새로운 서비스의 API Key를 등록하려면 아래의
            <strong className="text-white/65"> "서비스 연결"</strong> 섹션을 이용하세요.
          </p>
        </div>
      </div>

      <H3>크레덴셜 자동 감지 (워크플로우 스캔)</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        설정 탭 → n8n 크레덴셜 섹션의 <GuideBadge><RefreshCw size={12} className="inline" /> 워크플로우 스캔</GuideBadge> 버튼을 누르면
        n8n에 배포된 워크플로우들을 분석해서 사용 중인 크레덴셜을 자동으로 등록합니다.
      </p>
      <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] px-7 py-6 my-8">
        <p className="text-[16px] text-white/75 font-semibold mb-3">스캔 절차</p>
        <Step number="1">설정 탭 → n8n 크레덴셜 섹션으로 이동합니다.</Step>
        <Step number="2"><GuideBadge>워크플로우 스캔</GuideBadge> 버튼을 클릭합니다.</Step>
        <Step number="3">감지된 크레덴셜이 목록에 <GuideBadge color="green">자동 감지</GuideBadge> 배지와 함께 나타납니다.</Step>
      </div>
      <Tip>스캔은 현재 n8n에 배포된 워크플로우에서 참조하는 크레덴셜만 감지합니다. 아직 사용하지 않은 크레덴셜은 "서비스 연결"에서 직접 추가하세요.</Tip>
    </div>
  );
}


/* ====================================================================== */
/*  Section: 서비스 연결 (NEW)                                               */
/* ====================================================================== */

function SectionServices() {
  return (
    <div>
      <HeroCard gradient="from-[#22d3a0]/[0.1] to-[#6c63ff]/[0.06]" borderColor="border-[#22d3a0]/[0.18]">
        <ServiceIllust />
        <h1 className="text-[26px] font-bold text-white text-center mt-4">서비스 연결</h1>
        <p className="text-[16px] text-white/50 text-center mt-2">외부 서비스의 API Key를 등록하고 n8n 크레덴셜을 직접 생성하세요</p>
      </HeroCard>

      <H2><Link2 size={24} className="text-[#22d3a0]" /> 서비스 연결이란?</H2>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        Notion, Telegram, OpenAI 등 외부 서비스의 API Key를 Easy n8n에서 직접 등록하면,
        n8n에 크레덴셜이 바로 생성됩니다. AI가 워크플로우를 만들 때 이 크레덴셜을 자동으로 사용합니다.
      </p>

      <div className="rounded-2xl bg-gradient-to-r from-[#22d3a0]/[0.06] to-[#6c63ff]/[0.04] border border-[#22d3a0]/[0.12] px-7 py-6 my-8">
        <p className="text-[16px] font-semibold text-white/75 mb-4">서비스 연결 흐름</p>
        <div className="flex items-center gap-4 flex-wrap">
          {[
            { step: "1", label: "서비스 선택", desc: "목록에서 고르거나 직접 입력" },
            { step: "2", label: "API Key 입력", desc: "스키마에 따라 자동 생성된 폼" },
            { step: "3", label: "n8n에 등록", desc: "즉시 크레덴셜로 생성" },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3">
              {i > 0 && <ChevronRight size={14} className="text-white/20 shrink-0" />}
              <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] px-5 py-4">
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-6 h-6 rounded-full bg-[#22d3a0]/20 border border-[#22d3a0]/35 flex items-center justify-center text-[12px] font-bold text-[#22d3a0]">{item.step}</span>
                  <span className="text-[14px] font-semibold text-white/75">{item.label}</span>
                </div>
                <span className="text-[13px] text-white/40">{item.desc}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <H3>서비스 크레덴셜 추가하기</H3>
      <Step number="1">
        설정 탭 → <GuideBadge color="green"><Plus size={12} className="inline" /> 서비스 크레덴셜 추가</GuideBadge> 버튼을 클릭합니다.
      </Step>
      <Step number="2">
        목록에서 연결할 서비스를 선택합니다. <strong className="text-white">검색</strong>으로 빠르게 찾거나, 목록에 없으면 <strong className="text-white">직접 입력</strong>란에 n8n 크레덴셜 타입명을 입력합니다.
      </Step>
      <Step number="3">
        서비스 선택 후 자동으로 생성된 폼에 <strong className="text-white">API Key</strong>나 인증 정보를 입력합니다.
        비밀 필드는 <Eye size={12} className="inline text-white/50" /> 아이콘으로 보기/숨기기 전환이 가능합니다.
      </Step>
      <Step number="4">
        <GuideBadge color="green"><CheckCircle2 size={12} className="inline" /> n8n에 등록</GuideBadge> 버튼을 누르면 완료! n8n에 크레덴셜이 생성됩니다.
      </Step>

      <H3>지원되는 서비스</H3>
      <div className="grid grid-cols-4 gap-3 my-8">
        {[
          { emoji: "📝", name: "Notion" },
          { emoji: "✈️", name: "Telegram" },
          { emoji: "🤖", name: "OpenAI" },
          { emoji: "🔑", name: "HTTP 헤더 인증" },
          { emoji: "📊", name: "Airtable" },
          { emoji: "💬", name: "Discord" },
          { emoji: "📐", name: "Linear" },
          { emoji: "📋", name: "Jira" },
          { emoji: "📧", name: "SMTP" },
          { emoji: "🗄️", name: "MySQL" },
          { emoji: "🐘", name: "PostgreSQL" },
          { emoji: "🐙", name: "GitHub" },
          { emoji: "🦊", name: "GitLab" },
          { emoji: "💳", name: "Stripe" },
          { emoji: "☁️", name: "AWS" },
          { emoji: "📱", name: "Twilio" },
        ].map((svc, i) => (
          <div
            key={i}
            className="flex items-center gap-2.5 rounded-xl bg-white/[0.02] border border-white/[0.06] px-4 py-3"
          >
            <span className="text-[14px]">{svc.emoji}</span>
            <span className="text-[13px] text-white/55 font-medium">{svc.name}</span>
          </div>
        ))}
      </div>
      <Tip>목록에 없는 서비스도 n8n 크레덴셜 타입명을 알면 직접 입력하여 추가할 수 있습니다.</Tip>

      <H3>OAuth2 서비스 안내</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        <GuideBadge color="yellow">Gmail</GuideBadge>{" "}
        <GuideBadge color="yellow">Google Sheets</GuideBadge>{" "}
        <GuideBadge color="yellow">Slack</GuideBadge>{" "}
        <GuideBadge color="yellow">Google Drive</GuideBadge> 등
        OAuth2 인증이 필요한 서비스는 브라우저에서 로그인 과정이 필요하기 때문에
        <strong className="text-white"> n8n 웹 UI</strong>에서 직접 등록해야 합니다.
      </p>
      <Warning>
        OAuth2 서비스는 Easy n8n에서 직접 추가할 수 없습니다.
        n8n 웹 UI (Credentials → Add Credential)에서 등록한 후, 워크플로우 스캔으로 감지하세요.
      </Warning>

      <H3>크레덴셜 삭제</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        서비스 연결 목록에서 항목에 마우스를 올리면 <GuideBadge color="red"><Trash2 size={12} className="inline" /></GuideBadge> 삭제 버튼이 나타납니다.
        삭제 시 n8n에서도 해당 크레덴셜이 제거됩니다.
      </p>
      <Warning>삭제한 크레덴셜을 사용 중인 워크플로우가 있으면 실행 시 오류가 발생할 수 있습니다. 확인 후 삭제하세요.</Warning>
    </div>
  );
}


/* ====================================================================== */
/*  Section: 피드백 (NEW)                                                    */
/* ====================================================================== */

function SectionFeedback() {
  return (
    <div>
      <HeroCard gradient="from-[#f43f5e]/[0.08] to-[#fb7185]/[0.04]" borderColor="border-[#f43f5e]/[0.15]">
        <FeedbackIllust />
        <h1 className="text-[26px] font-bold text-white text-center mt-4">버그 신고 · 피드백</h1>
        <p className="text-[16px] text-white/50 text-center mt-2">Easy n8n에 대한 버그나 개선 아이디어를 직접 전달하세요</p>
      </HeroCard>

      <H2><Bug size={24} className="text-[#fb7185]" /> 버그 신고 · 피드백</H2>

      <H3>피드백 보내는 방법</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        왼쪽 사이드바 하단의 <GuideBadge color="red"><Bug size={12} className="inline" /> 버그 신고 · 피드백</GuideBadge> 버튼을 클릭하면
        피드백 모달이 열립니다.
      </p>

      <Step number="1">
        <strong className="text-white">카테고리를 선택</strong>합니다: 버그 신고, 기능 제안, 질문, 기타 중 하나를 선택하세요.
      </Step>
      <Step number="2">
        <strong className="text-white">제목과 내용</strong>을 입력합니다. 버그의 경우 재현 방법을 함께 적어주면 더 빠르게 해결할 수 있습니다.
      </Step>
      <Step number="3">
        <strong className="text-white">보내기</strong> 버튼을 클릭하면 개발팀에게 직접 전달됩니다.
      </Step>

      <H3>카테고리 안내</H3>
      <div className="grid grid-cols-2 gap-4 my-8">
        {[
          { emoji: "🐛", label: "버그 신고", desc: "프로그램 오류나 비정상 동작을 발견했을 때", color: "#f43f5e" },
          { emoji: "💡", label: "기능 제안", desc: "새로운 기능이나 개선 사항을 제안할 때", color: "#6c63ff" },
          { emoji: "❓", label: "질문", desc: "사용법이나 기능에 대해 궁금한 점이 있을 때", color: "#f59e0b" },
          { emoji: "💬", label: "기타", desc: "그 외 전달하고 싶은 내용이 있을 때", color: "#22d3a0" },
        ].map((cat, i) => (
          <div
            key={i}
            className="rounded-2xl border px-6 py-5"
            style={{ background: `${cat.color}08`, borderColor: `${cat.color}20` }}
          >
            <div className="flex items-center gap-3 mb-2">
              <span className="text-[18px]">{cat.emoji}</span>
              <span className="text-[15px] font-semibold" style={{ color: `${cat.color}CC` }}>{cat.label}</span>
            </div>
            <p className="text-[14px] text-white/45 leading-relaxed">{cat.desc}</p>
          </div>
        ))}
      </div>

      <Tip>피드백은 Google Chat을 통해 개발팀에게 실시간으로 전달됩니다. 이름은 선택 사항이며, 익명으로도 보낼 수 있습니다.</Tip>
    </div>
  );
}


/* ====================================================================== */
/*  Section: 팁 & 기타 (NEW)                                                */
/* ====================================================================== */

function SectionTips() {
  return (
    <div>
      <HeroCard gradient="from-[#fbbf24]/[0.08] to-[#f59e0b]/[0.04]" borderColor="border-[#fbbf24]/[0.15]">
        <TipsIllust />
        <h1 className="text-[26px] font-bold text-white text-center mt-4">팁 & 기타</h1>
        <p className="text-[16px] text-white/50 text-center mt-2">Easy n8n을 더 잘 활용하는 방법들</p>
      </HeroCard>

      <H2><Lightbulb size={24} className="text-[#fbbf24]" /> 유용한 팁</H2>

      <H3>AI에게 더 좋은 결과물 받기</H3>
      <div className="space-y-4 my-8">
        {[
          { title: "구체적으로 요청하세요", desc: "\"알림 보내줘\" 보다 \"매주 월요일 9시에 Slack #general 채널로 주간 리포트를 보내줘\"가 더 좋은 결과를 만듭니다.", icon: Sparkles, color: "#6c63ff" },
          { title: "서비스 이름을 명시하세요", desc: "\"이메일\" 대신 \"Gmail\", \"메신저\" 대신 \"Slack\"처럼 구체적인 서비스 이름을 사용하세요.", icon: Link2, color: "#22d3a0" },
          { title: "단계별로 수정하세요", desc: "한 번에 모든 걸 바꾸려 하지 말고, 하나씩 수정 요청을 하면 더 정확합니다.", icon: GitBranch, color: "#a78bfa" },
          { title: "에러가 나면 자동 디버깅을 사용하세요", desc: "워크플로우 실행 중 에러가 발생하면, AI가 자동으로 분석하고 수정해줍니다.", icon: Bug, color: "#fb7185" },
        ].map((tip, i) => (
          <div key={i} className="flex gap-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] px-7 py-5">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
              style={{ background: `${tip.color}12`, border: `1px solid ${tip.color}25` }}
            >
              <tip.icon size={17} style={{ color: tip.color }} />
            </div>
            <div>
              <div className="text-[16px] font-semibold text-white/80 mb-1">{tip.title}</div>
              <div className="text-[15px] text-white/50 leading-relaxed">{tip.desc}</div>
            </div>
          </div>
        ))}
      </div>

      <H3>온보딩 가이드</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        처음 사용하시는 분을 위한 온보딩 가이드가 준비되어 있습니다.
        앱 최초 실행 시 자동으로 표시되며, 다음 방법으로 다시 볼 수 있습니다:
      </p>
      <CheckList
        title="온보딩 다시 보는 방법:"
        items={[
          "사이드바 하단의 \"온보딩 다시 보기\" 버튼 클릭",
          "설정 탭 → 온보딩 가이드 → 토글을 ON으로 전환",
        ]}
      />

      <H3>사이드바 기능 정리</H3>
      <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] divide-y divide-white/[0.05] my-8 overflow-hidden">
        {[
          { icon: Sparkles, label: "AI 생성", desc: "워크플로우 생성·수정", color: "#a78bfa" },
          { icon: MessageSquare, label: "AI 상담", desc: "n8n 질문·분석·조언", color: "#22d3a0" },
          { icon: Workflow, label: "워크플로우", desc: "전체 목록 관리·실행·삭제", color: "#6c63ff" },
          { icon: History, label: "히스토리", desc: "생성 기록·채팅 세션 관리", color: "#6c63ff" },
          { icon: Settings, label: "설정", desc: "API 키·모델·크레덴셜·서비스 연결", color: "#6c63ff" },
          { icon: BookOpen, label: "사용자 가이드", desc: "기능 설명서 (지금 보고 있는 페이지)", color: "#6c63ff" },
          { icon: HelpCircle, label: "온보딩 다시 보기", desc: "초보자용 시작 가이드 팝업", color: "#a78bfa" },
          { icon: Bug, label: "버그 신고 · 피드백", desc: "개발팀에 직접 피드백 전달", color: "#fb7185" },
        ].map((item, i) => (
          <div key={i} className="flex items-center gap-4 px-7 py-4">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: `${item.color}12` }}
            >
              <item.icon size={16} style={{ color: item.color }} />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-semibold text-white/75">{item.label}</span>
              <span className="text-[14px] text-white/40 ml-3">{item.desc}</span>
            </div>
          </div>
        ))}
      </div>

      <Divider />

      <H3>자주 묻는 질문</H3>
      <div className="space-y-4 my-8">
        {[
          { q: "워크플로우를 잘못 만들었어요. 되돌릴 수 있나요?", a: "네! AI 생성에서 이전 버전의 워크플로우 메시지 아래 \"이 버전으로 되돌리기\" 버튼을 클릭하세요." },
          { q: "n8n 연결이 안 돼요.", a: "설정에서 n8n URL과 API Key가 정확한지 확인하세요. 좌측 하단 상태 표시기가 \"n8n 연결됨\"인지 확인합니다." },
          { q: "OAuth2 서비스 (Gmail 등)는 어떻게 추가하나요?", a: "n8n 웹 UI에서 직접 등록한 후, Easy n8n의 \"워크플로우 스캔\"으로 감지하세요." },
          { q: "설정을 초기화하면 워크플로우도 삭제되나요?", a: "아니요. Easy n8n의 설정만 초기화됩니다. n8n에 배포된 워크플로우는 그대로 남습니다." },
        ].map((faq, i) => (
          <div key={i} className="rounded-2xl bg-white/[0.02] border border-white/[0.06] px-7 py-5">
            <div className="flex items-start gap-3 mb-3">
              <span className="text-[14px] font-bold text-[#a78bfa] shrink-0">Q.</span>
              <span className="text-[16px] font-semibold text-white/80">{faq.q}</span>
            </div>
            <div className="flex items-start gap-3 ml-0.5">
              <span className="text-[14px] font-bold text-[#22d3a0] shrink-0">A.</span>
              <span className="text-[16px] text-white/55 leading-relaxed">{faq.a}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


/* ====================================================================== */
/*  Section Component Map                                                  */
/* ====================================================================== */

const SECTION_COMPONENTS = {
  start:       SectionStart,
  settings:    SectionSettings,
  chat:        SectionChat,
  consult:     SectionConsult,
  workflows:   SectionWorkflows,
  history:     SectionHistory,
  credentials: SectionCredentials,
  services:    SectionServices,
  feedback:    SectionFeedback,
  tips:        SectionTips,
};


/* ====================================================================== */
/*  Main Page                                                              */
/* ====================================================================== */

export default function GuidePage() {
  const [active, setActive] = useState("start");
  const activeIdx = SECTIONS.findIndex(s => s.id === active);
  const Content = SECTION_COMPONENTS[active];
  const prev = SECTIONS[activeIdx - 1];
  const next = SECTIONS[activeIdx + 1];

  return (
    <div className="flex h-full">
      {/* Left nav */}
      <aside className="w-[260px] shrink-0 border-r border-white/[0.06] bg-[var(--bg-surface)] flex flex-col" style={{ paddingTop: 80 }}>
        <div className="px-6 mb-6">
          <p className="text-[16px] font-bold text-white/50">목차</p>
        </div>
        <nav className="flex flex-col gap-2 px-3 overflow-y-auto pb-6">
          {SECTIONS.map(({ id, icon: Icon, label }) => {
            const isActive = active === id;
            return (
              <button
                key={id}
                onClick={() => setActive(id)}
                className={cn(
                  "flex items-center gap-4 px-6 py-4.5 rounded-xl text-left transition-all cursor-pointer",
                  isActive
                    ? "bg-[#6c63ff]/[0.14] text-white"
                    : "text-white/60 hover:bg-white/[0.04] hover:text-white/85"
                )}
              >
                <Icon size={19} className={isActive ? "text-[#a78bfa]" : "text-white/45"} />
                <span className="text-[16px] font-semibold">{label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-y-auto" key={active}>
        <div style={{ paddingLeft: 60, paddingRight: 60, paddingTop: 56, paddingBottom: 56 }}>
          <Content />

          {/* Prev / Next */}
          <Divider />
          <div className="flex items-center justify-between">
            {prev ? (
              <button
                onClick={() => setActive(prev.id)}
                className="flex items-center gap-5 rounded-2xl border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/[0.18] transition-all px-8 py-6 cursor-pointer"
              >
                <ChevronRight size={17} className="text-white/50 rotate-180 shrink-0" />
                <div className="text-left">
                  <div className="text-[13px] text-white/40 mb-1">이전</div>
                  <div className="text-[16px] font-semibold text-white/75">{prev.label}</div>
                </div>
              </button>
            ) : <div />}
            {next && (
              <button
                onClick={() => setActive(next.id)}
                className="flex items-center gap-5 rounded-2xl border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/[0.18] transition-all px-8 py-6 ml-auto cursor-pointer"
              >
                <div className="text-right">
                  <div className="text-[13px] text-white/40 mb-1">다음</div>
                  <div className="text-[16px] font-semibold text-white/75">{next.label}</div>
                </div>
                <ChevronRight size={17} className="text-white/50 shrink-0" />
              </button>
            )}
          </div>
          <div className="h-14" />
        </div>
      </main>
    </div>
  );
}
