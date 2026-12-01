import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  MapPin,
  CalendarDays,
  Wallet,
  Vote,
  Users,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Star,
  ShieldCheck,
  Compass,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Logo from '../components/ui/Logo';
import { HERO_IMAGE, POPULAR_DESTINATIONS } from '../assets/destinations';
import { formatCurrency } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Create a shared trip space',
    description:
      'Pick a destination, set dates and group budget, then invite friends via email or a one-click invite link.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Vote & build the itinerary',
    description:
      'Run quick group polls for stays and dates, then organize every day with timed stops and locations.',
    icon: CalendarDays,
  },
  {
    step: '03',
    title: 'Split costs without awkward math',
    description:
      'Log meals, cabs, and villas in seconds. TravelMate calculates exact balances and minimum settlements.',
    icon: Wallet,
  },
];

const KEY_FEATURES = [
  {
    title: 'Day-Wise Timeline Planner',
    description:
      'Map out morning treks, lunch spots, and evening check-ins in a clean shared timeline everyone can edit.',
    icon: CalendarDays,
    accent: 'bg-[#164E3B]/10 text-[#164E3B]',
  },
  {
    title: 'Smart Expense Splitter',
    description:
      'Support equal, custom, or selected-member splits with instant settlement paths that minimize transfers.',
    icon: Wallet,
    accent: 'bg-[#F59E0B]/15 text-[#B45309]',
  },
  {
    title: 'Democratic Group Polls',
    description:
      'Stop scrolling 400 chat messages. Let your crew vote on destinations, hotels, and travel dates in one place.',
    icon: Vote,
    accent: 'bg-[#164E3B]/10 text-[#164E3B]',
  },
  {
    title: 'Role-Based Collaboration',
    description:
      'Assign Trip Owners, Admins, and Members so planning stays organized and budgets remain protected.',
    icon: Users,
    accent: 'bg-[#F59E0B]/15 text-[#B45309]',
  },
  {
    title: 'Real-Time Activity Alerts',
    description:
      'Stay in sync whenever a friend joins, adds a villa booking, updates Day 2 plans, or closes a poll.',
    icon: Sparkles,
    accent: 'bg-[#164E3B]/10 text-[#164E3B]',
  },
  {
    title: 'Private & Secure by Design',
    description:
      'Backed by Supabase Auth and PostgreSQL Row Level Security so only invited trip members see your plans.',
    icon: ShieldCheck,
    accent: 'bg-[#F59E0B]/15 text-[#B45309]',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'We planned an 8-person Coorg and Gokarna road trip without a single spreadsheet. Settling ₹48,000 across six people took three transfers.',
    author: 'Aarav Mehta',
    role: 'Product Designer • Bengaluru',
    trip: 'Coorg Road Trip (8 friends)',
  },
  {
    quote:
      'Our Kyoto itinerary stayed effortless from Shibuya breakfast spots to Ryokan check-ins. Everyone always knew what was next.',
    author: 'Elena Rostova',
    role: 'Architect • Berlin',
    trip: 'Japan Autumn Loop (5 friends)',
  },
  {
    quote:
      'Group polls saved our Italy summer trip. Instead of arguing in group chat for weeks, we picked our Positano villa in ten minutes.',
    author: 'Maya Lin',
    role: 'Operations Lead • Singapore',
    trip: 'Amalfi Coast (6 friends)',
  },
];

