import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Search, ArrowRight } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { POPULAR_DESTINATIONS } from '../assets/destinations';
import { formatCurrency } from '../utils/formatters';

export default function ExplorePage() {
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('All');
  const navigate = useNavigate();

  const tags = ['All', ...Array.from(new Set(POPULAR_DESTINATIONS.map((d) => d.tag)))];

  const items = POPULAR_DESTINATIONS.filter((d) => {
    const matchesTag = tag === 'All' || d.tag === tag;
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.country.toLowerCase().includes(q) ||
      d.description.toLowerCase().includes(q);
    return matchesTag && matchesQ;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2420]">
            Explore Destinations
          </h1>
          <p className="text-sm text-[#5A655E] mt-1">
            Discover group-ready destinations and launch a shared trip in one click.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-[#5A655E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search destination or country..."
            className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#DCE2D8] bg-white text-sm focus:outline-none focus:border-[#164E3B]"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTag(t)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              tag === t
                ? 'bg-[#164E3B] text-white border-[#164E3B]'
                : 'bg-white text-[#49544D] border-[#E5E9E2] hover:bg-[#F8F9F5]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((dest) => (
          <Card key={dest.id} padding="p-0" hover className="overflow-hidden flex flex-col">
            <div className="relative h-52 overflow-hidden">
              <img
                src={dest.image}
                alt={dest.name}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-white/90 text-xs font-semibold text-[#164E3B]">
                {dest.tag}
              </span>
              <div className="absolute bottom-3.5 left-4 right-4 text-white">
                <p className="text-xs text-white/85 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#F59E0B]" />
                  {dest.country} • {dest.days}
                </p>
                <h2 className="font-display text-xl font-bold">{dest.name}</h2>
              </div>
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <p className="text-sm text-[#5A655E] leading-relaxed">{dest.description}</p>
              <div className="pt-3 border-t border-[#E5E9E2] flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#5A655E] block">
                    Avg. per person
                  </span>
                  <span className="font-display font-bold text-[#1D2420]">
                    {formatCurrency(dest.avgBudget)}
                  </span>
                </div>
                <Button
                  size="sm"
                  onClick={() =>
                    navigate(
                      `/trips?create=1&destination=${encodeURIComponent(`${dest.name}, ${dest.country}`)}`
                    )
                  }
                >
                  Create Trip
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
