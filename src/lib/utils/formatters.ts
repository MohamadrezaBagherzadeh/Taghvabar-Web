export function getJalaliDate(date: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);

    const year = parts.find((p) => p.type === 'year')?.value.replace(/\D/g, '') ?? '1405';
    const month =
      parts.find((p) => p.type === 'month')?.value.replace(/\D/g, '').padStart(2, '0') ?? '01';
    const day =
      parts.find((p) => p.type === 'day')?.value.replace(/\D/g, '').padStart(2, '0') ?? '01';
    return `${year}/${month}/${day}`;
  } catch {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}/${m}/${d}`;
  }
}

export function getTimeHHmmss(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function getTimeHHmm(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function toAsciiDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export function toPersianDigits(value: string): string {
  const persian = '۰۱۲۳۴۵۶۷۸۹';
  return toAsciiDigits(value).replace(/[0-9]/g, (d) => persian[Number(d)]);
}

export function formatWithCommas(value: string): string {
  const normalized = toAsciiDigits(value);
  const digits = normalized.replace(/[^0-9]/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export const IRANIAN_PLATE_LETTERS: Array<{ value: string; label: string }> = [
  { value: 'ع', label: 'ع' },
  { value: 'ب', label: 'ب' },
  { value: 'پ', label: 'پ' },
  { value: 'ت', label: 'ت' },
  { value: 'ث', label: 'ث' },
  { value: 'ج', label: 'ج' },
  { value: 'د', label: 'د' },
  { value: 'ز', label: 'ز' },
  { value: 'ژ', label: 'ژ' },
  { value: 'س', label: 'س' },
  { value: 'ش', label: 'ش' },
  { value: 'ص', label: 'ص' },
  { value: 'ط', label: 'ط' },
  { value: 'ف', label: 'ف' },
  { value: 'ق', label: 'ق' },
  { value: 'ک', label: 'ک' },
  { value: 'گ', label: 'گ' },
  { value: 'ل', label: 'ل' },
  { value: 'م', label: 'م' },
  { value: 'ن', label: 'ن' },
  { value: 'و', label: 'و' },
  { value: 'ه', label: 'هـ' },
  { value: 'ی', label: 'ی' },
  { value: 'ا', label: 'الف' },
];

export interface PlateParts {
  part1: string; // 2 digits (left)
  letter: string; // Persian letter
  part2: string; // 3 digits (middle)
  iran: string; // 2 digits (right - Iran code)
}

function normalizePlateLetter(raw: string): string {
  const cleaned = raw.replace(/ـ/g, '').trim();
  if (cleaned === 'الف') return 'ا';
  return cleaned;
}

export function parseIranianPlate(plateNumber: string): PlateParts {
  if (!plateNumber || !plateNumber.trim()) {
    return { part1: '', letter: 'ع', part2: '', iran: '' };
  }

  const ascii = toAsciiDigits(plateNumber).trim();
  const segments = ascii.split('ایران').map((s) => s.trim());

  let mainSegment = ascii;
  let iranSegment = '';

  if (segments.length >= 2) {
    if (/^\d{1,2}$/.test(segments[0]) && segments[1].length > 2) {
      iranSegment = segments[0];
      mainSegment = segments[1];
    } else {
      mainSegment = segments[0];
      iranSegment = segments[1];
    }
  }

  const iranMatch = iranSegment.match(/(\d{1,2})/);
  const iran = iranMatch ? iranMatch[1].slice(0, 2) : '';

  const mainMatch = mainSegment.match(/(\d{1,2})\s*([^\d\s]+)\s*(\d{1,3})/);
  if (mainMatch) {
    return {
      part1: mainMatch[1].slice(0, 2),
      letter: normalizePlateLetter(mainMatch[2]) || 'ع',
      part2: mainMatch[3].slice(0, 3),
      iran,
    };
  }

  // Fallback if only digits/letters exist without standard spacing
  const digits = mainSegment.replace(/\D/g, '');
  const letterMatch = mainSegment.match(/[آ-ی]+/);
  return {
    part1: digits.slice(0, 2),
    letter: letterMatch ? normalizePlateLetter(letterMatch[0]) : 'ع',
    part2: digits.slice(2, 5),
    iran: iran || digits.slice(5, 7),
  };
}

export function combineIranianPlate(parts: PlateParts): string {
  const p1 = toAsciiDigits(parts.part1).replace(/\D/g, '').slice(0, 2);
  const p2 = toAsciiDigits(parts.part2).replace(/\D/g, '').slice(0, 3);
  const ir = toAsciiDigits(parts.iran).replace(/\D/g, '').slice(0, 2);
  const letter = normalizePlateLetter(parts.letter) || 'ع';

  if (!p1 && !p2 && !ir) return '';

  const left = [toPersianDigits(p1), letter, toPersianDigits(p2)].filter(Boolean).join(' ');
  if (!ir) return left;
  return `${left} ایران ${toPersianDigits(ir)}`.trim();
}

export function isIranianPlateEmpty(parts: PlateParts): boolean {
  return !parts.part1 && !parts.part2 && !parts.iran;
}

export function isIranianPlateComplete(parts: PlateParts): boolean {
  const p1 = toAsciiDigits(parts.part1).replace(/\D/g, '');
  const p2 = toAsciiDigits(parts.part2).replace(/\D/g, '');
  const ir = toAsciiDigits(parts.iran).replace(/\D/g, '');
  return p1.length === 2 && Boolean(parts.letter) && p2.length === 3 && ir.length === 2;
}

export function splitPlateNumber(plateNumber: string): { plate: string; iran: string } {
  const parsed = parseIranianPlate(plateNumber);
  const plate = [toPersianDigits(parsed.part1), parsed.letter, toPersianDigits(parsed.part2)]
    .filter(Boolean)
    .join(' ');
  return { plate, iran: toPersianDigits(parsed.iran) };
}

export function combinePlateNumber(plate: string, iran: string): string {
  const cleanPlate = plate.trim();
  const cleanIran = iran.trim();
  if (!cleanPlate && !cleanIran) return '';
  if (!cleanIran) return cleanPlate;
  return `${cleanPlate} ایران ${cleanIran}`;
}

export function formatInsuranceLabel(insuranceName?: string): string {
  const clean = (insuranceName || '').trim() || 'بیمه ایران';
  if (clean.startsWith('تحت پوشش')) return clean;
  return `تحت پوشش ${clean}`;
}

