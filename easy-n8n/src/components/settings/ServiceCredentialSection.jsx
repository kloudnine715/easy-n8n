import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Plus,
  Trash2,
  Loader2,
  Link2,
  ChevronDown,
  ExternalLink,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
  Search,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '../../store/toastStore';
import {
  listN8nCredentials,
  getCredentialSchema,
  createN8nCredential,
  deleteN8nCredential,
} from '../../api/client';
import { useAppStore } from '../../store/appStore';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { SectionTitle } from './SectionTitle';

const POPULAR_SERVICES = [
  { type: 'notionApi', label: 'Notion', category: 'productivity', icon: '📝' },
  { type: 'telegramApi', label: 'Telegram', category: 'communication', icon: '✈️' },
  { type: 'openAiApi', label: 'OpenAI', category: 'ai', icon: '🤖' },
  { type: 'httpHeaderAuth', label: 'HTTP 헤더 인증', category: 'utility', icon: '🔑' },
  { type: 'airtableTokenApi', label: 'Airtable', category: 'productivity', icon: '📊' },
  { type: 'discordWebhookApi', label: 'Discord Webhook', category: 'communication', icon: '💬' },
  { type: 'clickUpApi', label: 'ClickUp', category: 'productivity', icon: '✅' },
  { type: 'linearApi', label: 'Linear', category: 'productivity', icon: '📐' },
  { type: 'sentryIoApi', label: 'Sentry', category: 'development', icon: '🐛' },
  { type: 'jiraSoftwareCloudApi', label: 'Jira', category: 'productivity', icon: '📋' },
  { type: 'smtp', label: 'SMTP 이메일', category: 'communication', icon: '📧' },
  { type: 'mySql', label: 'MySQL', category: 'database', icon: '🗄️' },
  { type: 'postgres', label: 'PostgreSQL', category: 'database', icon: '🐘' },
  { type: 'mongoDb', label: 'MongoDB', category: 'database', icon: '🍃' },
  { type: 'redisApi', label: 'Redis', category: 'database', icon: '⚡' },
  { type: 'aws', label: 'AWS', category: 'cloud', icon: '☁️' },
  { type: 'githubApi', label: 'GitHub (Token)', category: 'development', icon: '🐙' },
  { type: 'gitlabApi', label: 'GitLab', category: 'development', icon: '🦊' },
  { type: 'stripeApi', label: 'Stripe', category: 'payment', icon: '💳' },
  { type: 'twilioApi', label: 'Twilio', category: 'communication', icon: '📱' },
];

const OAUTH2_SERVICES = [
  { type: 'gmailOAuth2', label: 'Gmail', icon: '📧' },
  { type: 'googleSheetsOAuth2Api', label: 'Google Sheets', icon: '📊' },
  { type: 'googleDriveOAuth2Api', label: 'Google Drive', icon: '📁' },
  { type: 'slackOAuth2Api', label: 'Slack', icon: '💬' },
  { type: 'githubOAuth2Api', label: 'GitHub (OAuth)', icon: '🐙' },
  { type: 'microsoftOutlookOAuth2Api', label: 'Outlook', icon: '📨' },
];

