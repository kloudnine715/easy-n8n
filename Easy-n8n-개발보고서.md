# Easy n8n 개발 과정 보고서

**프로젝트:** Easy n8n — AI 기반 n8n 워크플로우 자동 생성 데스크탑 도구  
**개발 기간:** 2026년 ~ 진행중  
**개발 환경:** Windows, Cursor IDE with Claude 4.6 Opus  
**주요 기술:** Tauri 2 (Rust), React 19, Vite 7, Tailwind CSS 4, Zustand, TanStack Query, Axios, SSE Streaming, n8n REST API, OpenAI-compatible AI Gateway

---

## 1. 프로젝트 배경 및 목적

### 문제 정의

n8n은 강력한 오픈소스 워크플로우 자동화 도구이지만, 워크플로우를 만들려면 노드 개념 이해, JSON 구조 파악, 트리거/액션 설정 등 상당한 학습 곡선이 존재한다. 특히 비개발자가 "매일 아침 뉴스를 요약해서 Slack으로 보내줘" 같은 단순한 자동화를 구현하려면, n8n 에디터에서 노드를 하나씩 배치하고 연결해야 하는 반복적이고 전문적인 작업이 필요하다.

### 목표

- 자연어로 워크플로우를 설명하면 AI가 n8n 워크플로우 JSON을 자동 생성하고 배포
- n8n을 전혀 모르는 사용자도 채팅만으로 자동화 구축 가능
- 워크플로우 관리(실행, 수정, 삭제, 활성화)를 직관적인 UI로 제공
- 크레덴셜(Gmail, Slack 등 외부 서비스 인증)을 자동 감지하여 AI가 워크플로우 생성 시 연결
- Tauri 기반 데스크탑 앱으로 설치 없이 배포

---

## 2. 아키텍처 설계

### 최종 아키텍처

```
Tauri Desktop App                External Backend              External Services
┌─────────────────┐         ┌───────────────────┐         ┌──────────────┐
│  React Frontend │  HTTP   │  Python Server    │  HTTPS  │  AI Gateway  │
│  (Vite + React) │ ──────▶ │  (Port 18765)     │ ──────▶ │  (GPT, etc.) │
│                 │   SSE   │                   │         └──────────────┘
│  Tailwind CSS   │ ◀────── │  - Chat Stream    │
│  Zustand Store  │         │  - Workflow CRUD  │  HTTPS  ┌──────────────┐
│  React Query    │         │  - Credential Mgmt│ ──────▶ │  n8n Server  │
└────────┬────────┘         │  - Health Check   │         │  (REST API)  │
         │                  └───────────────────┘         └──────────────┘
    Tauri Shell
    (Rust, 윈도우 관리)
```

### 구성 요소

| 구성 요소 | 역할 | 기술 |
|-----------|------|------|
| Tauri Shell | 데스크탑 윈도우 관리, 내장 Python 서버 실행/종료 | Rust, Tauri 2, tauri-plugin-opener, tauri-plugin-shell |
| React Frontend | 전체 UI, 채팅, 워크플로우 관리, 설정 | React 19, Vite 7, Tailwind CSS 4 |
| State Management | 클라이언트 상태 관리 (설정, 채팅, 히스토리) | Zustand (persist), TanStack React Query |
| UI Components | 디자인 시스템 (Button, Card, Modal 등) | Radix UI, CVA, shadcn/ui 패턴 |
| Embedded Backend | AI 호출, n8n API 프록시, 설정 저장 | Python 3.12 (내장), FastAPI, httpx |
| AI Gateway | 사내 AI 프록시 (GPT, Claude, Gemini 등) | OpenAI-compatible API |
| n8n Server | 워크플로우 실행 엔진 | n8n REST API |

### 설계 의사결정

- **Tauri를 셸로만 사용:** Tauri는 데스크탑 윈도우 관리만 담당하고, 비즈니스 로직은 별도 Python 백엔드에서 처리. Rust로 AI/n8n 로직을 구현하면 개발 속도가 크게 떨어지므로, 이미 검증된 Python 생태계(FastAPI, httpx)를 활용
- **SSE(Server-Sent Events) 스트리밍:** AI 응답은 토큰 단위로 스트리밍되어야 UX가 자연스러움. WebSocket 대신 SSE를 선택하여 단방향 스트리밍에 최적화하고 구현 복잡도를 낮춤
- **HashRouter 사용:** Tauri의 file:// 프로토콜 환경에서 BrowserRouter가 동작하지 않으므로 HashRouter 채택
- **Zustand + persist:** 설정, 테마, 히스토리를 localStorage에 자동 저장하여 앱 재시작 시에도 유지
- **외부 백엔드 분리:** 프론트엔드와 백엔드를 분리하여 독립적으로 개발/배포 가능하게 설계. 백엔드는 별도 프로세스로 실행

---

## 3. 개발 과정

### Phase 1: 기반 구축 — Tauri + React 프로젝트 셋업

**Tauri 2 + React 19 + Vite 7 초기화**

- `create-tauri-app`으로 프로젝트 생성
- Vite 7 기반 React 프론트엔드 구성
- Tauri 설정: 윈도우 크기 1280×820, 최소 1024×680, 중앙 배치
- `tauri-plugin-opener`로 외부 링크 브라우저 오픈 기능 추가

**API 클라이언트 구축**

- Axios 인스턴스 생성 (`http://127.0.0.1:18765` 기반)
- 응답 인터셉터에서 `r.data` 자동 추출, 에러 메시지 정규화
- SSE 스트리밍용 `fetch` 기반 `streamChat()` 함수 구현

**Zustand 상태 관리**

- `useAppStore`: settings, theme, chatHistory, lastWorkflow, editingWorkflow, history 등 통합 관리
- `persist` 미들웨어로 settings, theme, onboarded, history를 localStorage에 자동 저장
- `partialize`로 채팅 기록(chatHistory)은 영속화에서 제외 (세션 단위)

### Phase 2: 핵심 기능 — AI 생성(채팅) 및 워크플로우 생성

**SSE 기반 AI 채팅 스트리밍**

채팅 메시지를 백엔드의 `/stream/chat` 엔드포인트로 전송하면, SSE로 실시간 응답이 스트리밍된다.

SSE 이벤트 구조:
| Step | 역할 |
|------|------|
| `thinking` | AI가 요청을 분석 중 |
| `llm_calling` | AI 모델 호출 중 |
| `progress` | 워크플로우 생성 진행 |
| `validating` | n8n 워크플로우 JSON 검증 중 |
| `retrying` | 실패 후 재시도 |
| `token` | 텍스트 토큰 스트리밍 |
| `done` | 최종 결과 (action, workflow, message, tip) |
| `error` | 에러 메시지 |

**워크플로우 자동 배포 흐름**

```
사용자 입력 → SSE 스트리밍 → AI 응답 파싱 → action 분기:
├── "generate": 새 워크플로우 → POST /deploy → 활성화
├── "patch":    기존 수정 → PUT /deploy/:id → 활성화
└── "manage":   activate/deactivate/run/delete 실행
```

- 배포 후 활성화 시 최대 2회 재시도 (1.5초 간격) — n8n 서버의 타이밍 이슈 대응
- 동일 이름의 워크플로우는 업데이트, 다른 이름은 신규 생성 (Companion Workflow 로직)
- 배포 결과(성공/실패, 활성화 여부)를 채팅 메시지로 즉시 피드백

**채팅 부가 기능**

