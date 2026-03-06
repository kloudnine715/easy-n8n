import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  Rocket, Settings, MessageSquare, Workflow, History,
  KeyRound, ChevronRight, Lightbulb, AlertTriangle, CheckCircle2,
  ArrowRight, RotateCcw, Play, Power, Trash2, Bot, RefreshCw,
  Search, Layers, CloudUpload, Bug, FolderOpen, X as XIcon,
} from "lucide-react";

const SECTIONS = [
  { id: "start",       icon: Rocket,        label: "시작하기" },
  { id: "settings",    icon: Settings,      label: "설정하기" },
  { id: "chat",        icon: MessageSquare, label: "AI 채팅" },
  { id: "workflows",   icon: Workflow,      label: "워크플로우 관리" },
  { id: "history",     icon: History,       label: "히스토리" },
  { id: "credentials", icon: KeyRound,      label: "크레덴셜" },
];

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

/* ====== Section: 시작하기 ====== */
function SectionStart() {
  return (
    <div>
      <div className="rounded-3xl bg-gradient-to-br from-[#6c63ff]/[0.15] to-[#a78bfa]/[0.07] border border-[#6c63ff]/[0.25] px-12 py-12 mb-12 text-center">
        <div style={{ fontSize: 56, lineHeight: 1, marginBottom: 20 }}>&#x1F680;</div>
        <h1 className="text-[32px] font-extrabold text-white mb-4">Easy n8n에 오신 것을 환영합니다!</h1>
        <p className="text-[18px] text-white/65 leading-[1.9]">
          AI에게 말하듯 설명하면 n8n 워크플로우가 자동으로 만들어지는 도구입니다.<br />
          코딩 없이, 자연어만으로 자동화를 시작해보세요.
        </p>
      </div>

      <H2><Rocket size={24} className="text-[#a78bfa]" /> Easy n8n이란?</H2>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        Easy n8n은 복잡한 n8n 워크플로우를 AI와 대화하듯 만들 수 있게 도와주는 앱입니다.
        n8n을 몰라도 괜찮습니다. 원하는 자동화를 글로 설명하면 AI가 알아서 만들어줍니다.
      </p>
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
      <Warning>세 가지 중 하나라도 빠지면 워크플로우 생성이 안 됩니다. 설정을 먼저 완료해주세요.</Warning>
    </div>
  );
}

