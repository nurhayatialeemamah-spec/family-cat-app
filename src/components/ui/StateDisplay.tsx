import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "./Button";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-ms-border bg-ms-surface p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-ms-cream text-ms-forest">
        {icon}
      </div>
      <h2 className="mt-4 text-base font-semibold text-ms-charcoal">{title}</h2>
      {description && (
        <p className="mt-1 text-sm text-ms-muted">{description}</p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  title = "เกิดข้อผิดพลาด",
  message,
  onRetry,
  retryLabel = "ลองใหม่อีกครั้ง",
}: ErrorStateProps) {
  return (
    <div className="rounded-2xl border border-red-200 bg-ms-surface p-6 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h2 className="mt-3 text-sm font-semibold text-ms-charcoal">{title}</h2>
      <p className="mt-1 text-xs text-ms-muted">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" />
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