- 이미지 첨부: 클립보드 붙여넣기(Ctrl+V) → 최대 3장, 1024px 리사이징 → JPEG 0.7 품질 → Base64 전송
- 새 워크플로우 모달: 이름(선택), 트리거 타입(스케줄/웹훅/수동/자동감지), 설명(필수) 입력
- JSON 임포트: 파일 불러오기 → 미리보기 → 바로 배포 또는 AI로 수정
- 수정 대상 선택: 기존 워크플로우를 드롭다운에서 선택하면 해당 워크플로우 위에서 수정
- 모델 선택: 채팅별로 AI 모델 임시 변경 가능 (설정의 기본 모델은 유지)
- 버전 되돌리기: 이전 채팅에서 생성된 워크플로우로 즉시 복원 + n8n 반영
- 자동 디버깅: 워크플로우 실행 오류 시 SSE 기반 자동 수정 (최대 3회)

### Phase 3: 워크플로우 관리 및 보조 기능

**워크플로우 목록 페이지**

- n8n API에서 전체 워크플로우 목록 조회 (TanStack Query로 캐싱)
- 각 워크플로우별 작업: 실행, 수정(채팅으로 이동), JSON 다운로드, 활성화/비활성화 토글, 삭제
- 활성 상태를 Badge 컴포넌트로 시각적 표시 (활성: 초록, 비활성: 회색)
- 삭제 시 확인 모달, 실행 시 결과 모달(JSON 형태)

**히스토리 페이지**

- AI 생성으로 워크플로우 생성 시마다 자동 기록 (Zustand persist)
- 최대 50개 보관 (`.slice(0, 50)`)
- 상대 시간 표시 ("방금 전", "3분 전", "2시간 전", 날짜)
- 상세 보기 모달: AI 메시지 + 워크플로우 JSON
- JSON 다운로드, 전체 삭제 기능

**설정 페이지**

- **AI 설정**: Gateway 주소 (공개/사내 전용/직접 입력), API Key (마스킹 + 수정 모드)
- **기본 AI 모델**: 드롭다운 선택, 백엔드 `/models` API에서 목록 조회
- **n8n 연결**: URL + API Key, 연결 상태 실시간 표시 (15초 폴링)
- **상태 카드**: n8n 연결 상태, 현재 AI 모델을 카드 형태로 시각화
- **위험 구역**: 모든 설정 초기화 (확인 모달)
- 필드별 개별 저장 + 전체 저장 지원

**크레덴셜 관리**

- 워크플로우 스캔: n8n에 배포된 워크플로우를 분석하여 사용 중인 크레덴셜 자동 감지
- 수동 추가: 16+종 크레덴셜 타입 (Gmail, Slack, OpenAI, MySQL, PostgreSQL 등) + 커스텀 타입
- AI가 워크플로우 생성 시 등록된 크레덴셜을 자동으로 연결
- 실제 API 키/비밀번호는 저장하지 않음 — n8n에 등록된 크레덴셜의 이름과 종류만 참고

### Phase 4: UI/UX 디자인 시스템 구축

**shadcn/ui 패턴 도입**

기존의 인라인 스타일 기반 UI에서, 체계적인 디자인 시스템으로 전환했다.

- `components.json`, `jsconfig.json`, `src/lib/utils.js` 생성
- `@` 경로 별칭 설정 (Vite + jsconfig)
- `cn()` 유틸리티: `clsx` + `tailwind-merge`로 클래스 충돌 해결

**CSS 변수 기반 다크 테마**

```css
:root {
  --background: #0b0d12;
  --foreground: #dde0ea;
  --primary: #6c63ff;
  --card: #15171e;
  --destructive: #f43f5e;
  --success: #22d3a0;
  --warning: #f5a623;
  --border: rgba(255,255,255, 0.08);
  /* ... */
}
```

- `@theme inline`으로 Tailwind CSS 4의 시맨틱 컬러 시스템과 연동
- Pretendard 폰트 적용 (한국어 최적화)
- 기존 레거시 CSS 변수(`--bg-base`, `--accent-hex` 등) 호환 유지

**재구축한 컴포넌트**

| 컴포넌트 | 특징 |
|----------|------|
| `Button` | CVA 기반 5가지 variant (primary, secondary, danger, success, ghost), 4가지 size, 인라인 style로 정밀한 height/padding/minWidth 제어, icon-only 모드, loading 상태, `shrink-0` |
| `Card` | hover, glow, padding props, 시맨틱 변수 기반 배경/테두리 |
| `Modal` | Radix UI Dialog 기반, 접근성 보장 (Portal, Overlay, Title, Close), 3가지 size |
| `Input` | label, hint, error, icon 지원, Textarea 별도 컴포넌트 |
| `Select` | 커스텀 드롭다운 (Radix 미사용), 인라인 style로 padding 보장, 3가지 size |
| `Badge` | CVA 기반 5가지 variant, `min-w-[72px]`로 일관된 크기 |
| `Separator` | Radix UI Separator 기반 |

### Phase 5: 사용자 가이드

**인앱 가이드 페이지**

- 10개 섹션: 시작하기, 설정하기, AI 생성, AI 상담, 워크플로우 관리, 히스토리, 크레덴셜, 서비스 연결, 피드백, 팁 & 기타
- 각 섹션에 Framer Motion 기반 CSS 일러스트 히어로 카드
- 사이드바 목차 네비게이션 + 이전/다음 탐색
- 전용 컴포넌트: `Tip`, `Warning`, `Step`, `ExampleBox`, `CheckList`, `GuideBadge`, `HeroCard`, `Divider`
- FAQ, 사이드바 기능 정리표, AI 활용 팁 포함
- 모든 기능의 사용법, 주의사항, 예시를 한국어로 상세 설명

### Phase 6: 코드 리팩토링

대형 파일을 분리하여 유지보수성과 가독성을 개선했다. 기능 변경 없이 구조만 재편.

**ChatPage.jsx 분리 (~1,300줄 → ~330줄)**

| 추출 대상 | 파일 | 역할 |
|-----------|------|------|
| SSE 스트리밍 로직 | `hooks/useChatStream.js` | 채팅 전송, SSE 파싱, 워크플로우 배포/활성화 |
| 워크플로우 액션 | `hooks/useWorkflowActions.js` | 수동 배포, 자동 디버깅, 버전 되돌리기 |
| 채팅 버블 | `components/chat/ChatBubbles.jsx` | `UserBubble`, `AiBubble` |
| 상단 액션 바 | `components/chat/ChatToolbar.jsx` | 새 워크플로우, JSON 불러오기, 모델 선택, 배포 버튼 |
| 새 워크플로우 모달 | `components/chat/NewWorkflowModal.jsx` | 이름/트리거/설명 입력 모달 |
| JSON 미리보기 모달 | `components/chat/ImportPreviewModal.jsx` | 불러온 JSON 워크플로우 미리보기 |

**SettingsPage.jsx 분리 (~1,060줄 → ~330줄)**

| 추출 대상 | 파일 | 역할 |
|-----------|------|------|
| 섹션 제목/필드 라벨 | `components/settings/SectionTitle.jsx` | `SectionTitle`, `FieldLabel` |
| 비밀 입력 필드 | `components/settings/SecretInput.jsx` | 마스킹, 수정/저장/취소 모드 |
| 텍스트 입력 필드 | `components/settings/TextInput.jsx` | 수정/저장/취소 모드 |
| 크레덴셜 관리 | `components/settings/CredentialsSection.jsx` | 스캔, 목록, 추가, 삭제 |

### Phase 7: 코드 품질 개선