/* ====== Section: 설정하기 ====== */
function SectionSettings() {
  return (
    <div>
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
      <Tip>모델은 AI 채팅 화면에서도 임시로 변경할 수 있습니다. 여기서 설정한 값이 기본값으로 사용됩니다.</Tip>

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

/* ====== Section: AI 채팅 ====== */
function SectionChat() {
  return (
    <div>
      <H2><MessageSquare size={24} className="text-[#a78bfa]" /> AI 채팅</H2>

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

      <H3>채팅 초기화</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        입력창 오른쪽의 <RotateCcw size={15} className="inline text-white/50" /> 버튼을 누르면 채팅 기록이 초기화되고 새 워크플로우 생성을 처음부터 시작합니다.
      </p>
      <Warning>채팅 초기화는 채팅 기록만 지웁니다. n8n에 이미 배포된 워크플로우는 그대로 남습니다.</Warning>
    </div>
  );
}

/* ====== Section: 워크플로우 관리 ====== */
function SectionWorkflows() {
  return (
    <div>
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
        워크플로우 행의 <GuideBadge color="red"><Trash2 size={12} className="inline" /> 삭제</GuideBadge> 버튼을 누르면 확인 모달이 뜨습니다.
        확인 후 삭제하면 n8n에서 완전히 제거됩니다.
      </p>
      <Warning>삭제된 워크플로우는 복구할 수 없습니다. 신중하게 사용하세요.</Warning>
    </div>
  );
}

/* ====== Section: 히스토리 ====== */
function SectionHistory() {
  return (
    <div>
      <H2><History size={24} className="text-[#a78bfa]" /> 히스토리</H2>

      <H3>생성 기록이란?</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        AI 채팅으로 워크플로우를 생성할 때마다 기록이 자동으로 쌓입니다.
        최대 50개까지 보관되며, 이전에 만든 워크플로우를 다시 확인하거나 내용을 참고할 수 있습니다.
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

/* ====== Section: 크레덴셜 ====== */
function SectionCredentials() {
  return (
    <div>
      <H2><KeyRound size={24} className="text-[#a78bfa]" /> 크레덴셜</H2>

      <H3>크레덴셜이란?</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        크레덴셜은 Gmail, Slack, Google Sheets 등 외부 서비스에 접근하기 위한 인증 정보입니다.
        n8n에 등록된 크레덴셜 목록을 Easy n8n에 알려주면, AI가 워크플로우를 만들 때 자동으로 연결해줍니다.
      </p>
      <Tip>실제 API 키나 비밀번호는 저장되지 않습니다. n8n에 등록된 크레덴셜의 <strong>이름과 종류</strong>만 참고합니다.</Tip>

      <H3>크레덴셜 자동 감지</H3>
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

      <H3>크레덴셜 직접 추가</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        아직 워크플로우에서 사용하지 않지만 미리 등록해두고 싶을 때 사용합니다.
        크레덴셜 목록 아래의 <GuideBadge>+ 직접 추가</GuideBadge> 버튼을 클릭하세요.
      </p>
      <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] px-7 py-6 my-8">
        <p className="text-[16px] text-white/75 font-semibold mb-4">입력 항목</p>
        <div className="space-y-4">
          {[
            ["종류", "Gmail, Slack 등 서비스 종류 선택"],
            ["이름", "n8n → Credentials 화면에서 보이는 이름을 그대로 입력"],
          ].map(([label, desc]) => (
            <div key={label} className="flex items-start gap-3">
              <ArrowRight size={15} className="text-[#6c63ff]/60 shrink-0 mt-1" />
              <span className="text-[16px] text-white/72 leading-[1.9]">
                <strong className="text-white/85">{label}</strong>: {desc}
              </span>
            </div>
          ))}
        </div>
      </div>
      <Warning>이름을 n8n에 등록된 것과 다르게 입력하면 AI가 워크플로우 생성 시 연결에 실패할 수 있습니다. 정확히 입력해주세요.</Warning>

      <H3>크레덴셜 삭제</H3>
      <p className="text-[17px] text-white/72 leading-[1.9] mb-5">
        직접 추가한 크레덴셜만 삭제할 수 있습니다. 자동 감지된 항목은 워크플로우 스캔 결과에 따라 갱신됩니다.
        삭제는 Easy n8n 목록에서만 제거되며, n8n 서버의 실제 크레덴셜에는 영향을 주지 않습니다.
      </p>
    </div>
  );
}

const SECTION_COMPONENTS = {
  start:       SectionStart,
  settings:    SectionSettings,
  chat:        SectionChat,
  workflows:   SectionWorkflows,
  history:     SectionHistory,
  credentials: SectionCredentials,
};

/* ── Main ── */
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
        <nav className="flex flex-col gap-2 px-3">
          {SECTIONS.map(({ id, icon: Icon, label }) => {
            const isActive = active === id;
            return (
              <button
                key={id}
                onClick={() => setActive(id)}
                className={cn(
                  "flex items-center gap-4 px-6 py-4.5 rounded-xl text-left transition-all",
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
      <main className="flex-1 overflow-y-auto">
        <div style={{ paddingLeft: 60, paddingRight: 60, paddingTop: 56, paddingBottom: 56 }}>
          <Content />

          {/* Prev / Next */}
          <Divider />
          <div className="flex items-center justify-between">
            {prev ? (
              <button
                onClick={() => setActive(prev.id)}
                className="flex items-center gap-5 rounded-2xl border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/[0.18] transition-all px-8 py-6"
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
                className="flex items-center gap-5 rounded-2xl border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/[0.18] transition-all px-8 py-6 ml-auto"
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
