import {
  ArrowUpDown,
  Calendar,
  CreditCard,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { EVENT_CATEGORIES } from '../../utils/constants';

/**
 * Search, category pill bar, date horizon, and pricing filters for Explore Events.
 */
export default function EventFilterBar({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  dateFilter,
  onDateFilterChange,
  feeType,
  onFeeTypeChange,
  sortBy,
  onSortByChange,
  viewMode,
  onViewModeChange,
  totalCount = 0,
  categoryCounts = {},
  onResetFilters,
  onOpenMobileFilters,
}) {
  const hasActiveFilters =
    Boolean(search.trim()) ||
    category !== 'all' ||
    dateFilter !== 'all' ||
    feeType !== 'all';

  return (
    <section className="relative overflow-hidden rounded-2xl bg-surface-container-low p-space-lg md:p-space-xl shadow-level-1 mb-space-lg">
      <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-gradient-to-br from-primary-fixed/40 to-secondary-fixed/20 blur-3xl pointer-events-none" />
      <div className="absolute -left-12 -bottom-12 w-64 h-64 rounded-full bg-tertiary-fixed/30 blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col gap-space-md">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
          <div>
            <p className="font-label-sm text-label-sm text-primary uppercase tracking-wider mb-1">
              Campus Engagement Gateway
            </p>
            <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
              Explore Campus Events
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl mt-1">
              Discover hackathons, technical workshops, cultural fests, and athletic
              tournaments approved across campus.
            </p>
          </div>

          <div className="inline-flex items-center gap-space-sm bg-surface-container-lowest px-space-md py-space-sm rounded-xl shadow-level-1 self-start lg:self-auto shrink-0">
            <span className="font-headline-sm text-headline-sm text-primary tabular-nums">
              {totalCount}
            </span>
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              Published Listings
            </span>
          </div>
        </div>

        <div className="relative flex items-center w-full bg-surface-container-lowest rounded-xl shadow-level-1 px-space-md h-12 border border-slate-200/80 focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-container/15 transition-all">
          <Search className="w-5 h-5 text-outline mr-space-sm shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search events by title, club, or venue"
            placeholder="Search by event title, organizer, or venue..."
            className="w-full bg-transparent font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="p-1 rounded-md text-outline hover:text-on-surface transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar pt-1">
          <button
            type="button"
            onClick={() => onCategoryChange('all')}
            className={`flex items-center gap-2 px-space-md py-1.5 rounded-full font-label-md text-label-md transition-all shrink-0 ${
              category === 'all'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'bg-surface-container-lowest text-on-surface-variant shadow-sm hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            <span>All Events</span>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                category === 'all'
                  ? 'bg-on-primary/20 text-on-primary'
                  : 'bg-surface-container-high text-on-surface-variant'
              }`}
            >
              {categoryCounts.all ?? totalCount}
            </span>
          </button>

          {EVENT_CATEGORIES.map((cat) => {
            const isSelected = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`flex items-center gap-2 px-space-md py-1.5 rounded-full font-label-md text-label-md transition-all shrink-0 ${
                  isSelected
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-lowest text-on-surface-variant shadow-sm hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                <span>{cat}</span>
                {typeof categoryCounts[cat] === 'number' && (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                      isSelected
                        ? 'bg-on-primary/20 text-on-primary'
                        : 'bg-surface-container-high text-on-surface-variant'
                    }`}
                  >
                    {categoryCounts[cat]}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-space-sm pt-1">
          <div className="flex flex-wrap items-center gap-space-sm">
            <div className="inline-flex items-center bg-surface-container-lowest rounded-lg border border-slate-200 px-space-sm h-9">
              <Calendar className="w-4 h-4 text-outline mr-1.5 shrink-0" aria-hidden="true" />
              <select
                value={dateFilter}
                onChange={(e) => onDateFilterChange(e.target.value)}
                aria-label="Filter by date"
                className="bg-transparent font-label-sm text-label-sm text-on-surface focus:outline-none cursor-pointer pr-2"
              >
                <option value="all">All Upcoming Dates</option>
                <option value="today">Today</option>
                <option value="week">Next 7 Days</option>
                <option value="month">This Month</option>
              </select>
            </div>

            <div className="inline-flex items-center bg-surface-container-lowest rounded-lg border border-slate-200 px-space-sm h-9">
              <CreditCard className="w-4 h-4 text-outline mr-1.5 shrink-0" aria-hidden="true" />
              <select
                value={feeType}
                onChange={(e) => onFeeTypeChange(e.target.value)}
                aria-label="Filter by entry fee"
                className="bg-transparent font-label-sm text-label-sm text-on-surface focus:outline-none cursor-pointer pr-2"
              >
                <option value="all">All Access (Free &amp; Paid)</option>
                <option value="free">Free Only</option>
                <option value="paid">Paid Events</option>
              </select>
            </div>

            <div className="inline-flex items-center bg-surface-container-lowest rounded-lg border border-slate-200 px-space-sm h-9">
              <ArrowUpDown className="w-4 h-4 text-outline mr-1.5 shrink-0" aria-hidden="true" />
              <select
                value={sortBy}
                onChange={(e) => onSortByChange(e.target.value)}
                aria-label="Sort events"
                className="bg-transparent font-label-sm text-label-sm text-on-surface focus:outline-none cursor-pointer pr-2"
              >
                <option value="soonest">Sort: Upcoming Soonest</option>
                <option value="popular">Sort: Most Popular</option>
                <option value="price-low">Sort: Fee Low to High</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenMobileFilters && (
              <button
                type="button"
                onClick={onOpenMobileFilters}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-surface-container-lowest border border-slate-200 text-on-surface font-label-sm text-label-sm"
              >
                <SlidersHorizontal className="w-4 h-4 text-primary" />
                <span>Refine</span>
              </button>
            )}

            <div className="hidden sm:flex items-center bg-surface-container-lowest border border-slate-200 p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => onViewModeChange('grid')}
                aria-label="Grid view"
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-primary-container text-on-primary'
                    : 'text-outline hover:text-on-surface'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('list')}
                aria-label="List view"
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'list'
                    ? 'bg-primary-container text-on-primary'
                    : 'text-outline hover:text-on-surface'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="font-label-sm text-label-sm text-outline">
              Applied filters:
            </span>
            {search.trim() && (
              <span className="inline-flex items-center gap-1 bg-surface-container-lowest text-on-surface px-2.5 py-1 rounded-full text-xs font-medium shadow-sm">
                <span>Search: &ldquo;{search.trim()}&rdquo;</span>
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search filter"
                  className="text-outline hover:text-error"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
            {category !== 'all' && (
              <span className="inline-flex items-center gap-1 bg-surface-container-lowest text-on-surface px-2.5 py-1 rounded-full text-xs font-medium shadow-sm">
                <span>Category: {category}</span>
                <button
                  type="button"
                  onClick={() => onCategoryChange('all')}
                  aria-label="Clear category filter"
                  className="text-outline hover:text-error"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
            {dateFilter !== 'all' && (
              <span className="inline-flex items-center gap-1 bg-surface-container-lowest text-on-surface px-2.5 py-1 rounded-full text-xs font-medium shadow-sm">
                <span>Date: {dateFilter}</span>
                <button
                  type="button"
                  onClick={() => onDateFilterChange('all')}
                  aria-label="Clear date filter"
                  className="text-outline hover:text-error"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
            {feeType !== 'all' && (
              <span className="inline-flex items-center gap-1 bg-surface-container-lowest text-on-surface px-2.5 py-1 rounded-full text-xs font-medium shadow-sm">
                <span>Entry: {feeType}</span>
                <button
                  type="button"
                  onClick={() => onFeeTypeChange('all')}
                  aria-label="Clear fee filter"
                  className="text-outline hover:text-error"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={onResetFilters}
              className="font-label-sm text-label-sm text-primary hover:underline font-semibold ml-1"
            >
              Clear all
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
