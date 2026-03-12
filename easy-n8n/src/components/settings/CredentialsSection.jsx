import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  RefreshCw,
  KeyRound,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '../../store/toastStore';
import {
  scanCredentials,
  getAllCredentials,
} from '../../api/client';
import { Card } from '../ui/Card';
import { SectionTitle } from './SectionTitle';

export function CredentialsSection() {
  const [scanning, setScanning] = useState(false);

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

  return (
    <section>
      <SectionTitle>n8n 크레덴셜</SectionTitle>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <p className="text-[14px] text-white/50 leading-relaxed">
            n8n에 등록된 크레덴셜 목록입니다. AI가 워크플로우를 만들 때 자동으로 연결합니다.
            <br />
            새 서비스 크레덴셜은 아래 <span className="text-white/60 font-medium">"서비스 연결"</span> 섹션에서 추가할 수 있습니다.
          </p>
          <button
            onClick={handleScan}
            disabled={scanning}
            className={cn(
              'shrink-0 flex items-center gap-2 rounded-xl text-[14px] font-semibold border transition-all cursor-pointer',
              'bg-white/[0.04] border-white/[0.1] text-white/50',
              'hover:bg-white/[0.08] hover:text-white/80 hover:border-white/[0.2]',
              'disabled:opacity-40 disabled:cursor-not-allowed',
            )}
            style={{ height: 40, padding: '0 20px' }}
          >
            {scanning ? (
              <><Loader2 size={13} className="animate-spin" /> 스캔 중...</>
            ) : (
              <><RefreshCw size={13} /> 워크플로우 스캔</>
            )}
          </button>
        </div>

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
                워크플로우 스캔으로 자동 감지하거나, 아래에서 새로 추가하세요.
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
                  <span
                    className={cn(
                      'text-[13px] font-semibold px-3 py-1.5 rounded-full shrink-0',
                      c.source === 'manual'
                        ? 'bg-[#f59e0b]/10 text-[#f59e0b]/70'
                        : 'bg-[#22d3a0]/10 text-[#22d3a0]/70',
                    )}
                  >
                    {c.source === 'manual' ? '직접 추가' : '자동 감지'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}
