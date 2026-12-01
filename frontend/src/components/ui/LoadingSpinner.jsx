import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  if (fullScreen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F9F5] gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-[#164E3B]" />
        <p className="text-sm font-medium text-[#5A655E]">{label}</p>
      </div>
    );
  }

  return (
    <div className="py-12 flex flex-col items-center justify-center gap-3">
      <Loader2 className="h-7 w-7 animate-spin text-[#164E3B]" />
      <p className="text-sm text-[#5A655E]">{label}</p>
    </div>
  );
}
