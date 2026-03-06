import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  RefreshCw,
  Plus,
  Trash2,
  KeyRound,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '../../store/toastStore';
import {
  scanCredentials,
  getAllCredentials,
  addManualCredential,
  deleteManualCredential,
} from '../../api/client';
import { Card } from '../ui/Card';
import { SectionTitle } from './SectionTitle';

const CRED_TYPES = [
  { label: 'Gmail (OAuth2)', value: 'gmailOAuth2' },
  { label: 'Google Sheets', value: 'googleSheetsOAuth2Api' },
  { label: 'Google Drive', value: 'googleDriveOAuth2Api' },
  { label: 'OpenAI', value: 'openAiApi' },
  { label: 'HTTP 헤더 인증', value: 'httpHeaderAuth' },
  { label: 'SMTP 이메일', value: 'smtp' },
  { label: 'Slack', value: 'slack' },
  { label: 'Notion', value: 'notionApi' },
  { label: 'Airtable', value: 'airtableTokenApi' },
  { label: 'GitHub', value: 'githubApi' },
  { label: 'Telegram', value: 'telegramApi' },
  { label: 'Discord', value: 'discordWebhookApi' },
  { label: 'MySQL', value: 'mySql' },
  { label: 'PostgreSQL', value: 'postgres' },
  { label: 'MongoDB', value: 'mongoDb' },
  { label: 'AWS', value: 'aws' },
  { label: '직접 입력 (기타)', value: '__custom__' },
];

