import type { ReactNode } from "react";

interface StateProps {
  title: string;
  message?: string;
  action?: ReactNode;
}

export function LoadingState({ title = "Loading…", message }: Partial<StateProps>) {
  return (
    <div className="state" role="status" aria-live="polite">
      <div className="spinner" aria-hidden />
      <h3>{title}</h3>
      {message ? <p>{message}</p> : null}
    </div>
  );
}

export function EmptyState({ title, message, action }: StateProps) {
  return (
    <div className="state">
      <h3>{title}</h3>
      {message ? <p>{message}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({ title, message, action }: StateProps) {
  return (
    <div className="state state--error" role="alert">
      <h3>{title}</h3>
      {message ? <p>{message}</p> : null}
      {action}
    </div>
  );
}