| 항목 | 변경 내용 |
|------|-----------|
| `clsx` → `cn` 통일 | 12개 파일에서 `clsx` 직접 호출을 `cn()`으로 교체. `tailwind-merge` 충돌 방지가 전체에 일관 적용 |
| GuidePage Badge 충돌 해소 | 가이드 전용 `Badge`를 `GuideBadge`로 이름 변경하여 공용 `Badge` 컴포넌트와 구분 |
| `editingWorkflow` 상태 중복 제거 | ChatPage의 `localEditing`(로컬 state)을 제거하고 Zustand `editingWorkflow` 하나로 통합 |
| 빈 catch 블록 정리 | 8개의 빈 `catch {}` / `.catch(() => {})` 블록에 `console.warn` 추가 |
| Tauri lib.rs 정리 | 미사용 `greet` 커맨드 및 `invoke_handler` 제거 |

### Phase 8: Toast 알림 시스템

기존의 브라우저 `alert()` 호출(9개)을 모두 커스텀 Toast 알림으로 교체했다.

- `store/toastStore.js`: Zustand 기반 토스트 상태 관리 + `toast.success()`, `toast.error()`, `toast.warn()`, `toast.info()` 헬퍼
- `components/ui/Toast.jsx`: 우하단 슬라이드 인 애니메이션, 4초 후 자동 사라짐, 수동 닫기 지원
- 타입별 아이콘/색상 구분: 성공(초록), 에러(빨강), 경고(주황), 정보(보라)

### Phase 9: 실행파일 빌드 (내장 Python 방식)

배포를 위해 Python 백엔드를 Tauri 앱에 내장하여 단일 설치 파일로 만들었다. 사용자 PC에 Python이 설치되어 있지 않아도 동작한다.

**litellm → httpx 직접 호출 전환**

백엔드 의존성 경량화를 위해 `litellm`(150~300MB)을 제거하고 `httpx`로 OpenAI-compatible API를 직접 호출하도록 `llm.py`를 교체했다. SSE 스트리밍 파싱도 직접 구현.

| 패키지 | 변경 | 사유 |
|--------|------|------|
| litellm | 삭제 | httpx로 대체 (OpenAI 호환 API만 사용) |
| boto3 | 삭제 | AWS 기능 미사용 |
| rich | 삭제 | CLI 전용 |
| typer | 삭제 | CLI 전용 |

**내장 Python 배포판 (`build_dist.bat`)**

- Python 3.12.10 embeddable (15MB) 다운로드 + 해제
- `python312._pth`에서 `import site` 활성화 → pip 설치
- 최소 의존성만 설치: `fastapi`, `uvicorn`, `httpx`, `python-dotenv`
- 서버 코드를 `src-tauri/resources/server/`에 distribution layout으로 배치
- 총 resources 크기: ~51MB

**Tauri 리소스 번들링 + 서버 자동 시작/종료**

| 설정 파일 | 변경 내용 |
|-----------|-----------|
| `tauri.conf.json` | `bundle.resources`에 python/server/.env 글로브 패턴 추가, 타겟을 NSIS로 지정 |
| `Cargo.toml` | `tauri-plugin-shell = "2"` 추가 |
| `capabilities/default.json` | `shell:allow-spawn`, `shell:allow-kill` 권한 추가 |
| `lib.rs` | `setup()`에서 내장 Python으로 서버 자동 실행, `RunEvent::Exit`에서 프로세스 정리 |

**포트 충돌 자동 처리**

- 백엔드: `_find_free_port(18765, max_tries=10)`으로 빈 포트 자동 탐색, `.port` 파일에 기록
- 프론트엔드: 앱 시작 시 18765~18774 범위에서 `/health` 엔드포인트 프로빙으로 서버 포트 자동 감지

**빌드 결과**

- 설치파일: `Easy n8n_1.0.0_x64-setup.exe` (NSIS)
- 크기: **17.5MB**
- 사용자는 설치 후 앱 실행만 하면 내장 Python 서버가 자동으로 시작/종료됨

---

## 4. 기술적 챌린지와 해결

### 4.1 SSE 스트리밍 파싱

**문제:** AI 응답이 SSE로 토큰 단위 스트리밍되는데, 중간에 JSON 형태의 action 블록(`"action":"generate"`)이 섞여 있어 사용자에게 보여줄 텍스트와 내부 처리용 데이터를 분리해야 했다.

**해결:** `extractStreamDisplay()` 함수에서 raw 스트리밍 데이터를 분석하여:
- `"action":"generate"`, `"action":"patch"`, `"action":"manage"` 패턴이 포함된 데이터는 표시하지 않음 (내부 처리용)
- `"content":"..."` 패턴에서 이스케이프된 따옴표, 줄바꿈 등을 정규화하여 사용자에게 표시
- 수동 JSON 파싱으로 이스케이프 문자 처리 (`\\n` → `\n`, `\\"` → `"`)

### 4.2 워크플로우 배포 및 활성화 타이밍

**문제:** 워크플로우를 n8n에 배포한 직후 활성화 API를 호출하면 간헐적으로 실패. n8n 서버가 워크플로우를 완전히 저장하기 전에 활성화 요청이 도달하는 race condition.

**해결:** `activateWithRetry()` 함수에서 최대 2회 재시도, 1.5초 간격으로 지수 백오프. 첫 시도 실패 시 자동 재시도하여 성공률을 높임.

### 4.3 Companion Workflow 판별

**문제:** 기존 워크플로우를 수정하다가 AI가 아예 다른 이름의 워크플로우를 생성하는 경우, 기존 워크플로우를 덮어쓸 것인지 새로 만들 것인지 결정이 필요.

**해결:**
- 수정 대상이 선택된 상태에서 AI가 `generate` action을 반환하고, 워크플로우 이름이 다르면 Companion Workflow로 판단
- Companion은 신규 생성 (`POST /deploy`), 같은 이름은 업데이트 (`PUT /deploy/:id`)
- `_from_patch` 플래그로 patch에서 온 generate인지 구분

### 4.4 React Fast Refresh 호환성

**문제:** `Button.jsx`와 `Badge.jsx`에서 컴포넌트 함수 외에 `buttonVariants`, `badgeVariants` 같은 비-컴포넌트 값을 함께 export하면 Vite의 React Fast Refresh가 실패하여 HMR이 동작하지 않음. 변경 사항이 브라우저에 반영되지 않는 현상.

**해결:** 비-컴포넌트 export를 제거하고 컴포넌트만 export하도록 변경. CVA의 `variants` 객체는 컴포넌트 파일 내부에서만 사용.

### 4.5 Tailwind CSS 클래스 적용 불일치

**문제:** 일부 컴포넌트에서 Tailwind의 `px`, `py` 유틸리티 클래스가 기대와 다르게 적용되거나, 외부에서 전달된 className과 충돌하여 패딩/사이즈가 일관되지 않는 현상.

**해결:**
- 크기와 관련된 핵심 속성(height, paddingLeft, paddingRight, minWidth)은 인라인 `style`로 직접 제어하여 Tailwind 클래스 충돌을 원천 차단
- `shrink-0` 클래스를 Button에 추가하여 flex 컨테이너에서 압축되지 않도록 보장
- `tailwind-merge`의 `cn()` 함수로 중복/충돌 클래스 자동 해결

### 4.6 이미지 입력 최적화

**문제:** 사용자가 스크린샷 등 고해상도 이미지를 붙여넣으면 Base64 인코딩 후 요청 크기가 매우 커져 API 전송 시간이 길어짐.