export default function LandingPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();

  const filteredDestinations = POPULAR_DESTINATIONS.filter((d) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      d.name.toLowerCase().includes(q) ||
      d.country.toLowerCase().includes(q) ||
      d.tag.toLowerCase().includes(q)
    );
  });

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const el = document.getElementById('explore');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePlanDestination = (destName) => {
    const target = `/trips?create=1&destination=${encodeURIComponent(destName)}`;
    if (user) {
      navigate(target);
    } else {
      navigate(`/register?next=${encodeURIComponent(target)}`);
    }
  };

  return (
    <div id="home" className="overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative pt-6 pb-16 sm:pt-10 sm:pb-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="relative rounded-[2rem] overflow-hidden shadow-2xl min-h-[560px] sm:min-h-[620px] flex items-center">
            <img
              src={HERO_IMAGE}
              alt="Scenic mountain lake destination at golden hour"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0F3729]/90 via-[#164E3B]/70 to-[#164E3B]/35" />

            <div className="relative z-10 w-full px-6 py-12 sm:px-12 lg:px-16 max-w-3xl">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-semibold tracking-wide mb-6">
                  <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                  Plan Together. Travel Together.
                </span>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-white leading-[1.08] tracking-tight">
                  Your Next Adventure Starts Together.
                </h1>

                <p className="mt-5 text-base sm:text-lg text-white/90 max-w-xl leading-relaxed">
                  Plan trips, split expenses and create unforgettable memories with your favourite
                  people.
                </p>

                {/* Destination Search Bar */}
                <form
                  onSubmit={handleSearchSubmit}
                  className="mt-8 bg-white p-2 rounded-2xl shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-2xl"
                >
                  <div className="flex items-center gap-3 flex-1 px-3 py-1.5">
                    <Search className="h-5 w-5 text-[#164E3B] shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Where is your crew headed? (e.g., Kyoto, Coorg, Bali)"
                      aria-label="Search destinations"
                      className="w-full text-sm text-[#1D2420] placeholder:text-[#7A857E] focus:outline-none bg-transparent"
                    />
                  </div>
                  <Button type="submit" size="md" className="shrink-0">
                    Search Destinations
                  </Button>
                </form>

                {/* Primary Hero CTAs */}
                <div className="mt-6 flex flex-wrap items-center gap-3.5">
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => navigate(user ? '/trips?create=1' : '/register')}
                  >
                    Create Trip
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      if (user) navigate('/explore');
                      else document.getElementById('explore')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="h-12 px-6 rounded-2xl bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-sm text-base font-medium transition-all cursor-pointer"
                  >
                    Explore Trips
                  </button>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-white/85">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#F59E0B]" />
                    Collaborative itineraries
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#F59E0B]" />
                    Zero-friction expense splitting
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#F59E0B]" />
                    Built-in group polls
                  </span>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Destinations */}
      <section id="explore" className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#164E3B]">
                Curated Escapes
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1D2420] mt-2">
                Popular Group Destinations
              </h2>
              <p className="text-[#5A655E] mt-2 max-w-xl">
                Hand-picked routes built for squads—complete with realistic per-person budgets and
                multi-day pacing.
              </p>
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-sm font-medium text-[#164E3B] hover:underline self-start sm:self-auto cursor-pointer"
              >
                Clear filter ({filteredDestinations.length} shown)
              </button>
            )}
          </div>

          {filteredDestinations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5E9E2] p-10 text-center">
              <p className="font-display font-semibold text-lg text-[#1D2420]">
                No destinations match &ldquo;{searchQuery}&rdquo;
              </p>
              <p className="text-sm text-[#5A655E] mt-1">
                You can still start a custom trip to any destination on Earth.
              </p>
              <Button
                className="mt-4"
                onClick={() => handlePlanDestination(searchQuery)}
              >
                Create Trip to {searchQuery}
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDestinations.map((dest, idx) => (
                <motion.article
                  key={dest.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  className="group bg-white rounded-3xl border border-[#E5E9E2] overflow-hidden shadow-soft hover:shadow-card-hover transition-all duration-300 flex flex-col"
                >
                  <div className="relative h-60 overflow-hidden">
                    <img
                      src={dest.image}
                      alt={`${dest.name}, ${dest.country}`}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                    <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm text-xs font-semibold text-[#164E3B]">
                      {dest.tag}
                    </span>
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                      <div>
                        <p className="text-xs font-medium text-white/85 flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#F59E0B]" />
                          {dest.country}
                        </p>
                        <h3 className="font-display text-xl font-bold mt-0.5">{dest.name}</h3>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-black/40 backdrop-blur-sm text-xs font-medium">
                        {dest.days}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <p className="text-sm text-[#5A655E] leading-relaxed">{dest.description}</p>
                    <div className="mt-5 pt-4 border-t border-[#E5E9E2] flex items-center justify-between">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-[#5A655E] block">
                          Est. per person
                        </span>
                        <span className="font-display font-bold text-[#1D2420]">
                          {formatCurrency(dest.avgBudget)}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handlePlanDestination(`${dest.name}, ${dest.country}`)}
                      >
                        Plan Here
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How TravelMate Works */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white border-y border-[#E5E9E2]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-[#F59E0B]">
              Effortless Workflow
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1D2420] mt-2">
              How TravelMate Works
            </h2>
            <p className="text-[#5A655E] mt-3">
              From the first &ldquo;we should go somewhere&rdquo; text to settling the final cab
              fare back home.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative p-7 rounded-3xl bg-[#F8F9F5] border border-[#E5E9E2] flex flex-col"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className="h-12 w-12 rounded-2xl bg-[#164E3B] text-white flex items-center justify-center shadow-sm">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="font-display text-3xl font-extrabold text-[#164E3B]/15">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#1D2420]">{item.title}</h3>
                  <p className="text-sm text-[#5A655E] mt-2.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section id="features" className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-[#164E3B]">
              Built for Real Groups
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1D2420] mt-2">
              Everything your travel crew needs under one roof
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {KEY_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="bg-white rounded-3xl p-7 border border-[#E5E9E2] shadow-soft hover:shadow-card-hover transition-all duration-300"
                >
                  <div
                    className={`h-12 w-12 rounded-2xl flex items-center justify-center mb-5 ${feat.accent}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#1D2420]">{feat.title}</h3>
                  <p className="text-sm text-[#5A655E] mt-2 leading-relaxed">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials & About */}
      <section id="about" className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#164E3B] text-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#F59E0B]">
                Trusted by Traveling Crews
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2">
                Loved by friends who actually make it out of the group chat
              </h2>
            </div>
            <p className="text-white/80 max-w-md text-sm leading-relaxed">
              TravelMate combines collaborative planning with transparent group finance so everyone
              focuses on the journey, not the spreadsheets.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.author}
                className="rounded-3xl bg-white/10 backdrop-blur-sm border border-white/15 p-7 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#F59E0B] mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm sm:text-base text-white/95 leading-relaxed">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-white/15">
                  <p className="font-display font-bold text-sm">{t.author}</p>
                  <p className="text-xs text-white/75">{t.role}</p>
                  <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-medium text-[#F59E0B]">
                    {t.trip}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* CTA Banner */}
          <div className="mt-14 rounded-3xl bg-[#0F3729] border border-white/15 p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold">
                Ready to plan your next getaway?
              </h3>
              <p className="text-white/80 mt-1.5 text-sm sm:text-base">
                Create your free TravelMate workspace in under a minute.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                size="lg"
                onClick={() => navigate(user ? '/dashboard' : '/register')}
              >
                {user ? 'Open Dashboard' : 'Get Started Free'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-[#E5E9E2] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <Logo showTagline />
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#5A655E]">
            <a href="#home" className="hover:text-[#164E3B]">
              Home
            </a>
            <a href="#explore" className="hover:text-[#164E3B]">
              Explore
            </a>
            <a href="#features" className="hover:text-[#164E3B]">
              Features
            </a>
            <Link to="/login" className="hover:text-[#164E3B]">
              Login
            </Link>
            <Link to="/register" className="hover:text-[#164E3B]">
              Create Account
            </Link>
          </div>
          <p className="text-xs text-[#5A655E]">
            © {new Date().getFullYear()} TravelMate. Plan Together. Travel Together.
          </p>
        </div>
      </footer>
    </div>
  );
}
