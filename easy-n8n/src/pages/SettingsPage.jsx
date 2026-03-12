import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Save,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Wifi,
  Bot,
  AlertTriangle,
  Server,
  BookOpen,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '../store/toastStore';
import { useAppStore } from '../store/appStore';
import {
  saveSettings,
  resetSettings,
  getHealth,
  getModels,
} from '../api/client';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { Select } from '../components/ui/Select';
import { SectionTitle, FieldLabel } from '../components/settings/SectionTitle';
import { SecretInput } from '../components/settings/SecretInput';
import { TextInput } from '../components/settings/TextInput';
import { CredentialsSection } from '../components/settings/CredentialsSection';
import { ServiceCredentialSection } from '../components/settings/ServiceCredentialSection';

const GATEWAYS = [
  { label: '공개 (권장)', value: 'https://ai-gateway.neowiz.com/v1' },
  { label: '사내 전용', value: 'https://ai-gateway.corp.nwz.cloud/v1' },
  { label: '직접 입력', value: '__custom__' },
];

export default function SettingsPage() {
  const { settings, setSettings, resetSettingsStore, onboardingEnabled, setOnboardingEnabled, setOnboarded } = useAppStore();
  const [form, setForm] = useState({ ...settings });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [savingField, setSavingField] = useState(null);
  const [editingFields, setEditingFields] = useState({});
  const [confirmReset, setConfirmReset] = useState(false);
  const [gatewayMode, setGatewayMode] = useState(
    GATEWAYS.slice(0, 2).find((g) => g.value === (settings.openaiBase || ''))
      ?.value ?? '__custom__',
  );

  const isFieldEditing = (key) => editingFields[key] || !settings[key];
  const startFieldEdit = (key) => {
    setForm((f) => ({ ...f, [key]: settings[key] || '' }));
    setEditingFields((e) => ({ ...e, [key]: true }));
  };
  const cancelFieldEdit = (key) => {
    setForm((f) => ({ ...f, [key]: settings[key] || '' }));
    setEditingFields((e) => ({ ...e, [key]: false }));
  };

  const buildPayload = () => ({
    openai_api_key: form.openaiKey || null,
    openai_api_base: form.openaiBase || null,
    n8n_api_key: form.n8nKey || null,
    n8n_base_url: form.n8nUrl || null,
    llm_model: form.model || null,
  });

  const handleFieldSave = async (fieldKey) => {
    setSavingField(fieldKey);
    try {
      await saveSettings(buildPayload());
      setSettings(form);
      setEditingFields({});
    } catch (e) {
      toast.error('저장 실패: ' + e);
    } finally {
      setSavingField(null);
    }
  };

  const { data: health, isLoading: healthLoading } = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    refetchInterval: 15_000,
  });
  const { data: modelsData } = useQuery({
    queryKey: ['models'],
    queryFn: getModels,
  });
  const modelOptions = (modelsData?.data?.models || []).map((id) => ({
    value: id,
    label: id,
  }));

  const n8n = health?.data?.n8n;
  const llmModel = health?.data?.llm_model;
  const n8nOk = n8n?.status === 'connected';

  const patch = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  const handleGatewayChange = (val) => {
    setGatewayMode(val);
    if (val !== '__custom__') patch('openaiBase')(val);
  };

  const hasChanges = JSON.stringify(form) !== JSON.stringify(settings);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveSettings(buildPayload());
      setSettings(form);
      setEditingFields({});
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      toast.error('저장 실패: ' + e);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    try {
      await resetSettings();
    } catch (e) {
      console.warn('Backend reset failed:', e);
    }
    resetSettingsStore();
    setConfirmReset(false);
    setForm({
      openaiKey: '',
      openaiBase: 'https://ai-gateway.neowiz.com/v1',
      n8nKey: '',
      n8nUrl: 'https://n8n.corp.nwz.cloud',
      model: 'claude-sonnet-4-6',
    });
    setEditingFields({});
    toast.success('설정이 초기화되었습니다');
  };

  return (
    <div className="flex flex-col h-full" style={{ paddingBottom: 6 }}>
      {/* ── Header ── */}
      <div
        className="flex items-center justify-between h-[72px] border-b border-white/[0.06] bg-[var(--bg-surface)] shrink-0"
        style={{ paddingLeft: 56, paddingRight: 56, marginTop: 6 }}
      >
        <div>
          <h1 className="text-[22px] font-bold text-white">설정</h1>
        </div>
        {hasChanges ? (
          <Button
            variant="primary"
            size="md"
            loading={saving}
            onClick={handleSave}
            icon={<Save size={15} />}
          >
            전체 저장
          </Button>
        ) : saved ? (
          <span className="text-[15px] text-[#22d3a0]/80 font-semibold flex items-center gap-2">
            <CheckCircle2 size={15} /> 저장됨
          </span>
        ) : null}
      </div>

      {/* ── Content ── */}
      <div className="flex-1 overflow-y-auto">
        <div
          className="space-y-24"
          style={{
            paddingLeft: 60,
            paddingRight: 60,
            paddingTop: 48,
            paddingBottom: 48,
          }}
        >
          {/* ━━ Status Cards ━━ */}
          <section>
            <SectionTitle>현재 상태</SectionTitle>
            <div className="grid grid-cols-3 gap-4">
              <Card
                padding={false}
                className={cn(
                  'flex items-center gap-5 px-7 py-6',
                  !healthLoading && health
                    ? 'border-[#22d3a0]/15 bg-[#22d3a0]/[0.03]'
                    : '',
                )}
              >
                <div
                  className={cn(
                    'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
                    !healthLoading && health ? 'bg-[#22d3a0]/15' : 'bg-white/[0.05]',
                  )}
                >
                  {healthLoading ? (
                    <Server size={18} className="text-white/50 animate-pulse" />
                  ) : health ? (
                    <Server size={18} className="text-[#22d3a0]" />
                  ) : (
                    <Server size={18} className="text-[#f43f5e]" />
                  )}
                </div>
                <div>
                  <div className="text-[15px] font-semibold text-white/80">
                    백엔드 서버
                  </div>
                  <div
                    className={cn(
                      'text-[14px] font-medium mt-1',
                      !healthLoading && health ? 'text-[#22d3a0]/80' : healthLoading ? 'text-white/45' : 'text-[#f43f5e]/80',
                    )}
                  >
                    {healthLoading ? '연결 대기 중...' : health ? '정상 실행 중' : '서버 응답 없음'}
                  </div>
                </div>
              </Card>

              <Card
                padding={false}
                className={cn(
                  'flex items-center gap-5 px-7 py-6',
                  n8nOk && 'border-[#22d3a0]/15 bg-[#22d3a0]/[0.03]',
                )}
              >
                <div
                  className={cn(
                    'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
                    n8nOk ? 'bg-[#22d3a0]/15' : 'bg-white/[0.05]',
                  )}
                >
                  {healthLoading ? (
                    <Wifi size={18} className="text-white/50 animate-pulse" />
                  ) : n8nOk ? (
                    <CheckCircle2 size={18} className="text-[#22d3a0]" />
                  ) : (
                    <XCircle size={18} className="text-white/50" />
                  )}
                </div>
                <div>
                  <div className="text-[15px] font-semibold text-white/80">
                    n8n 연결
                  </div>
                  <div
                    className={cn(
                      'text-[14px] font-medium mt-1',
                      n8nOk ? 'text-[#22d3a0]/80' : 'text-white/45',
                    )}
                  >
                    {healthLoading
                      ? '확인 중...'
                      : n8nOk
                        ? '정상 연결됨'
                        : n8n?.status === 'not_configured'
                          ? 'URL/API Key 미설정'
                          : n8n?.status === 'no_api_key'
                            ? 'API Key 미설정'
                            : n8n?.status === 'invalid_key'
                              ? 'API Key 오류'
                              : n8n?.status === 'unreachable'
                                ? '서버에 접근할 수 없음'
                                : '연결 안 됨'}
                  </div>
                </div>
              </Card>

              <Card
                padding={false}
                className="flex items-center gap-5 px-7 py-6 border-[#6c63ff]/15 bg-[#6c63ff]/[0.03]"
              >
                <div className="w-11 h-11 rounded-xl bg-[#6c63ff]/15 flex items-center justify-center shrink-0">
                  <Bot size={18} className="text-[#a78bfa]" />
                </div>
                <div>
                  <div className="text-[15px] font-semibold text-white/80">
                    AI 모델
                  </div>
                  <div
                    className="text-[14px] text-[#a78bfa]/80 font-medium"
                    style={{ marginTop: 4 }}
                  >
                    {llmModel || form.model || '—'}
                  </div>
                </div>
              </Card>
            </div>
          </section>

          {/* ━━ AI Gateway ━━ */}
          <section>
            <SectionTitle>AI 설정</SectionTitle>
            <Card className="space-y-10">
              <div>
                <FieldLabel>Gateway 주소</FieldLabel>
                <div className="flex gap-2.5 flex-wrap">
                  {GATEWAYS.map((g) => {
                    const active = gatewayMode === g.value;
                    return (
                      <button
                        key={g.value}
                        onClick={() => handleGatewayChange(g.value)}
                        className={cn(
                          'rounded-lg text-[14px] font-semibold border transition-all',
                          active
                            ? 'bg-[#6c63ff]/15 border-[#6c63ff]/40 text-[#a78bfa] shadow-[0_0_12px_rgba(108,99,255,0.12)]'
                            : 'bg-white/[0.03] border-white/[0.08] text-white/50 hover:border-white/[0.18] hover:text-white/70',
                        )}
                        style={{ padding: '12px 26px' }}
                      >
                        {g.label}
                      </button>
                    );
                  })}
                </div>
                {gatewayMode === '__custom__' && (
                  <div className="mt-4">
                    <TextInput
                      value={form.openaiBase}
                      savedValue={settings.openaiBase}
                      onChange={patch('openaiBase')}
                      onSave={() => handleFieldSave('openaiBase')}
                      onCancel={() => cancelFieldEdit('openaiBase')}
                      onStartEdit={() => startFieldEdit('openaiBase')}
                      editing={isFieldEditing('openaiBase')}
                      saving={savingField === 'openaiBase'}
                      placeholder="https://your-gateway.example.com/v1"
                    />
                  </div>
                )}
              </div>
              <div>
                <FieldLabel hint="AI Gateway를 통해 GPT, Claude, Gemini 등 모든 모델을 사용합니다.">
                  API Key
                </FieldLabel>
                <SecretInput
                  value={form.openaiKey}
                  savedValue={settings.openaiKey}
                  onChange={patch('openaiKey')}
                  onSave={() => handleFieldSave('openaiKey')}
                  onCancel={() => cancelFieldEdit('openaiKey')}
                  onStartEdit={() => startFieldEdit('openaiKey')}
                  editing={isFieldEditing('openaiKey')}
                  saving={savingField === 'openaiKey'}
                  placeholder="sk-..."
                />
              </div>
            </Card>
          </section>

          {/* ━━ Model Selection ━━ */}
          <section>
            <SectionTitle>기본 AI 모델</SectionTitle>
            <FieldLabel hint="채팅에서 사용할 기본 모델입니다. 채팅 화면에서 임시 변경도 가능합니다.">
              AI 모델
            </FieldLabel>
            <div className="flex items-center gap-3">
              <Select
                value={form.model}
                onChange={patch('model')}
                options={modelOptions}
                placeholder={
                  modelOptions.length === 0
                    ? '모델 불러오는 중...'
                    : '모델을 선택하세요'
                }
                size="lg"
                className="w-full max-w-[420px]"
              />
              <button
                type="button"
                onClick={() => handleFieldSave('model')}
                disabled={
                  savingField === 'model' ||
                  !form.model ||
                  form.model === settings.model
                }
                className={cn(
                  'shrink-0 rounded-xl text-[14px] font-semibold transition-all',
                  'bg-[#6c63ff]/20 border border-[#6c63ff]/30 text-[#a78bfa]',
                  'hover:bg-[#6c63ff]/30',
                  'disabled:opacity-40 disabled:cursor-not-allowed',
                )}
                style={{ height: 48, padding: '0 24px' }}
              >
                {savingField === 'model' ? '저장 중...' : '저장'}
              </button>
            </div>
          </section>

          {/* ━━ n8n Connection ━━ */}
          <section>
            <SectionTitle>n8n 연결</SectionTitle>
            <Card className="space-y-10">
              <div>
                <FieldLabel hint="사내 공통 주소가 기본 설정되어 있습니다. 필요시 변경하세요.">
                  n8n URL
                </FieldLabel>
                <TextInput
                  value={form.n8nUrl}
                  savedValue={settings.n8nUrl}
                  onChange={patch('n8nUrl')}
                  onSave={() => handleFieldSave('n8nUrl')}
                  onCancel={() => cancelFieldEdit('n8nUrl')}
                  onStartEdit={() => startFieldEdit('n8nUrl')}
                  editing={isFieldEditing('n8nUrl')}
                  saving={savingField === 'n8nUrl'}
                  placeholder="https://n8n.example.com"
                />
              </div>
              <div>
                <FieldLabel hint="필수 입력 — n8n → Settings → API → Create API Key (기본값 없음)">
                  n8n API Key
                </FieldLabel>
                <SecretInput
                  value={form.n8nKey}
                  savedValue={settings.n8nKey}
                  onChange={patch('n8nKey')}
                  onSave={() => handleFieldSave('n8nKey')}
                  onCancel={() => cancelFieldEdit('n8nKey')}
                  onStartEdit={() => startFieldEdit('n8nKey')}
                  editing={isFieldEditing('n8nKey')}
                  saving={savingField === 'n8nKey'}
                  placeholder="n8n_..."
                />
              </div>
            </Card>
          </section>

          {/* ━━ Credentials ━━ */}
          <CredentialsSection />

          {/* ━━ Service Connections ━━ */}
          <ServiceCredentialSection />

          {/* ━━ Onboarding ━━ */}
          <section>
            <SectionTitle>온보딩 가이드</SectionTitle>
            <Card padding={false} className="px-7 py-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-5">
                  <div className="w-10 h-10 rounded-xl bg-[#6c63ff]/10 flex items-center justify-center shrink-0">
                    <BookOpen size={17} className="text-[#a78bfa]/70" />
                  </div>
                  <div>
                    <div className="text-[15px] font-semibold text-white/75">
                      앱 시작 시 온보딩 표시
                    </div>
                    <div className="text-[14px] text-white/50" style={{ marginTop: 4 }}>
                      {onboardingEnabled
                        ? '처음 사용하는 분을 위한 가이드가 앱 시작 시 표시됩니다'
                        : '온보딩 가이드가 비활성화되어 있습니다'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    const next = !onboardingEnabled;
                    setOnboardingEnabled(next);
                    if (next) setOnboarded(false);
                  }}
                  className={cn(
                    'relative w-12 h-7 rounded-full transition-all duration-200 cursor-pointer shrink-0',
                    onboardingEnabled
                      ? 'bg-[#6c63ff]'
                      : 'bg-white/[0.1]',
                  )}
                >
                  <div
                    className={cn(
                      'absolute top-0.5 w-6 h-6 rounded-full bg-white shadow-md transition-all duration-200',
                      onboardingEnabled ? 'left-[22px]' : 'left-0.5',
                    )}
                  />
                </button>
              </div>
            </Card>
          </section>

          {/* ━━ Danger Zone ━━ */}
          <section>
            <SectionTitle danger>위험 구역</SectionTitle>
            <Card
              padding={false}
              className="px-7 py-6 border-[#f43f5e]/[0.1] bg-[#f43f5e]/[0.02]"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-5">
                  <div className="w-10 h-10 rounded-xl bg-[#f43f5e]/10 flex items-center justify-center shrink-0">
                    <AlertTriangle size={17} className="text-[#fb7185]/70" />
                  </div>
                  <div>
                    <div className="text-[15px] font-semibold text-white/75">
                      모든 설정 초기화
                    </div>
                    <div
                      className="text-[14px] text-white/50"
                      style={{ marginTop: 4 }}
                    >
                      입력한 모든 키와 n8n 설정이 초기화됩니다
                    </div>
                  </div>
                </div>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setConfirmReset(true)}
                  icon={<RotateCcw size={13} />}
                >
                  초기화
                </Button>
              </div>
            </Card>
          </section>

          <div className="h-6" />
        </div>
      </div>

      {/* ── Reset Confirm ── */}
      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="설정 초기화"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmReset(false)}>
              취소
            </Button>
            <Button
              variant="danger"
              onClick={handleReset}
              icon={<RotateCcw size={13} />}
            >
              초기화
            </Button>
          </>
        }
      >
        <div className="text-[16px] text-white/55 leading-relaxed space-y-3">
          <p>입력한 모든 키와 n8n 설정이 초기화됩니다.</p>
          <p>계속할까요?</p>
        </div>
      </Modal>
    </div>
  );
}
