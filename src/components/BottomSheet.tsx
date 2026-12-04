import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  eyebrow?: string;
  children: ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  eyebrow,
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div
        className="absolute inset-0 bg-[#17161a]/35 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div
        className="relative z-10 w-full max-w-lg mx-auto bg-[#ffffff] rounded-t-2xl max-h-[90dvh] flex flex-col shadow-2xl"
        style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
      >
        {/* Drag handle */}
        <div className="pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#e3e1dd]" />
        </div>

        {(title || eyebrow) && (
          <div className="px-5 pt-2 pb-3 border-b border-[#e3e1dd] flex items-start justify-between shrink-0">
            <div>
              {eyebrow && (
                <p className="font-mono-label text-[10px] text-[#8a2233] mb-0.5">
                  {eyebrow}
                </p>
              )}
              {title && (
                <h2 className="font-editorial text-xl text-[#17161a]">{title}</h2>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉"
              className="p-1.5 rounded-full text-[#6b6a72] hover:text-[#17161a] hover:bg-[#f5f4f2]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
      </div>
    </div>
  );
}