**해결:**
- `compressImage()` 함수에서 최대 1024px로 리사이징
- Canvas를 이용한 클라이언트 사이드 리사이징
- JPEG 포맷, 품질 0.7로 압축 후 Base64 변환
- 원본 대비 평균 80~90% 용량 감소

---

## 5. 최종 프로젝트 구조

```
Easy-n8n/
├── Easy-n8n-Guide.md                   사용자 가이드 (Markdown)
├── Easy-n8n-개발보고서.md               개발 과정 보고서 (본 문서)
└── easy-n8n/
    ├── package.json                    의존성 (React 19, Vite 7, Tailwind 4 등)
    ├── vite.config.js                  Vite 설정 (@ 별칭, React 플러그인)
    ├── jsconfig.json                   경로 별칭 (@/ → ./src/)
    ├── components.json                 shadcn/ui 구성
    ├── .env                            VITE_API_BASE 환경변수
    ├── src/
    │   ├── main.jsx                    앱 진입점 (HashRouter + QueryClient)
    │   ├── App.jsx                     라우팅 (/, /chat, /workflows 등)
    │   ├── index.css                   Tailwind 4 + 시맨틱 CSS 변수 테마
    │   ├── api/
    │   │   └── client.js               Axios 인스턴스 + API 함수들
    │   ├── store/
    │   │   ├── appStore.js             Zustand 스토어 (persist)
    │   │   └── toastStore.js           Toast 알림 스토어
    │   ├── lib/
    │   │   └── utils.js                cn() 유틸리티
    │   ├── hooks/
    │   │   ├── useChatStream.js        SSE 채팅 스트리밍 + 파싱 + 배포
    │   │   └── useWorkflowActions.js   워크플로우 배포/디버깅/되돌리기
    │   ├── components/
    │   │   ├── Layout.jsx              사이드바 + n8n 상태 표시 + Toast
    │   │   ├── WorkflowCard.jsx        워크플로우 미리보기 카드
    │   │   ├── ui/
    │   │   │   ├── Button.jsx          CVA 기반 버튼 (5 variant, 4 size)
    │   │   │   ├── Card.jsx            카드 컴포넌트 (hover, glow)
    │   │   │   ├── Modal.jsx           Radix Dialog 기반 모달
    │   │   │   ├── Input.jsx           입력 필드 + Textarea
    │   │   │   ├── Select.jsx          커스텀 드롭다운
    │   │   │   ├── Badge.jsx           CVA 기반 배지 (5 variant)
    │   │   │   ├── Separator.jsx       Radix Separator
    │   │   │   └── Toast.jsx           Toast 알림 (우하단 슬라이드)
    │   │   ├── chat/
    │   │   │   ├── ChatBubbles.jsx     UserBubble + AiBubble
    │   │   │   ├── ChatToolbar.jsx     상단 액션 바
    │   │   │   ├── NewWorkflowModal.jsx  새 워크플로우 모달
    │   │   │   └── ImportPreviewModal.jsx  JSON 불러오기 모달
    │   │   ├── onboarding/
    │   │   │   └── OnboardingModal.jsx 5단계 온보딩 팝업 (CSS 일러스트 + 애니메이션)
    │   │   ├── feedback/
    │   │   │   └── FeedbackModal.jsx   버그 신고/피드백 모달 (Google Chat Webhook)
    │   │   └── settings/
    │   │       ├── SectionTitle.jsx    섹션 제목 + 필드 라벨
    │   │       ├── SecretInput.jsx     비밀 키 입력 (마스킹/수정/저장)
    │   │       ├── TextInput.jsx       텍스트 입력 (수정/저장)
    │   │       ├── CredentialsSection.jsx  크레덴셜 읽기 전용 뷰어
    │   │       └── ServiceCredentialSection.jsx  서비스 연결 (n8n 크레덴셜 생성)
    │   └── pages/
    │       ├── ChatPage.jsx            AI 생성/AI 상담 공통 오케스트레이터 (~740줄)
    │       ├── WorkflowsPage.jsx       워크플로우 목록 관리
    │       ├── HistoryPage.jsx         생성 히스토리
    │       ├── SettingsPage.jsx        설정 오케스트레이터 (~330줄)
    │       └── GuidePage.jsx           인앱 사용자 가이드
    └── src-tauri/
        ├── Cargo.toml                  Rust 의존성 (tauri 2, shell, dialog, fs, serde)
        ├── tauri.conf.json             Tauri 앱 설정 (윈도우, 번들, 리소스)
        ├── icons/                      앱 아이콘 (ico, icns, png)
        ├── resources/
        │   └── server.exe              PyInstaller 빌드 백엔드 서버 (단일 EXE)
        └── src/
            ├── main.rs                 진입점
            └── lib.rs                  서버 자동 시작/종료 + Tauri 초기화
```

---

## 6. 사용자 워크플로우

```
1. Easy n8n 데스크탑 앱 실행
2. 설정 탭에서 AI Gateway 주소 선택 + API Key 입력 + 저장
3. n8n 서버 URL + API Key 입력 + 저장
4. 좌측 하단 "n8n 연결됨" 확인
5. AI 생성 탭에서 "새 워크플로우" 클릭 (또는 바로 입력)
6. 자연어로 워크플로우 설명 입력
   예: "매일 아침 9시에 AI 뉴스를 요약해서 이메일로 보내줘"
7. AI가 실시간 스트리밍으로 응답 + 워크플로우 자동 생성
8. n8n에 자동 배포 + 활성화 → 채팅에 결과 카드 표시
9. (수정 필요 시) 채팅을 이어가면 기존 워크플로우 위에서 수정
10. (되돌리기 필요 시) 이전 버전의 "이 버전으로 되돌리기" 클릭
11. 워크플로우 탭에서 전체 목록 확인, 실행, 다운로드, 삭제 가능
12. 히스토리 탭에서 이전 생성 기록 확인 + JSON 내보내기
```

---

## 7. 주요 의존성 버전

### Frontend (npm)

| 패키지 | 버전 | 용도 |
|--------|------|------|
| react | ^19.1.0 | UI 프레임워크 |
| react-dom | ^19.1.0 | React DOM 렌더링 |
| react-router-dom | ^7.13.1 | 클라이언트 라우팅 (HashRouter) |
| vite | ^7.0.4 | 빌드 도구 + 개발 서버 |
| tailwindcss | ^4.2.1 | 유틸리티 CSS 프레임워크 |
| @tailwindcss/vite | ^4.2.1 | Tailwind Vite 플러그인 |
| tw-animate-css | ^1.4.0 | 애니메이션 유틸리티 |
| zustand | ^5.0.11 | 상태 관리 (persist) |
| @tanstack/react-query | ^5.90.21 | 서버 상태 관리 + 캐싱 |
| axios | ^1.13.6 | HTTP 클라이언트 |
| framer-motion | ^12.34.4 | 애니메이션 |
| lucide-react | ^0.576.0 | 아이콘 라이브러리 |
| @radix-ui/react-dialog | ^1.1.15 | 접근성 보장 Dialog |
| @radix-ui/react-select | ^2.2.6 | 접근성 보장 Select |
| @radix-ui/react-separator | ^1.1.8 | 구분선 |
| @radix-ui/react-slot | ^1.2.4 | 슬롯 패턴 (asChild) |
| class-variance-authority | ^0.7.1 | 컴포넌트 variant 관리 |
| clsx | ^2.1.1 | 조건부 클래스 결합 |
| tailwind-merge | ^3.5.0 | Tailwind 클래스 충돌 해결 |
| @tauri-apps/api | ^2 | Tauri JavaScript API |
| @tauri-apps/plugin-opener | ^2 | URL 오프너 플러그인 |

