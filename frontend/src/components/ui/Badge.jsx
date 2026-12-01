const TONES = {
  forest: 'bg-[#164E3B]/10 text-[#164E3B] border-[#164E3B]/15',
  amber: 'bg-[#F59E0B]/15 text-[#92400E] border-[#F59E0B]/25',
  neutral: 'bg-[#F1F3EE] text-[#49544D] border-[#E1E5DD]',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  blue: 'bg-sky-50 text-sky-700 border-sky-200',
};

export default function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        TONES[tone] || TONES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
