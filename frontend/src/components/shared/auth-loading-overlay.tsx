import { GraduationCap } from "lucide-react";

type AuthLoadingOverlayProps = {
  message: string;
};

export function AuthLoadingOverlay({ message }: AuthLoadingOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-page/55 text-ink backdrop-blur-md"
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      <div className="relative flex h-16 w-16 items-center justify-center">
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-brand border-r-brand/40" />

        <GraduationCap
          size={34}
          strokeWidth={1.8}
          className="text-brand"
        />
      </div>

      <p className="text-sm font-semibold tracking-wide">
        {message}
      </p>
    </div>
  );
}
