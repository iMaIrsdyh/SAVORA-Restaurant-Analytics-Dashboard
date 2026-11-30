import { AlertCircle, LoaderCircle } from "lucide-react";

export function LoadingState({ label = "Loading analytics" }: { label?: string }) {
  return (
    <div className="page-state">
      <LoaderCircle className="spin" size={19} />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="page-state page-state-error" role="alert">
      <AlertCircle size={19} />
      <span>{message}</span>
    </div>
  );
}