### Backend (Rust/Tauri)

| 크레이트 | 버전 | 용도 |
|----------|------|------|
| tauri | 2 | 데스크탑 앱 프레임워크 |
| tauri-plugin-opener | 2 | 외부 URL 오픈 |
| tauri-plugin-shell | 2 | 서버 프로세스 실행/종료 |
| tauri-plugin-dialog | 2 | 파일 열기/저장 대화상자 |
| tauri-plugin-fs | 2 | 파일 읽기/쓰기 |
| serde / serde_json | 1 | 직렬화/역직렬화 |

---

## 8. 개발 방법론

### AI 페어 프로그래밍

본 프로젝트는 Cursor IDE의 Claude 4.6 Opus와의 대화형 개발(AI Pair Programming)로 진행되었다. 개발자가 요구사항과 방향을 제시하면 AI가 코드를 생성하고, 개발자가 검증 및 피드백하는 반복 사이클로 빠르게 프로토타입을 완성했다.

### 반복적 UI/UX 개선

UI/UX 개선은 스크린샷 기반 피드백 루프로 진행되었다:

1. 외부 레퍼런스(HTML 소스) 분석 → 간격, 텍스트 크기, 패딩 등 스타일 추출
2. shadcn/ui 디자인 시스템 도입 결정 → 컴포넌트 재구축
3. 스크린샷 → 피드백 → 수정의 반복 사이클
4. 버튼 패딩, 배지 크기, 셀렉트 여백 등 픽셀 단위 미세 조정
5. Tailwind 클래스 미적용 이슈 → 인라인 style 전환으로 해결

### 한국어 네이티브 UI

- 모든 UI 텍스트, 플레이스홀더, 에러 메시지를 한국어로 작성
- 한국어에 최적화된 Pretendard 폰트 적용
- 제안 프롬프트를 한국어로 제공 ("매일 아침 AI 뉴스 요약해서 이메일로 보내줘" 등)

---

### Phase 10: PyInstaller 전환 (내장 Python → 단일 EXE)

기존의 내장 Python 배포 방식(zip 압축 해제)을 PyInstaller 단일 EXE 방식으로 전환했다.

**기존 방식의 문제점**

- 첫 실행 시 `backend.zip`(~51MB)을 `AppData`에 압축 해제하는 대기 시간 발생
- PowerShell `Expand-Archive` 의존 (실행 정책 등 환경 변수에 영향)
- `lib.rs`에 zip 압축 해제 로직이 포함되어 코드 복잡도 증가
- Tauri 리소스 번들링 시 디렉토리 구조가 플래트닝되어 Python 패키지가 깨지는 이슈 (별도 zip 우회 필요)

**PyInstaller 전환**

PyInstaller로 Python 백엔드(`server/app.py`)를 단일 `server.exe`로 패키징한다. 실행 시 임시 디렉토리에 자동 압축 해제되므로 별도 설치 과정이 불필요하다.

| 항목 | 이전 (zip 방식) | 이후 (PyInstaller) |
|------|-----------------|-------------------|
| 백엔드 형태 | `backend.zip` (Python + 서버코드) | `server.exe` 단일 파일 |
| 첫 실행 동작 | PowerShell로 zip 압축 해제 → 실행 | 바로 실행 (내부 자동 압축 해제) |
| `lib.rs` 코드 | 52줄 (zip 추출 로직 포함) | 32줄 (단순 exe 실행) |
| 설치파일 크기 | ~17.5MB | ~46.8MB |
| AppData 사용 | 필수 (압축 해제 대상) | 불필요 (로그만 저장) |

**변경된 파일**

| 파일 | 변경 내용 |
|------|-----------|
| `click-n8n/server.spec` | PyInstaller 빌드 스펙 (신규 생성) |
| `src-tauri/resources/server.exe` | PyInstaller로 빌드된 백엔드 서버 (신규) |
| `src-tauri/src/lib.rs` | zip 압축 해제 로직 제거, `server.exe` 직접 실행으로 간소화 |
| `src-tauri/tauri.conf.json` | 리소스를 `backend.zip` → `server.exe`로 변경 |

**빌드 결과**

- 설치파일: `Easy n8n_1.2.7_x64-setup.exe` (NSIS)
- 크기: **46.8MB** (Python 런타임 + 의존성이 단일 exe에 포함되어 증가)
- 설치파일 크기는 증가했으나, 첫 실행 대기 시간 제거 및 코드 간소화로 전체적인 사용자 경험 개선

### Phase 11: 안정성 개선 및 Tauri 네이티브 API 전환 (v1.2.8 ~ v1.2.12)

실사용 테스트를 통해 발견된 다수의 버그를 수정하고, 브라우저 기반 API(Blob URL, `<a>` 태그)를 Tauri 네이티브 API로 전환했다.

**서버 프로세스 종료 강화**

PyInstaller `--onefile` 모드는 부트로더가 내부에 자식 프로세스를 생성하는 구조다. 기존 `child.kill()`은 부트로더만 종료하고 실제 Python 프로세스는 살아남는 문제가 있었다.

| 변경 | 내용 |
|------|------|
| `lib.rs` | `child.kill()` → `taskkill /F /T /PID`로 프로세스 트리 전체 종료 후 `child.wait()` 대기 |

**워크플로우 이름 강제 적용**

사용자가 "새 워크플로우" 모달에서 지정한 이름을 AI가 무시하고 자체 이름을 사용하는 문제를 수정했다.

| 변경 | 내용 |
|------|------|
| `app.py` (백엔드) | `body.workflow_name` 존재 시 무조건 `result.workflow.name` 덮어쓰기 (기존 조건부 → 무조건) |
| `useChatStream.js` (프론트) | SSE `done` 이벤트 수신 시에도 `meta.workflow_name`으로 이중 강제 적용 |

**자동 디버깅 노드 병합 방식 개선**

자동 디버깅 시 AI가 수정한 노드를 원본 노드와 **통째로 교체**(`=`)하면서 `position`, `id`, `typeVersion`, `credentials` 등 n8n 필수 메타데이터가 유실되어 워크플로우가 깨지는 문제를 수정했다.

| 변경 | 내용 |
|------|------|
| `_safe_merge()` | 노드 통째 교체 → 원본 위에 패치 병합. `parameters`는 딥 머지, 나머지 필드는 원본 보존 |

**Tauri 네이티브 API 전환**

Tauri WebView에서 브라우저 기반 API가 동작하지 않는 문제들을 Tauri 네이티브 플러그인으로 해결했다.

| 기능 | 이전 (동작 안됨) | 이후 |
|------|------------------|------|
| n8n에서 확인하기 | `<a target="_blank">` | `@tauri-apps/plugin-opener` → `openUrl()` |
| JSON 다운로드 | `Blob URL` + `<a download>` | `@tauri-apps/plugin-dialog` → `save()` + `writeTextFile()` |
| JSON 불러오기 | `<input type="file">` (hidden) | `@tauri-apps/plugin-dialog` → `open()` + `readTextFile()` |

추가된 Tauri 플러그인: `tauri-plugin-dialog`, `tauri-plugin-fs`

**JSON 불러오기 흐름 간소화**

기존에는 JSON 불러오기 후 "AI로 수정" / "n8n에 배포" 중 선택하는 UI였으나, AI로 수정 시 대형 워크플로우 JSON이 토큰 한도를 초과하여 멈추는 문제가 있었다. "AI로 수정" 옵션을 제거하고 바로 n8n에 배포하도록 간소화했다.

**AI 타임아웃 증가**

