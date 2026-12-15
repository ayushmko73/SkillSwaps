import { useMemo, useState } from 'react';
import { Calendar, Search, Star, X } from 'lucide-react';
import { getInitials } from '../lib/format';
import type { Booking, Offer } from '../types/skillswap';
import { CreditCoinIcon } from './CreditCoinIcon';
import {
  QUICK_SKILL_FILTERS,
  SkillIcon,
  type QuickSkillKey,
} from './SkillIconMapper';

interface MarketplaceViewProps {
  offers: Offer[];
  bookings: Booking[];
  currentMemberId: string;
  onSelectOffer: (offer: Offer) => void;
}

type SortOption = 'rating_desc' | 'cost_asc' | 'cost_desc' | 'slots_desc';

export function MarketplaceView({
  offers,
  bookings,
  currentMemberId,
  onSelectOffer,
}: MarketplaceViewProps) {
  const [search, setSearch] = useState('');
  const [quickSkill, setQuickSkill] = useState<QuickSkillKey | null>(null);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');
  const [durationFilter, setDurationFilter] = useState<'All' | '30' | '60'>('All');
  const [sortBy, setSortBy] = useState<SortOption>('rating_desc');

  const categories = useMemo(() => {
    const set = new Set(offers.map((o) => o.category));
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [offers]);

  // Compact recommendations based on previously booked categories
  const recommendedOffers = useMemo(() => {
    const myBookings = bookings.filter((b) => b.learner_id === currentMemberId);
    if (myBookings.length === 0) return [];

    const preferredCategories = new Set(
      myBookings
        .map((b) => b.offer?.category)
        .filter((cat): cat is string => Boolean(cat)),
    );
    const bookedOfferIds = new Set(
      myBookings.filter((b) => b.status === 'Booked').map((b) => b.offer_id),
    );

    return offers
      .filter(
        (o) =>
          o.mentor_id !== currentMemberId &&
          o.open_slots_count > 0 &&
          preferredCategories.has(o.category) &&
          !bookedOfferIds.has(o.id),
      )
      .slice(0, 3);
  }, [offers, bookings, currentMemberId]);

  const filteredOffers = useMemo(() => {
    const query = search.trim().toLowerCase();
    const activeQuickMeta = quickSkill
      ? QUICK_SKILL_FILTERS.find((q) => q.key === quickSkill)
      : undefined;

    const list = offers.filter((offer) => {
      if (categoryFilter !== 'All' && offer.category !== categoryFilter) {
        return false;
      }
      if (levelFilter !== 'All' && offer.level !== levelFilter) {
        return false;
      }
      if (durationFilter !== 'All' && String(offer.duration_minutes) !== durationFilter) {
        return false;
      }
      if (activeQuickMeta) {
        const hay = `${offer.title} ${offer.category} ${offer.description}`.toLowerCase();
        if (!activeQuickMeta.matchTerms.some((term) => hay.includes(term))) {
          return false;
        }
      }
      if (query) {
        const titleMatch = offer.title.toLowerCase().includes(query);
        const mentorMatch = (offer.mentor?.name ?? '').toLowerCase().includes(query);
        const catMatch = offer.category.toLowerCase().includes(query);
        const descMatch = offer.description.toLowerCase().includes(query);
        if (!titleMatch && !mentorMatch && !catMatch && !descMatch) {
          return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'cost_asc':
          return a.credit_cost - b.credit_cost || b.rating_avg - a.rating_avg;
        case 'cost_desc':
          return b.credit_cost - a.credit_cost || b.rating_avg - a.rating_avg;
        case 'slots_desc':
          return b.open_slots_count - a.open_slots_count || b.rating_avg - a.rating_avg;
        case 'rating_desc':
        default:
          return (
            b.rating_avg - a.rating_avg ||
            b.rating_count - a.rating_count ||
            b.open_slots_count - a.open_slots_count
          );
      }
    });
  }, [offers, search, quickSkill, categoryFilter, levelFilter, durationFilter, sortBy]);

  const hasActiveFilters =
    search.trim() !== '' ||
    quickSkill !== null ||
    categoryFilter !== 'All' ||
    levelFilter !== 'All' ||
    durationFilter !== 'All';

  const resetAllFilters = () => {
    setSearch('');
    setQuickSkill(null);
    setCategoryFilter('All');
    setLevelFilter('All');
    setDurationFilter('All');
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Quick-Filter Skill Chips (horizontal scroll on mobile, wrap on tablet/desktop) */}
      <section aria-label="Skill quick filters">
        <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0">
          {QUICK_SKILL_FILTERS.map((item) => {
            const isActive = quickSkill === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setQuickSkill(isActive ? null : item.key)}
                className={`group inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-blue-500 bg-blue-600/15 text-blue-700 dark:border-blue-400 dark:bg-blue-500/20 dark:text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#131C31] dark:text-slate-200 dark:hover:border-slate-700'
                }`}
              >
                <SkillIcon skillKey={item.key} size="sm" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact Recommendations Strip */}
      {recommendedOffers.length > 0 && !hasActiveFilters && (
        <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0">
          <span className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
            Suggested:
          </span>
          {recommendedOffers.map((offer) => (
            <button
              key={`rec-${offer.id}`}
              type="button"
              onClick={() => onSelectOffer(offer)}
              className="group inline-flex shrink-0 items-center gap-2 rounded-lg border border-blue-200 bg-blue-50/60 px-2.5 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-blue-400 dark:border-blue-500/30 dark:bg-[#16223B] dark:text-slate-100"
            >
              <SkillIcon title={offer.title} category={offer.category} size="sm" />
              <span className="max-w-[180px] truncate">{offer.title}</span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-blue-600 dark:text-blue-400 tabular-nums">
                {offer.credit_cost}
                <CreditCoinIcon className="h-3.5 w-3.5" />
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Compact Filter Bar */}
      <section aria-labelledby="marketplace-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2
              id="marketplace-heading"
              className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-white sm:text-xl"
            >
              Skill Marketplace
            </h2>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              ({filteredOffers.length}/{offers.length})
            </span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>

        {/* Mobile: 2-col stacked | Tablet: 2-col + balanced row | Desktop: single row */}
        <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#131C31] md:grid-cols-6 lg:grid-cols-12">
          <div className="col-span-2 md:col-span-2 lg:col-span-4">
            <label htmlFor="marketplace-search" className="sr-only">
              Search title, mentor, or skill
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="marketplace-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, mentor, or skill..."
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:text-black focus:outline-none dark:border-slate-700/80 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:text-black sm:text-sm"
              />
            </div>
          </div>

          <div className="md:col-span-1 lg:col-span-2">
            <label htmlFor="marketplace-category" className="sr-only">
              Category
            </label>
            <select
              id="marketplace-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700/80 dark:bg-[#0B1120] dark:text-slate-100 sm:text-sm"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1 lg:col-span-2">
            <label htmlFor="marketplace-level" className="sr-only">
              Level
            </label>
            <select
              id="marketplace-level"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700/80 dark:bg-[#0B1120] dark:text-slate-100 sm:text-sm"
            >
              <option value="All">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div className="md:col-span-1 lg:col-span-2">
            <label htmlFor="marketplace-duration" className="sr-only">
              Duration
            </label>
            <select
              id="marketplace-duration"
              value={durationFilter}
              onChange={(e) => setDurationFilter(e.target.value as 'All' | '30' | '60')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700/80 dark:bg-[#0B1120] dark:text-slate-100 sm:text-sm"
            >
              <option value="All">30 / 60 min</option>
              <option value="30">30 min</option>
              <option value="60">60 min</option>
            </select>
          </div>

          <div className="md:col-span-1 lg:col-span-2">
            <label htmlFor="marketplace-sort" className="sr-only">
              Sort by
            </label>
            <select
              id="marketplace-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700/80 dark:bg-[#0B1120] dark:text-slate-100 sm:text-sm"
            >
              <option value="rating_desc">Highest Rated</option>
              <option value="cost_asc">Cost: Low–High</option>
              <option value="cost_desc">Cost: High–Low</option>
              <option value="slots_desc">Most Slots</option>
            </select>
          </div>
        </div>

        {/* Offers Grid: 1 col Mobile | 2 cols Tablet | 3 cols Desktop */}
        {filteredOffers.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-10 text-center dark:border-slate-800 dark:bg-[#131C31]">
            <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
              No skill offers match your filters
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-3 h-9 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3 lg:gap-4">
            {filteredOffers.map((offer) => {
              const isOwnOffer = offer.mentor_id === currentMemberId;
              const isFullyBooked = offer.open_slots_count === 0;
              const disabled = isOwnOffer || isFullyBooked;

              return (
                <article
                  key={offer.id}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300 dark:border-slate-800/90 dark:bg-[#131C31] dark:hover:border-slate-700 md:p-4"
                >
                  <div className="space-y-2.5">
                    {/* Title, Duration/Level/Rating, Icon */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-semibold leading-snug text-slate-900 dark:text-white sm:text-base">
                          {offer.title}
                        </h3>
                        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{offer.level}</span>
                          <span aria-hidden="true">·</span>
                          <span>{offer.duration_minutes}m</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                            {offer.rating_count > 0
                              ? `${offer.rating_avg.toFixed(1)} (${offer.rating_count})`
                              : 'New'}
                          </span>
                        </p>
                      </div>
                      <SkillIcon title={offer.title} category={offer.category} />
                    </div>

                    {/* Mentor */}
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                        style={{ backgroundColor: offer.mentor?.avatar_color ?? '#2563EB' }}
                      >
                        {getInitials(offer.mentor?.name ?? 'M')}
                      </span>
                      <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-300 sm:text-sm">
                        {offer.mentor?.name ?? 'Unknown Mentor'}
                      </span>
                    </div>
                  </div>

                  {/* Footer: Slots, Credits, 1 Primary Action */}
                  <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800/80">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
                          isFullyBooked
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        {isFullyBooked
                          ? 'Full'
                          : `${offer.open_slots_count} slot${offer.open_slots_count === 1 ? '' : 's'}`}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-900 dark:text-white tabular-nums sm:text-sm">
                        {offer.credit_cost}
                        <CreditCoinIcon className="h-4 w-4" />
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onSelectOffer(offer)}
                      className={`h-9 shrink-0 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                        isOwnOffer
                          ? 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-400'
                          : isFullyBooked
                            ? 'cursor-not-allowed border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400'
                            : 'bg-blue-600 text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-blue-500'
                      }`}
                    >
                      {isOwnOffer
                        ? 'Your Offer'
                        : isFullyBooked
                          ? 'Fully Booked'
                          : 'Pick Slot'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
