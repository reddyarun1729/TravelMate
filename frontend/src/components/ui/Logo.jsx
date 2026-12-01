import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Logo({ to = '/', light = false, showTagline = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div
        className={`${iconSize} rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105 shadow-sm ${
          light
            ? 'bg-white/15 text-white border border-white/25 backdrop-blur-sm'
            : 'bg-[#164E3B] text-white'
        }`}
      >
        <Compass className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={2.2} />
      </div>
      <div className="flex flex-col">
        <span
          className={`font-display font-bold tracking-tight leading-none ${textSize} ${
            light ? 'text-white' : 'text-[#1D2420]'
          }`}
        >
          Travel<span className={light ? 'text-[#F59E0B]' : 'text-[#164E3B]'}>Mate</span>
        </span>
        {showTagline && (
          <span
            className={`text-[11px] font-medium tracking-wide mt-0.5 ${
              light ? 'text-white/75' : 'text-[#5A655E]'
            }`}
          >
            Plan Together. Travel Together.
          </span>
        )}
      </div>
    </Link>
  );
}