복잡한 워크플로우 생성 시 `httpx` 타임아웃으로 연결이 끊기는 문제를 완화했다.

| 항목 | 이전 | 이후 |
|------|------|------|
| 일반 요청 | 120초 | 180초 |
| 이미지 포함 요청 | 150초 | 210초 |

---

**NSIS 인스톨러 훅 추가 (v1.2.14)**

NSIS 인스톨러의 "끄고 계속하기" 기능으로 앱을 종료하면 `easy-n8n.exe`는 종료되지만 자식 프로세스인 `server.exe`가 남아 있어 설치 시 "파일을 열 수 없습니다" 오류가 발생했다. `nsis-hooks.nsi` 파일을 추가하여 설치/제거 전에 `taskkill /F /IM server.exe /T` 명령을 실행하도록 했다.

```nsi
!macro NSIS_HOOK_PREINSTALL
  nsExec::Exec 'taskkill /F /IM server.exe /T'
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  nsExec::Exec 'taskkill /F /IM server.exe /T'
!macroend
```

`tauri.conf.json`에 `"installerHooks": "nsis-hooks.nsi"` 설정을 추가하여 빌드 시 자동으로 적용된다.

**세션 워크플로우 컨텍스트 (v1.2.15)**

같은 채팅 세션에서 생성/수정한 워크플로우의 주요 정보(n8n ID, 이름, Webhook URL, 노드 목록)를 `sessionWorkflows` 배열로 관리하여, 이후 AI 호출 시 프롬프트에 자동 주입한다. 이를 통해 여러 워크플로우를 순차 생성할 때 AI가 이전 워크플로우의 실제 ID와 Webhook URL을 참조하여 연결할 수 있다.

| 위치 | 변경 |
|------|------|
| `useChatStream.js` | `sessionWorkflows` 상태 추가, 배포 성공 시 정보 저장, API 요청에 포함 |
| `ChatPage.jsx` | 새 채팅/워크플로우 선택 시 세션 컨텍스트 초기화 |
| `app.py` | `SessionWorkflow` 모델 추가, `_build_chat_messages`에서 프롬프트 주입 |

**Webhook 재등록 로직 (v1.2.16)**

n8n은 워크플로우를 API로 업데이트해도, 이미 활성화 상태이면 Webhook을 재등록하지 않는다. 이로 인해 수정된 Webhook 경로가 404 에러를 반환하는 문제가 있었다. 활성화 로직을 `deactivate → 300ms 대기 → activate`로 변경하여 매 업데이트 시 Webhook이 강제 재등록되도록 했다.

수정 대상: `useChatStream.js`의 `activateWithRetry`, `useWorkflowActions.js`의 `handleDeploy` 및 `handleRevert`.

---

### Phase 12: 멀티 워크플로우 수정 및 Webhook 안정성 (v1.2.17 ~ v1.2.20)

**멀티 수정 기능**

여러 워크플로우를 동시에 AI 컨텍스트에 포함시켜 연계 수정을 가능하게 했다. 툴바에 "수정 대상" (기존 단일 선택) + "멀티 수정" (수동 다중 선택, 최대 5개) 구조를 채택했다.

**연관 워크플로우 자동 감지**

수정 대상 워크플로우 선택 시 `GET /workflows/{id}/related` API를 호출하여 Execute Workflow 노드 기반으로 양방향(순방향: 호출하는 워크플로우, 역방향: 호출받는 워크플로우) 스캔을 수행한다. 감지된 워크플로우는 자동으로 컨텍스트에 추가되고, 채팅 메시지로 결과를 표시한다.

**Webhook 안정성 개선**

| 항목 | 내용 |
|------|------|
| Webhook path 보호 | `_safe_merge`에서 기존 Webhook 노드의 `parameters.path`를 원본 값으로 보존 |
| Webhook 재등록 | 워크플로우 업데이트 후 deactivate → 300ms 대기 → activate로 Webhook 강제 재등록 |
| Webhook URL 표시 | 배포 완료 시 Webhook URL을 채팅 메시지에 자동 표시 |

**관련 워크플로우 감지 확장**

v1.2.22~v1.2.25에서 `/workflows/{id}/related` 엔드포인트의 감지 범위를 대폭 확장했다:

| 연결 방식 | 감지 대상 | 비고 |
|------|------|------|
| Execute Workflow | `n8n-nodes-base.executeWorkflow` 노드 | 기존 |
| HTTP Request → Webhook | HTTP Request 노드가 다른 워크플로우의 Webhook path를 호출 | 기존 |
| Error Workflow | `settings.errorWorkflow`로 연결된 에러 처리 워크플로우 | **신규** |
| Tool Workflow | `@n8n/n8n-nodes-langchain.toolWorkflow` 노드로 참조 | **신규** |
| Form Trigger | Webhook과 동일한 path 기반이지만 `formTrigger` 노드 사용 | **신규** |
| n8n API 노드 | `n8n-nodes-base.n8n` 노드의 `workflowId` 파라미터 | **신규** |
| HTTP Request → n8n API | URL에서 `/api/v1/workflows/{id}` 패턴 정규식 매칭 | **신규** |
| 딥 스캔 (문자열) | 모든 노드 파라미터를 JSON 직렬화하여 `/webhook/{path}` 정규식 매칭 | **신규** |

**주요 버그 수정:**
- `list_workflows` API는 노드 데이터를 포함하지 않아 역방향 감지가 전혀 작동하지 않던 문제 → 각 워크플로우를 `get_workflow(id)`로 개별 조회하도록 변경
- 딥 스캔 추가: HTML 노드의 `<form action>`, Code 노드의 문자열 등 비정형 위치에 포함된 웹훅 참조도 감지

헬퍼 함수(`_is_wf_ref_node`, `_is_n8n_api_node`, `_is_webhook_node`, `_is_http_node`, `_deep_scan_webhook_paths`)로 구조화했다.

**연관 찾기 버튼 분리 (v1.2.28)**

기존에는 수정 대상 드롭다운에서 워크플로우를 선택하면 자동으로 관련 워크플로우 스캔이 실행되었다. 전체 워크플로우를 `get_workflow()`로 개별 조회하는 방식이라 워크플로우 수에 비례하여 시간이 소요되며, 단일 워크플로우만 수정하려는 사용자에게 불필요한 대기를 강제하는 문제가 있었다.

이를 해결하기 위해:
- 수정 대상 선택 시에는 해당 워크플로우만 즉시 로드하고 분석 메시지를 표시
- "연관 찾기" 버튼을 별도로 분리하여, 클릭 시에만 관련 워크플로우 스캔을 실행
- 스캔 중에는 버튼에 스피너가 표시되고, 채팅에 로딩 메시지가 나타난 뒤 결과로 교체됨

| 변경 파일 | 내용 |
|------|------|
| `ChatPage.jsx` | `selectWorkflow`에서 관련 워크플로우 스캔 로직 분리 → `findRelatedWorkflows` 함수 신규 생성, `scanningRelated` 상태 추가 |
| `ChatToolbar.jsx` | 수정 대상 드롭다운 옆에 "연관 찾기" 버튼 추가 (`Search`/`Loader2` 아이콘), `onFindRelated`/`scanningRelated` props |
| `appStore.js` | `popLastMessage` 액션 추가 (로딩 메시지 교체용) |

**server.exe 빌드 누락 수정**

PyInstaller로 빌드한 `server.exe`가 Python 소스 코드 변경 후 재빌드되지 않아 앱에 반영되지 않는 문제를 발견. `pyinstaller server.spec` → `resources/server.exe` 복사 과정을 수동으로 수행하여 해결.

