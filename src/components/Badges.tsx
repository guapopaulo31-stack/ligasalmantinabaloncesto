import { STATUS_LABEL, VALIDATION_LABEL } from "@/lib/constants";

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${status}`}>{STATUS_LABEL[status] ?? status}</span>;
}

export function ValidationBadge({ validation }: { validation: string }) {
  return <span className={`badge ${validation}`}>{VALIDATION_LABEL[validation] ?? validation}</span>;
}
