import { GitBranch, Download, CheckCircle2, ExternalLink } from "lucide-react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { save } from "@tauri-apps/plugin-dialog";
import { writeTextFile } from "@tauri-apps/plugin-fs";
import { Button } from "./ui/Button";
import { useAppStore } from "../store/appStore";

export function WorkflowCard({ workflow, n8nWorkflowId, activated }) {
  const n8nUrl = useAppStore((s) => s.settings.n8nUrl);

  if (!workflow) return null;
  const nodes = workflow.nodes || [];

  const handleExport = async (e) => {
    e.stopPropagation();
    const filePath = await save({
      defaultPath: `${workflow.name || "workflow"}.json`,
      filters: [{ name: "JSON", extensions: ["json"] }],
    });
    if (!filePath) return;
    await writeTextFile(filePath, JSON.stringify(workflow, null, 2));
  };

  const n8nLink = n8nWorkflowId && n8nUrl
    ? `${n8nUrl.replace(/\/$/, "")}/workflow/${n8nWorkflowId}`
    : null;

  return (
    <div className="rounded-xl border border-[#6c63ff]/[0.2] bg-[#6c63ff]/[0.04] p-5 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#6c63ff]/[0.2] flex items-center justify-center shrink-0">
            <GitBranch size={16} className="text-[#a78bfa]" />
          </div>
          <div className="min-w-0">
            <div className="text-[15px] font-semibold text-white/90 truncate">{workflow.name || "Unnamed"}</div>
            <div className="text-[13px] text-white/50 mt-0.5">노드 {nodes.length}개</div>
          </div>
        </div>
        <Button size="xs" variant="ghost" onClick={handleExport} icon={<Download size={13} />}>
          JSON
        </Button>
      </div>

      {nodes.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {nodes.slice(0, 8).map((node, i) => (
            <span
              key={i}
              className="px-2.5 py-1 rounded-md bg-white/[0.06] text-[13px] text-white/50 border border-white/[0.06]"
            >
              {node.type?.replace("n8n-nodes-base.", "") || node.name}
            </span>
          ))}
          {nodes.length > 8 && (
            <span className="px-2.5 py-1 rounded-md text-[13px] text-white/45">
              +{nodes.length - 8}
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-3 pt-2 border-t border-white/[0.06]">
        <div className="flex items-center gap-1.5">
          {activated !== false ? (
            <>
              <CheckCircle2 size={14} className="text-emerald-400/70" />
              <span className="text-[14px] text-emerald-400/70">n8n에 배포 및 활성화됨</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={14} className="text-amber-400/70" />
              <span className="text-[14px] text-amber-400/70">n8n에 배포됨 (활성화 필요)</span>
            </>
          )}
        </div>
        {n8nLink && (
          <button
            className="flex items-center gap-1.5 text-[14px] text-[#818cf8] hover:text-[#a78bfa] transition-colors cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              openUrl(n8nLink);
            }}
          >
            <ExternalLink size={13} />
            n8n에서 확인하기
          </button>
        )}
      </div>
    </div>
  );
}