**기본 LLM 모델 변경**

전체 스택의 기본 모델을 `gpt-4o`에서 `claude-sonnet-4-6`으로 변경: `appStore.js`, `SettingsPage.jsx`, `ChatPage.jsx`, `.env`, `config.py`.

**창 크기 변경**

기본 해상도를 1600×900에서 1920×1080(FHD)으로 변경하여 멀티 수정 UI가 한 줄에 표시되도록 했다.

**툴바 UI 컴팩트화 (v1.2.29)**

FHD 해상도에서 모든 버튼이 한 줄에 여유 있게 들어가도록 전반적인 사이즈를 축소했다:

| 요소 | 이전 | 이후 |
|------|------|------|
| 툴바 좌우 패딩 | 36px | 24px |
| 툴바 높이 | 68px | 60px |
| 버튼/셀렉트 높이 | 38~42px | 36px |
| 버튼 좌우 패딩 | 20~24px | 14~16px |
| 요소 간격 | gap-3 (12px) | gap-2 (8px) |

**앱 내 사용자 가이드 업데이트**

`GuidePage.jsx`의 "AI 생성" 섹션에 기존 기능 설명을 보강했다: 수정 대상 선택, 연관 찾기, 멀티 수정, JSON 불러오기, n8n 반영/자동 디버깅, AI 생성 취소.

---

### Phase 13: 온보딩 · 피드백 · 서비스 연결 (v1.2.30)

#### 온보딩 가이드 시스템

앱 최초 실행 시 표시되는 5단계 팝업형 온보딩 UI를 구현했다. n8n을 처음 접하는 사용자를 위해 기본 개념부터 첫 워크플로우 생성까지의 흐름을 안내한다.

| 단계 | 내용 | CSS 일러스트 |
|------|------|-------------|
| 1. 환영 | Easy n8n 소개 | 방사형 파티클 + Zap 아이콘 글로우 |
| 2. n8n이란? | 워크플로우 개념 | 노드 플로우 SVG + 연결선 애니메이션 |
| 3. 준비사항 | API Key 안내 | AI Key ↔ App ↔ n8n Key 시각화 |
| 4. 첫 워크플로우 | 채팅 사용법 | 미니 채팅 UI 시뮬레이션 |
| 5. 준비 완료 | 바로가기 | 축하 파티클 + 바로가기 버튼 |

- Framer Motion `AnimatePresence`로 단계 전환 슬라이드 애니메이션
- CSS-only 일러스트 + SVG 아이콘 조합 (이미지 파일 불필요)
- Zustand `persist`로 `onboarded`(완료 여부), `onboardingEnabled`(자동 표시 여부) 상태 관리
- "다시 보지 않기" 체크박스 → `onboardingEnabled: false` 설정
- 설정 페이지에 온보딩 온/오프 토글 추가
- 사이드바 하단에 "온보딩 다시 보기" 버튼 추가

| 변경 파일 | 내용 |
|------|------|
| `components/onboarding/OnboardingModal.jsx` | 신규 — 5개 CSS 일러스트 + STEPS 배열 + 모달 컴포넌트 |
| `App.jsx` | `<OnboardingModal />` 전역 렌더링 추가 |
| `store/appStore.js` | `onboardingEnabled`, `setOnboardingEnabled` 상태 추가 |
| `components/Layout.jsx` | `ReplayOnboarding` 사이드바 버튼 추가 |
| `pages/SettingsPage.jsx` | 온보딩 가이드 ON/OFF 토글 섹션 추가 |

#### 버그 신고 · 피드백 시스템

Google Chat Webhook 기반 인앱 피드백 기능을 구현했다. 사용자가 Easy n8n 관련 버그나 개선 사항을 앱 내에서 직접 전달할 수 있다.

- 4가지 카테고리: 🐛 버그 신고, 💡 기능 제안, ❓ 질문, 💬 기타
- 백엔드에서 Google Chat Cards v2 포맷으로 변환하여 Webhook 전송
- 사이드바 하단에 "버그 신고 · 피드백" 버튼 추가

| 변경 파일 | 내용 |
|------|------|
| `components/feedback/FeedbackModal.jsx` | 신규 — 카테고리 선택 + 제목/본문/이름 입력 + 전송 UI |
| `api/client.js` | `sendFeedback()` API 함수 추가 |
| `app.py` (백엔드) | `POST /feedback` 엔드포인트 — Google Chat Webhook 전송 |
| `components/Layout.jsx` | 피드백 버튼 + `FeedbackModal` 렌더링 추가 |

#### 서비스 연결 (n8n 크레덴셜 직접 생성)

외부 서비스의 API Key를 Easy n8n에서 등록하면 n8n에 크레덴셜이 직접 생성되는 기능을 구현했다. n8n의 Credential Schema API를 활용하여 서비스별 입력 필드를 동적으로 생성한다.

**기존 "n8n 크레덴셜" 섹션 변경:**
- 기존의 "직접 추가"(n8n 크레덴셜 이름만 참조) 기능 제거
- 자동 감지된 크레덴셜 목록을 보여주는 읽기 전용 뷰어로 변경

**신규 "서비스 연결" 섹션:**
- 20개 인기 서비스 프리셋 (Notion, Telegram, OpenAI, GitHub, Stripe 등) + 검색
- 직접 n8n 크레덴셜 타입명 입력 지원
- `GET /n8n-credentials/schema/{type}` → JSON Schema 기반 동적 폼 자동 생성
- 비밀 필드 자동 감지 (key/token/secret/password) → password 타입 + 보기 토글
- OAuth2 서비스 자동 판별 → n8n 웹 UI 링크로 안내
- 등록된 크레덴셜 목록 + 삭제 (확인 모달)

| 변경 파일 | 내용 |
|------|------|
| `components/settings/ServiceCredentialSection.jsx` | 신규 — 서비스 선택, 동적 스키마 폼, 생성/삭제 UI |
| `components/settings/CredentialsSection.jsx` | "직접 추가" 제거, 읽기 전용 뷰어로 변경 |
| `api/client.js` | `listN8nCredentials`, `getCredentialSchema`, `createN8nCredential`, `deleteN8nCredential` 추가 |
| `app.py` (백엔드) | `GET /n8n-credentials`, `GET /n8n-credentials/schema/{type}`, `POST /n8n-credentials`, `DELETE /n8n-credentials/{id}` 엔드포인트 추가 |
| `auto_n8n/n8n_client.py` | `get_credential_schema`, `create_credential`, `delete_credential`, `list_credentials` 메서드 추가 |
| `pages/SettingsPage.jsx` | `ServiceCredentialSection` 섹션 통합 |

#### 앱 시작 시 연결 race condition 수정

앱 시작 시 n8n 연결이 바로 되지 않고 새로고침이 필요한 버그를 수정했다.

**원인:** Zustand의 `persist` 미들웨어가 localStorage에서 hydrate되기 전에 `useEffect([], [])`가 실행되어 빈 settings로 `saveSettings` 호출이 스킵됨. 동시에 health 체크는 바로 실행되어 미연결 상태로 표시.

**해결:** settings sync 완료를 보장하는 Promise 메커니즘 도입.

| 변경 파일 | 내용 |
|------|------|
| `api/client.js` | `waitForSettingsSync()`, `notifySettingsSynced()` Promise 메커니즘 추가 |
| `App.jsx` | `settings` 의존성 + `useRef` 중복 방지로 Zustand hydrate 후 saveSettings 실행, 완료 시 `notifySettingsSynced()` 호출 |
| `components/Layout.jsx` | health 쿼리 활성화를 `waitForServer()` + `waitForSettingsSync()` 모두 완료 후로 변경 |

