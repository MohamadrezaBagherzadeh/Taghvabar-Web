'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  IRANIAN_PLATE_LETTERS,
  PlateParts,
  toAsciiDigits,
  toPersianDigits,
} from '@/lib/utils/formatters';

interface IranianPlateInputProps {
  value: PlateParts;
  onChange: (next: PlateParts) => void;
}

export const IranianPlateInput: React.FC<IranianPlateInputProps> = ({ value, onChange }) => {
  const letterBtnRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const part2Ref = useRef<HTMLInputElement>(null);
  const iranRef = useRef<HTMLInputElement>(null);
  const part1Ref = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; openUp: boolean }>({
    top: 0,
    left: 0,
    width: 72,
    openUp: false,
  });

  const handleDigitsChange = (
    field: 'part1' | 'part2' | 'iran',
    raw: string,
    maxLen: number,
    nextAction?: () => void
  ) => {
    const clean = toAsciiDigits(raw).replace(/[^0-9]/g, '').slice(0, maxLen);
    onChange({ ...value, [field]: clean });
    if (clean.length === maxLen && nextAction) {
      nextAction();
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    currentVal: string,
    prevRef?: React.RefObject<HTMLInputElement | HTMLButtonElement | null>
  ) => {
    if (e.key === 'Backspace' && currentVal.length === 0 && prevRef?.current) {
      prevRef.current.focus();
    }
  };

  const updatePosition = () => {
    const btn = letterBtnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuHeight = 180;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < menuHeight + 12 && rect.top > menuHeight + 12;
    setCoords({
      top: openUp ? rect.top - 4 : rect.bottom + 4,
      left: rect.left + rect.width / 2,
      width: Math.max(rect.width, 72),
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        letterBtnRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    const onReposition = () => updatePosition();

    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open]);

  const letterOptions = IRANIAN_PLATE_LETTERS.some((l) => l.value === value.letter)
    ? IRANIAN_PLATE_LETTERS
    : [{ value: value.letter, label: value.letter }, ...IRANIAN_PLATE_LETTERS];

  const activeLetterLabel =
    letterOptions.find((opt) => opt.value === (value.letter || 'ع'))?.label ?? 'ع';

  return (
    <div
      dir="ltr"
      className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] overflow-hidden flex items-stretch focus-within:bg-white focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/15 transition-colors"
    >
      {/* Left Blue Flag Strip */}
      <div className="w-6 bg-[#1D4ED8] text-white flex flex-col items-center justify-center shrink-0 select-none">
        <span className="text-[7px] font-bold leading-none tracking-tighter">I.R.</span>
        <span className="text-[6px] font-semibold leading-none opacity-80 mt-0.5">IRAN</span>
      </div>

      {/* 2 Digits (Left) */}
      <input
        ref={part1Ref}
        type="text"
        inputMode="numeric"
        maxLength={2}
        value={toPersianDigits(value.part1)}
        onChange={(e) =>
          handleDigitsChange('part1', e.target.value, 2, () => {
            letterBtnRef.current?.focus();
          })
        }
        placeholder="۱۲"
        aria-label="دو رقم اول پلاک"
        className="w-[22%] min-w-[44px] bg-transparent text-center text-sm font-bold text-[#111827] placeholder:text-slate-300 focus:outline-none"
      />

      <span className="w-px bg-[#E5E7EB] my-1.5 shrink-0" />

      {/* Custom Scrollable Letter Selector (Bounded Max Height) */}
      <button
        ref={letterBtnRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="حرف پلاک"
        className="w-[20%] min-w-[48px] bg-transparent text-center text-sm font-bold text-[#111827] hover:bg-slate-100/80 focus:outline-none cursor-pointer flex items-center justify-center gap-0.5 px-1 transition-colors"
      >
        <span>{activeLetterLabel}</span>
        <svg
          className={`w-3 h-3 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open &&
        createPortal(
          <div
            ref={dropdownRef}
            role="listbox"
            dir="rtl"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: Math.max(coords.width, 84),
              transform: coords.openUp ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
              zIndex: 60,
            }}
            className="max-h-44 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white shadow-lg p-1 space-y-0.5"
          >
            {letterOptions.map((opt) => {
              const selected = opt.value === (value.letter || 'ع');
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange({ ...value, letter: opt.value });
                    setOpen(false);
                    part2Ref.current?.focus();
                  }}
                  className={`w-full py-1.5 px-2 rounded-lg text-center text-xs font-bold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#EEF2FF] text-[#1D4ED8]'
                      : 'text-[#111827] hover:bg-[#F7F8FA]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>,
          document.body
        )}

      <span className="w-px bg-[#E5E7EB] my-1.5 shrink-0" />

      {/* 3 Digits (Middle) */}
      <input
        ref={part2Ref}
        type="text"
        inputMode="numeric"
        maxLength={3}
        value={toPersianDigits(value.part2)}
        onChange={(e) =>
          handleDigitsChange('part2', e.target.value, 3, () => {
            iranRef.current?.focus();
          })
        }
        onKeyDown={(e) => handleKeyDown(e, value.part2, letterBtnRef)}
        placeholder="۳۴۵"
        aria-label="سه رقم میانی پلاک"
        className="flex-1 min-w-[58px] bg-transparent text-center text-sm font-bold text-[#111827] placeholder:text-slate-300 focus:outline-none"
      />

      {/* Right Iran Box (ایران + 2 Digits) */}
      <div className="w-[25%] min-w-[60px] border-l border-[#E5E7EB] bg-white/70 flex flex-col items-center justify-center px-1 shrink-0">
        <span className="text-[9px] font-bold text-slate-500 leading-none select-none">
          ایران
        </span>
        <input
          ref={iranRef}
          type="text"
          inputMode="numeric"
          maxLength={2}
          value={toPersianDigits(value.iran)}
          onChange={(e) => handleDigitsChange('iran', e.target.value, 2)}
          onKeyDown={(e) => handleKeyDown(e, value.iran, part2Ref)}
          placeholder="۹۹"
          aria-label="کد استان ایران پلاک"
          className="w-full bg-transparent text-center text-xs font-bold text-[#111827] placeholder:text-slate-300 focus:outline-none leading-tight mt-0.5"
        />
      </div>
    </div>
  );
};