function SchemaForm({ schema, values, onChange }) {
  const [showSecrets, setShowSecrets] = useState({});
  if (!schema?.properties) return null;

  const props = schema.properties;
  const required = new Set(schema.required || []);

  const toggleSecret = (key) =>
    setShowSecrets((s) => ({ ...s, [key]: !s[key] }));

  return (
    <div className="space-y-4">
      {Object.entries(props).map(([key, prop]) => {
        if (prop.type === 'boolean') {
          return (
            <label key={key} className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={!!values[key]}
                onChange={(e) => onChange({ ...values, [key]: e.target.checked })}
                className="w-4 h-4 rounded accent-[#6c63ff]"
              />
              <span className="text-[14px] text-white/70">{key}</span>
              {required.has(key) && <span className="text-[11px] text-[#f43f5e]/60">필수</span>}
            </label>
          );
        }

        const isSecret = key.toLowerCase().includes('key') ||
          key.toLowerCase().includes('token') ||
          key.toLowerCase().includes('secret') ||
          key.toLowerCase().includes('password');

        return (
          <div key={key}>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[13px] font-semibold text-white/55">{key}</span>
              {required.has(key) && (
                <span className="text-[11px] text-[#f43f5e]/60 font-medium">필수</span>
              )}
              {prop.type && (
                <span className="text-[11px] text-white/25 font-mono">{prop.type}</span>
              )}
            </div>
            <div className="relative">
              <input
                type={isSecret && !showSecrets[key] ? 'password' : 'text'}
                value={values[key] || ''}
                onChange={(e) => onChange({ ...values, [key]: e.target.value })}
                placeholder={prop.default != null ? String(prop.default) : `${key} 입력`}
                className={cn(
                  'w-full rounded-xl text-[14px]',
                  'bg-white/[0.04] border border-white/[0.1]',
                  'text-white/90 placeholder:text-white/25',
                  'focus:outline-none focus:border-[#6c63ff]/50 focus:ring-2 focus:ring-[#6c63ff]/15',
                  'transition-all',
                )}
                style={{ height: 44, paddingLeft: 16, paddingRight: isSecret ? 44 : 16 }}
              />
              {isSecret && (
                <button
                  type="button"
                  onClick={() => toggleSecret(key)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors cursor-pointer"
                >
                  {showSecrets[key] ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ServiceCredentialSection() {
  const settings = useAppStore((s) => s.settings);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedType, setSelectedType] = useState(null);
  const [customType, setCustomType] = useState('');
  const [schema, setSchema] = useState(null);
  const [schemaLoading, setSchemaLoading] = useState(false);
  const [schemaError, setSchemaError] = useState('');
  const [isOAuth2, setIsOAuth2] = useState(false);
  const [credName, setCredName] = useState('');
  const [credData, setCredData] = useState({});
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['n8n-credentials'],
    queryFn: listN8nCredentials,
    staleTime: 30_000,
  });
  const credentials = data?.data?.credentials || [];

  const resetModal = () => {
    setSelectedType(null);
    setCustomType('');
    setSchema(null);
    setSchemaError('');
    setIsOAuth2(false);
    setCredName('');
    setCredData({});
    setSearchQuery('');
  };

  const loadSchema = useCallback(async (type) => {
    setSchemaLoading(true);
    setSchemaError('');
    setSchema(null);
    setIsOAuth2(false);
    try {
      const res = await getCredentialSchema(type);
      setSchema(res.data.schema);
      setIsOAuth2(!!res.data.is_oauth2);
      const label = POPULAR_SERVICES.find((s) => s.type === type)?.label || type;
      setCredName(`My ${label}`);
    } catch (e) {
      setSchemaError(typeof e === 'string' ? e : '스키마를 불러올 수 없어요. 타입명을 확인하세요.');
    } finally {
      setSchemaLoading(false);
    }
  }, []);

  const handleSelectService = (type) => {
    setSelectedType(type);
    loadSchema(type);
  };

  const handleCustomType = () => {
    if (!customType.trim()) return;
    setSelectedType(customType.trim());
    loadSchema(customType.trim());
  };

  const handleCreate = async () => {
    if (!credName.trim() || !selectedType) return;
    setCreating(true);
    try {
      await createN8nCredential({
        name: credName.trim(),
        type: selectedType,
        data: credData,
      });
      toast.success(`"${credName}" 크레덴셜이 n8n에 생성되었습니다!`);
      setAddOpen(false);
      resetModal();
      refetch();
    } catch (e) {
      toast.error('생성 실패: ' + e);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id, name) => {
    setDeleting(id);
    try {
      await deleteN8nCredential(id);
      toast.success(`"${name}" 삭제 완료`);
      setConfirmDelete(null);
      refetch();
    } catch (e) {
      toast.error('삭제 실패: ' + e);
    } finally {
      setDeleting(null);
    }
  };

  const filteredServices = searchQuery
    ? POPULAR_SERVICES.filter(
        (s) =>
          s.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.type.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : POPULAR_SERVICES;

  const n8nUrl = settings?.n8nUrl || '';

  return (
    <section>
      <SectionTitle>서비스 연결</SectionTitle>
      <div className="space-y-4">
        <p className="text-[14px] text-white/50 leading-relaxed">
          외부 서비스의 API Key를 등록하면 n8n에 크레덴셜이 생성되고, AI가 워크플로우를 만들 때 자동으로 사용합니다.
        </p>

        {/* n8n에 등록된 크레덴셜 목록 */}
        <Card padding={false}>
          {isLoading ? (
            <div className="flex items-center justify-center py-8 text-white/50 text-[14px] gap-2">
              <Loader2 size={14} className="animate-spin" /> 불러오는 중...
            </div>
          ) : credentials.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-3">
              <Link2 size={24} className="text-white/50" />
              <p className="text-[14px] text-white/45 text-center">
                n8n에 등록된 서비스 크레덴셜이 없어요.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {credentials.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between py-3.5 group"
                  style={{ paddingLeft: 20, paddingRight: 16 }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#22d3a0]/10 flex items-center justify-center shrink-0">
                      <Link2 size={13} className="text-[#22d3a0]/70" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[15px] font-medium text-white/80 truncate">{c.name}</div>
                      <div className="text-[13px] text-white/40 font-mono truncate">{c.type}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => setConfirmDelete(c)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white/0 group-hover:text-white/40 hover:!text-[#fb7185]/70 hover:bg-[#fb7185]/10 transition-all cursor-pointer shrink-0"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* 추가 버튼 */}
        <button
          onClick={() => setAddOpen(true)}
          className={cn(
            'w-full flex items-center justify-center gap-2 rounded-xl text-[14px] font-semibold border border-dashed transition-all cursor-pointer',
            'border-[#6c63ff]/25 text-[#a78bfa]/70',
            'hover:border-[#6c63ff]/50 hover:text-[#a78bfa] hover:bg-[#6c63ff]/[0.04]',
          )}
          style={{ height: 44 }}
        >
          <Plus size={14} /> 서비스 크레덴셜 추가
        </button>

        {/* OAuth2 안내 */}
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-[#f5a623]/[0.04] border border-[#f5a623]/[0.1]">
          <AlertTriangle size={14} className="text-[#f5a623]/60 shrink-0 mt-0.5" />
          <div className="text-[13px] text-white/45 leading-relaxed">
            <span className="text-white/60 font-medium">Gmail, Google Sheets, Slack</span> 등
            OAuth2 인증이 필요한 서비스는{' '}
            {n8nUrl ? (
              <a
                href={`${n8nUrl}/credentials`}
                target="_blank"
                rel="noreferrer"
                className="text-[#a78bfa]/70 hover:text-[#a78bfa] underline underline-offset-2 inline-flex items-center gap-1"
              >
                n8n 웹 UI <ExternalLink size={11} />
              </a>
            ) : (
              <span className="text-white/55">n8n 웹 UI</span>
            )}
            에서 직접 등록해주세요.
          </div>
        </div>
      </div>

      {/* ── Add Modal ── */}
      <Modal
        open={addOpen}
        onClose={() => { setAddOpen(false); resetModal(); }}
        title="서비스 크레덴셜 추가"
        size={selectedType ? 'md' : 'lg'}
        footer={
          selectedType && schema && !isOAuth2 ? (
            <>
              <Button variant="secondary" onClick={() => { setSelectedType(null); setSchema(null); setSchemaError(''); }}>
                뒤로
              </Button>
              <Button
                variant="primary"
                onClick={handleCreate}
                loading={creating}
                icon={<CheckCircle2 size={14} />}
                disabled={!credName.trim()}
              >
                n8n에 등록
              </Button>
            </>
          ) : selectedType && isOAuth2 ? (
            <Button variant="secondary" onClick={() => { setSelectedType(null); setSchema(null); }}>
              뒤로
            </Button>
          ) : null
        }
      >
        {!selectedType ? (
          /* ── Service picker ── */
          <div className="space-y-5">
            {/* Search */}
            <div className="relative">
              <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="서비스 이름 검색..."
                className={cn(
                  'w-full rounded-xl text-[14px]',
                  'bg-white/[0.04] border border-white/[0.1]',
                  'text-white/90 placeholder:text-white/30',
                  'focus:outline-none focus:border-[#6c63ff]/50 focus:ring-2 focus:ring-[#6c63ff]/15',
                  'transition-all',
                )}
                style={{ height: 44, paddingLeft: 40, paddingRight: 16 }}
              />
            </div>

            {/* API Key services */}
            <div>
              <div className="text-[13px] font-semibold text-white/40 mb-3">API Key로 연결 가능</div>
              <div className="grid grid-cols-3 gap-2">
                {filteredServices.map((svc) => (
                  <button
                    key={svc.type}
                    onClick={() => handleSelectService(svc.type)}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border text-left transition-all cursor-pointer',
                      'bg-white/[0.02] border-white/[0.07]',
                      'hover:bg-white/[0.05] hover:border-white/[0.15]',
                    )}
                    style={{ padding: '12px 14px' }}
                  >
                    <span className="text-[16px]">{svc.icon}</span>
                    <span className="text-[13px] text-white/65 font-medium truncate">{svc.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom type */}
            <div>
              <div className="text-[13px] font-semibold text-white/40 mb-3">직접 입력</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customType}
                  onChange={(e) => setCustomType(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCustomType()}
                  placeholder="n8n 크레덴셜 타입명 (예: clickUpApi)"
                  className={cn(
                    'flex-1 rounded-xl text-[14px]',
                    'bg-white/[0.04] border border-white/[0.1]',
                    'text-white/90 placeholder:text-white/25',
                    'focus:outline-none focus:border-[#6c63ff]/50 focus:ring-2 focus:ring-[#6c63ff]/15',
                    'transition-all',
                  )}
                  style={{ height: 44, paddingLeft: 16, paddingRight: 16 }}
                />
                <Button
                  variant="secondary"
                  size="md"
                  onClick={handleCustomType}
                  disabled={!customType.trim()}
                >
                  조회
                </Button>
              </div>
            </div>

            {/* OAuth2 notice */}
            <div>
              <div className="text-[13px] font-semibold text-white/40 mb-3">
                OAuth2 (n8n에서 직접 등록 필요)
              </div>
              <div className="flex flex-wrap gap-2">
                {OAUTH2_SERVICES.map((svc) => (
                  <div
                    key={svc.type}
                    className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2"
                  >
                    <span className="text-[14px]">{svc.icon}</span>
                    <span className="text-[12px] text-white/35">{svc.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : schemaLoading ? (
          <div className="flex items-center justify-center py-16 gap-3 text-white/50">
            <Loader2 size={18} className="animate-spin" /> 스키마를 불러오는 중...
          </div>
        ) : schemaError ? (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <AlertTriangle size={28} className="text-[#f43f5e]/60" />
            <p className="text-[15px] text-white/55 text-center">{schemaError}</p>
          </div>
        ) : isOAuth2 ? (
          <div className="flex flex-col items-center justify-center py-10 gap-5">
            <AlertTriangle size={28} className="text-[#f5a623]/60" />
            <div className="text-center space-y-2">
              <p className="text-[16px] font-semibold text-white/70">OAuth2 인증 필요</p>
              <p className="text-[14px] text-white/45 max-w-sm">
                이 서비스는 브라우저에서 OAuth2 인증이 필요하므로 n8n 웹 UI에서 직접 등록해주세요.
              </p>
            </div>
            {n8nUrl && (
              <a
                href={`${n8nUrl}/credentials/new`}
                target="_blank"
                rel="noreferrer"
                className={cn(
                  'flex items-center gap-2 rounded-xl text-[14px] font-semibold transition-all',
                  'bg-[#6c63ff]/15 border border-[#6c63ff]/30 text-[#a78bfa]',
                  'hover:bg-[#6c63ff]/25',
                )}
                style={{ padding: '12px 24px' }}
              >
                n8n에서 등록하기 <ExternalLink size={13} />
              </a>
            )}
          </div>
        ) : schema ? (
          /* ── Schema form ── */
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#6c63ff]/[0.06] border border-[#6c63ff]/[0.12]">
              <span className="text-[14px]">
                {POPULAR_SERVICES.find((s) => s.type === selectedType)?.icon || '🔗'}
              </span>
              <span className="text-[14px] font-semibold text-[#a78bfa]/80">
                {POPULAR_SERVICES.find((s) => s.type === selectedType)?.label || selectedType}
              </span>
              <span className="text-[12px] text-white/30 font-mono ml-auto">{selectedType}</span>
            </div>

            <div>
              <div className="text-[13px] font-semibold text-white/55 mb-2">크레덴셜 이름</div>
              <input
                type="text"
                value={credName}
                onChange={(e) => setCredName(e.target.value)}
                placeholder="n8n에서 보일 이름"
                className={cn(
                  'w-full rounded-xl text-[14px]',
                  'bg-white/[0.04] border border-white/[0.1]',
                  'text-white/90 placeholder:text-white/30',
                  'focus:outline-none focus:border-[#6c63ff]/50 focus:ring-2 focus:ring-[#6c63ff]/15',
                  'transition-all',
                )}
                style={{ height: 44, paddingLeft: 16, paddingRight: 16 }}
              />
            </div>

            <div className="border-t border-white/[0.06] pt-5">
              <div className="text-[13px] font-semibold text-white/55 mb-4">인증 정보</div>
              <SchemaForm schema={schema} values={credData} onChange={setCredData} />
            </div>
          </div>
        ) : null}
      </Modal>

      {/* ── Delete Confirm ── */}
      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="크레덴셜 삭제"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(null)}>취소</Button>
            <Button
              variant="danger"
              loading={!!deleting}
              onClick={() => confirmDelete && handleDelete(confirmDelete.id, confirmDelete.name)}
              icon={<Trash2 size={13} />}
            >
              삭제
            </Button>
          </>
        }
      >
        <div className="text-[16px] text-white/55 leading-relaxed space-y-3">
          <p><span className="text-white/80 font-semibold">"{confirmDelete?.name}"</span> 크레덴셜을 n8n에서 삭제합니다.</p>
          <p className="text-[14px] text-[#f43f5e]/60">이 크레덴셜을 사용 중인 워크플로우가 있으면 오류가 발생할 수 있습니다.</p>
        </div>
      </Modal>
    </section>
  );
}