export function CredentialsSection() {
  const [scanning, setScanning] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [addType, setAddType] = useState(CRED_TYPES[0].value);
  const [addCustomType, setAddCustomType] = useState('');
  const [addName, setAddName] = useState('');
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['credentials-all'],
    queryFn: getAllCredentials,
    staleTime: 60_000,
  });
  const creds = data?.data?.credentials || [];

  const handleScan = useCallback(async () => {
    setScanning(true);
    try {
      await scanCredentials();
      await refetch();
    } catch (e) {
      toast.error('스캔 실패: ' + e);
    } finally {
      setScanning(false);
    }
  }, [refetch]);

  const handleAdd = useCallback(async () => {
    const finalType = addType === '__custom__' ? addCustomType.trim() : addType;
    if (!finalType || !addName.trim()) return;
    setAdding(true);
    try {
      await addManualCredential({
        type: finalType,
        name: addName.trim(),
        id: '',
      });
      await refetch();
      setShowAdd(false);
      setAddType(CRED_TYPES[0].value);
      setAddCustomType('');
      setAddName('');
    } catch (e) {
      toast.error('추가 실패: ' + e);
    } finally {
      setAdding(false);
    }
  }, [addType, addCustomType, addName, refetch]);

  const handleDelete = useCallback(
    async (type, name) => {
      const key = `${type}::${name}`;
      setDeleting(key);
      try {
        await deleteManualCredential(type, name);
        await refetch();
      } catch (e) {
        toast.error('삭제 실패: ' + e);
      } finally {
        setDeleting(null);
      }
    },
    [refetch],
  );

  return (
    <section>
      <SectionTitle>n8n 크레덴셜</SectionTitle>
      <div className="space-y-4">
        {/* 안내 + 스캔 버튼 */}
        <div className="flex items-start justify-between gap-4">
          <p className="text-[14px] text-white/50 leading-relaxed">
            AI가 워크플로우를 만들 때 여기에 등록된 크레덴셜을 자동으로
            연결합니다.
            <br />
            실제 API 키나 비밀번호는 저장되지 않으며, n8n에 등록된 크레덴셜의
            이름과 종류만 참고합니다.
          </p>
          <button
            onClick={handleScan}
            disabled={scanning}
            className={cn(
              'shrink-0 flex items-center gap-2 rounded-xl text-[14px] font-semibold border transition-all',
              'bg-white/[0.04] border-white/[0.1] text-white/50',
              'hover:bg-white/[0.08] hover:text-white/80 hover:border-white/[0.2]',
              'disabled:opacity-40 disabled:cursor-not-allowed',
            )}
            style={{ height: 40, padding: '0 20px' }}
          >
            {scanning ? (
              <>
                <Loader2 size={13} className="animate-spin" /> 스캔 중...
              </>
            ) : (
              <>
                <RefreshCw size={13} /> 워크플로우 스캔
              </>
            )}
          </button>
        </div>

        {/* 크레덴셜 목록 */}
        <Card padding={false}>
          {isLoading ? (
            <div className="flex items-center justify-center py-8 text-white/50 text-[14px] gap-2">
              <Loader2 size={14} className="animate-spin" /> 불러오는 중...
            </div>
          ) : creds.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-3">
              <KeyRound size={24} className="text-white/50" />
              <p className="text-[14px] text-white/45 text-center leading-relaxed">
                등록된 크레덴셜이 없어요.
                <br />
                워크플로우 스캔 또는 직접 추가로 등록하세요.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {creds.map((c, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-3.5"
                  style={{ paddingLeft: 20, paddingRight: 24 }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#6c63ff]/10 flex items-center justify-center shrink-0">
                      <KeyRound size={13} className="text-[#a78bfa]/70" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[15px] font-medium text-white/80 truncate">
                        {c.name}
                      </div>
                      <div className="text-[13px] text-white/45 font-mono truncate">
                        {c.type}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0 ml-3">
                    <span
                      className={cn(
                        'text-[13px] font-semibold px-3 py-1.5 rounded-full',
                        c.source === 'manual'
                          ? 'bg-[#f59e0b]/10 text-[#f59e0b]/70'
                          : 'bg-[#22d3a0]/10 text-[#22d3a0]/70',
                      )}
                    >
                      {c.source === 'manual' ? '직접 추가' : '자동 감지'}
                    </span>
                    {c.source === 'manual' && (
                      <button
                        onClick={() => handleDelete(c.type, c.name)}
                        disabled={deleting === `${c.type}::${c.name}`}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-white/50 hover:text-[#fb7185]/70 hover:bg-[#fb7185]/10 transition-all disabled:opacity-40"
                      >
                        {deleting === `${c.type}::${c.name}` ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Trash2 size={13} />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* 직접 추가 폼 */}
        {!showAdd ? (
          <button
            onClick={() => setShowAdd(true)}
            className={cn(
              'w-full flex items-center justify-center gap-2 rounded-xl text-[14px] font-semibold border border-dashed transition-all',
              'border-white/[0.1] text-white/45 hover:border-white/[0.2] hover:text-white/60 hover:bg-white/[0.02]',
            )}
            style={{ height: 44 }}
          >
            <Plus size={14} /> 직접 추가
          </button>
        ) : (
          <Card className="space-y-4">
            <div className="text-[15px] font-semibold text-white/70">
              크레덴셜 직접 추가
            </div>
            <div className="text-[13px] text-white/50 leading-relaxed -mt-1">
              n8n → Credentials 화면에서 확인한 크레덴셜 이름을{' '}
              <span className="text-white/55 font-medium">그대로</span>{' '}
              입력하세요.
            </div>

            {/* 타입 선택 */}
            <div>
              <div className="text-[14px] text-white/50 mb-2">종류</div>
              <select
                value={addType}
                onChange={(e) => setAddType(e.target.value)}
                className={cn(
                  'w-full rounded-xl text-[15px] appearance-none',
                  'bg-white/[0.04] border border-white/[0.1]',
                  'text-white/80 focus:outline-none focus:border-[#6c63ff]/50',
                  'focus:ring-2 focus:ring-[#6c63ff]/15 transition-all',
                )}
                style={{ height: 44, paddingLeft: 20, paddingRight: 20 }}
              >
                {CRED_TYPES.map((t) => (
                  <option
                    key={t.value}
                    value={t.value}
                    style={{ background: '#1a1a2e' }}
                  >
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {/* 직접 타입 입력 (기타 선택 시) */}
            {addType === '__custom__' && (
              <div>
                <div className="text-[14px] text-white/50 mb-2">
                  n8n 크레덴셜 타입 (영문)
                </div>
                <input
                  type="text"
                  value={addCustomType}
                  onChange={(e) => setAddCustomType(e.target.value)}
                  placeholder="예: slackOAuth2Api"
                  className={cn(
                    'w-full rounded-xl text-[15px]',
                    'bg-white/[0.04] border border-white/[0.1]',
                    'text-white/80 placeholder:text-white/50',
                    'focus:outline-none focus:border-[#6c63ff]/50 focus:ring-2 focus:ring-[#6c63ff]/15 transition-all',
                  )}
                  style={{ height: 44, paddingLeft: 20, paddingRight: 20 }}
                />
              </div>
            )}

            {/* 크레덴셜 이름 */}
            <div>
              <div className="text-[14px] text-white/50 mb-2">
                n8n에서 보이는 이름
                <span className="text-white/50 ml-1.5 font-normal">
                  (n8n → Credentials 에서 확인)
                </span>
              </div>
              <input
                type="text"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                placeholder="예: 내 Gmail 계정"
                className={cn(
                  'w-full rounded-xl text-[15px]',
                  'bg-white/[0.04] border border-white/[0.1]',
                  'text-white/80 placeholder:text-white/50',
                  'focus:outline-none focus:border-[#6c63ff]/50 focus:ring-2 focus:ring-[#6c63ff]/15 transition-all',
                )}
                style={{ height: 44, paddingLeft: 20, paddingRight: 20 }}
              />
            </div>

            {/* 버튼 */}
            <div className="flex gap-2.5 pt-1">
              <button
                onClick={handleAdd}
                disabled={
                  adding ||
                  !addName.trim() ||
                  (addType === '__custom__' && !addCustomType.trim())
                }
                className={cn(
                  'flex items-center gap-2 rounded-xl text-[14px] font-semibold transition-all',
                  'bg-[#6c63ff]/20 border border-[#6c63ff]/30 text-[#a78bfa]',
                  'hover:bg-[#6c63ff]/30 disabled:opacity-40 disabled:cursor-not-allowed',
                )}
                style={{ height: 40, padding: '0 24px' }}
              >
                {adding ? (
                  <>
                    <Loader2 size={13} className="animate-spin" /> 추가 중...
                  </>
                ) : (
                  <>
                    <Plus size={13} /> 추가
                  </>
                )}
              </button>
              <button
                onClick={() => {
                  setShowAdd(false);
                  setAddName('');
                  setAddCustomType('');
                }}
                className="rounded-xl text-[14px] font-medium border border-white/[0.08] bg-white/[0.04] text-white/50 hover:text-white/70 hover:bg-white/[0.08] transition-all"
                style={{ height: 40, padding: '0 20px' }}
              >
                취소
              </button>
            </div>
          </Card>
        )}
      </div>
    </section>
  );
}
