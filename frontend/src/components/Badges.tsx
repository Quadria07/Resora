import type { AssessmentStatus, ProvenanceTag } from "@/types/api";

const STATUS_STYLES: Record<AssessmentStatus, string> = {
  SUBMITTED: "bg-[#E0ECFA] text-[#1E3A5F] border-[#BFDBFE]",
  NEEDS_INFO: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
  RECOMMENDED: "bg-[#DCFCE7] text-[#14532D] border-[#BBF7D0]",
  DECLINED: "bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]",
};

const PROVENANCE_STYLES: Record<ProvenanceTag, string> = {
  USER_PROVIDED: "bg-[#EFF2EE] text-[#141E1A] border-[#D9E0D8]",
  EQUIPMENT_QUOTE: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
  PROJECTED: "bg-[#DCFCE7] text-[#14532D] border-[#BBF7D0]",
  BENCHMARK_CONTEXT: "bg-[#E0ECFA] text-[#1E3A5F] border-[#BFDBFE]",
};

export function StatusBadge({ status }: { status: AssessmentStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}
    >
      {status.replace("_", " ")}
    </span>
  );
}

export function ProvenanceBadge({ tag }: { tag: ProvenanceTag }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium tracking-wide ${PROVENANCE_STYLES[tag]}`}
    >
      {tag}
    </span>
  );
}