#### 사용자 가이드 전면 리뉴얼

`GuidePage.jsx`를 6개 → 9개 섹션으로 확장하고, 각 섹션에 Framer Motion 기반 CSS 일러스트 히어로 카드를 추가했다.

| 섹션 | 일러스트 |
|------|----------|
| 시작하기 | 방사형 파티클 + Zap 아이콘 |
| 설정하기 | AI API ↔ App ↔ n8n API 연결 시각화 |
| AI 생성 | 미니 채팅 UI |
| 워크플로우 관리 | 노드 플로우 |
| 히스토리 | 타임라인 |
| 크레덴셜 | 감지/스캔/보안 아이콘 |
| **서비스 연결** (신규) | 서비스 이모지 그리드 |
| **피드백** (신규) | 카테고리 이모지 |
| **팁 & 기타** (신규) | 전구 글로우 |

추가 콘텐츠: FAQ 4문항, 사이드바 기능 정리표, AI 활용 팁 4항목, 온보딩 안내

---

### Phase 14: AI 상담 · 채팅 세션 영속화 (v1.2.31 ~ v1.2.36)

#### AI 상담 기능

워크플로우를 직접 생성·수정하지 않는 상담 전용 채팅 모드를 추가했다. 사이드바에 기존 "AI 채팅"을 "AI 생성"으로 리네이밍하고, "AI 상담"을 별도 메뉴로 분리했다.

| 항목 | AI 생성 | AI 상담 |
|---|---|---|
| 목적 | 워크플로우 생성·수정·배포 | 질문·분석·조언·문서화 |
| 아이콘 | Sparkles (보라) | MessageSquare (초록) |
| 전용 버튼 | 새 워크플로우, JSON 불러오기, n8n 반영, 자동 디버깅 | 없음 |
| 워크플로우 참조 | 수정 대상 / 멀티 수정 | 참고 대상 / 멀티 참고 |
| 백엔드 엔드포인트 | `POST /stream/chat` | `POST /stream/consult` |

사이드바에서 "AI" 뒤의 "생성"/"상담" 텍스트를 각각 보라/초록으로 색상 구분하여 시각적으로 구별된다.

`ChatPage.jsx`에 `mode` prop을 추가하고 `ChatToolbar`에서 모드별로 표시 버튼을 분기하여 코드 중복 없이 단일 컴포넌트로 두 모드를 처리한다.

#### 채팅 세션 영속화

모든 AI 채팅(생성/상담)을 로컬 파일시스템에 자동 저장하는 기능을 구현했다.

| 파일 | 역할 |
|---|---|
| `chatStorage.js` | Tauri FS 플러그인 / localStorage 폴백 추상화 |
| `chatSessionStore.js` | Zustand 스토어: 세션 CRUD, 모드별 분리, 자동 저장(debounce) |
| `ChatToolbar` → `SessionDropdown` | 세션 전환 드롭다운 UI |

세션에 `mode` 필드(`build`/`consult`)를 태그하여 각 모드의 세션이 분리 관리된다. 히스토리 페이지에서는 아이콘과 색상으로 모드를 구분하여 표시한다.

#### 가이드·온보딩 업데이트

- 사용자 가이드에 "AI 상담" 섹션 추가 (ConsultIllust 포함, 10개 섹션)
- 온보딩 모달의 아이콘·텍스트를 "AI 생성"으로 일괄 변경
- 사이드바 기능 정리표에 AI 생성·AI 상담 분리 반영

#### 패키지 앱 안정성 (v1.2.33)

- `chatStorage.js`를 `BaseDirectory.AppData` 상대경로 방식으로 리팩토링하고, `$APPDATA/**` FS 스코프 권한을 명시적으로 추가하여 패키지 앱에서 채팅 세션이 로드되지 않던 문제를 해결
- `chatSessionStore.init()`에 포괄적 try-catch를 추가하여 FS 오류 발생 시에도 `hydrated: true`가 보장되어 UI가 로딩 상태에 멈추지 않도록 개선

#### 연결 자동화 및 UX 개선 (v1.2.34)

- n8n 연결 상태 health check의 `refetchInterval`을 동적으로 변경: 미연결 시 3초, 연결 후 30초
- 워크플로우·모델 목록 로드를 재시도 패턴으로 변경: 비어있거나 실패 시 3초 간격 자동 재시도 (앱 시작 후 수동 새로고침 불필요)
- AI 상담 모드에서 "클릭하여 참고 대상 전환", "궁금한 점을 질문해주세요!" 등 모드별 텍스트 분기 추가
- 가이드 페이지 메인 설명 텍스트 1줄화, 기능 카드를 아이콘+텍스트 가로 배치(flex)로 리뉴얼

#### 세션 관리 강화 (v1.2.35)

- AI 응답 스트리밍 중 새 채팅 버튼과 세션 드롭다운을 비활성화하여 세션 충돌 방지
- 현재 세션에 메시지가 없으면 새 채팅 생성을 무시하여 빈 세션 중복 방지
- 세션 드롭다운에 호버 시 삭제 버튼 추가 (Cursor 스타일 UX)
- 세션 드롭다운 너비 확장 (280→340px, 최대 420px) 및 오른쪽 정렬로 긴 제목 대응

#### 문서·가이드 업데이트 (v1.2.36)

- 사용자 가이드에 n8n 자동 재시도 안내, 빈 세션 방지·스트리밍 중 비활성화 설명, AI 상담 세션 관리 섹션 추가
- Easy-n8n-Guide.md / 개발보고서에 v1.2.33~v1.2.35 버전별 변경 이력 추가

---

## 9. 향후 계획

- ~~멀티 워크플로우 수정~~ ✅ 완료 (Phase 12)
- ~~Tauri 번들 배포 (Windows 설치 패키지)~~ ✅ 완료 (Phase 9)
- ~~백엔드 서버 원클릭 실행 자동화~~ ✅ 완료 (내장 Python 방식)
- ~~PyInstaller 단일 EXE 전환~~ ✅ 완료 (Phase 10)
- ~~Tauri 네이티브 API 전환 및 안정성 개선~~ ✅ 완료 (Phase 11)
- ~~온보딩 가이드 시스템~~ ✅ 완료 (Phase 13)
- ~~인앱 피드백 시스템~~ ✅ 완료 (Phase 13)
- ~~서비스 연결 (외부 API 크레덴셜 직접 생성)~~ ✅ 완료 (Phase 13)
- ~~사용자 가이드 리뉴얼 (CSS 일러스트 + 신규 섹션)~~ ✅ 완료 (Phase 13)
- ~~AI 상담 모드 (질문·분석·문서화)~~ ✅ 완료 (Phase 14)
- ~~채팅 세션 로컬 영속화~~ ✅ 완료 (Phase 14)
- ~~n8n 연결·워크플로우·모델 자동 재시도~~ ✅ 완료 (Phase 14)
- ~~스트리밍 중 세션 전환 차단·빈 세션 중복 방지·세션 삭제~~ ✅ 완료 (Phase 14)
- 자동 업데이트 (`tauri-plugin-updater` 검토 중)
- 워크플로우 실행 결과 뷰어 (앱 내에서 n8n 실행 로그 확인)
- 워크플로우 노드 시각화 (간단한 플로우 다이어그램)
- 워크플로우 템플릿 갤러리 (자주 사용되는 패턴을 미리 제공)
- 사내 사용자 베타 테스트 및 피드백 수집
