import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarX2, Filter, ShieldCheck, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import AlertBanner from '../../components/common/AlertBanner';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/Loader';
import Pagination from '../../components/common/Pagination';
import EventCard from '../../components/events/EventCard';
import EventFilterBar from '../../components/events/EventFilterBar';
import { SAMPLE_EVENTS } from '../../data/mockEvents';
import eventService from '../../services/eventService';
import { EVENT_CATEGORIES } from '../../utils/constants';

const PAGE_SIZE = 6;

function matchesDateHorizon(eventDateValue, filter) {
  if (filter === 'all') return true;
  const eventDate = new Date(eventDateValue);
  if (Number.isNaN(eventDate.getTime())) return true;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = (eventDate - startOfToday) / (1000 * 60 * 60 * 24);

  if (filter === 'today') return diffDays >= 0 && diffDays < 1;
  if (filter === 'week') return diffDays >= 0 && diffDays <= 7;
  if (filter === 'month') return diffDays >= 0 && diffDays <= 31;
  return true;
}

/**
 * Centralized Event Discovery page matching Stitch explore_events_campusconnect.
 */
export default function ExploreEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [category, setCategory] = useState(() => searchParams.get('category') || 'all');
  const [dateFilter, setDateFilter] = useState(() => searchParams.get('date') || 'all');
  const [feeType, setFeeType] = useState(() => searchParams.get('fee') || 'all');
  const [sortBy, setSortBy] = useState(() => searchParams.get('sort') || 'soonest');
  const [currentPage, setCurrentPage] = useState(() =>
    Math.max(1, Number(searchParams.get('page')) || 1)
  );
  const [viewMode, setViewMode] = useState('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [events, setEvents] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [settledKey, setSettledKey] = useState('');
  const [previewMode, setPreviewMode] = useState(false);

  const queryKey = JSON.stringify({
    search,
    category,
    dateFilter,
    feeType,
    sortBy,
    currentPage,
  });
  const loading = settledKey !== queryKey;

  const syncUrlParams = useCallback(
    (next) => {
      const params = new URLSearchParams();
      if (next.search?.trim()) params.set('search', next.search.trim());
      if (next.category && next.category !== 'all') params.set('category', next.category);
      if (next.dateFilter && next.dateFilter !== 'all') params.set('date', next.dateFilter);
      if (next.feeType && next.feeType !== 'all') params.set('fee', next.feeType);
      if (next.sortBy && next.sortBy !== 'soonest') params.set('sort', next.sortBy);
      if (next.currentPage > 1) params.set('page', String(next.currentPage));
      setSearchParams(params, { replace: true });
    },
    [setSearchParams]
  );

  useEffect(() => {
    syncUrlParams({ search, category, dateFilter, feeType, sortBy, currentPage });
  }, [search, category, dateFilter, feeType, sortBy, currentPage, syncUrlParams]);

  const applyOfflineCatalog = useCallback(() => {
    const query = search.trim().toLowerCase();
    const filtered = SAMPLE_EVENTS.filter((event) => {
      if (category !== 'all' && event.category !== category) return false;
      if (feeType === 'free' && Number(event.fee) > 0) return false;
      if (feeType === 'paid' && Number(event.fee) <= 0) return false;
      if (!matchesDateHorizon(event.date, dateFilter)) return false;
      if (query) {
        const haystack = [
          event.title,
          event.venue,
          event.category,
          event.organizer?.organizationName,
          event.organizer?.name,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'popular') {
        return (b.registeredCount || 0) - (a.registeredCount || 0);
      }
      if (sortBy === 'price-low') {
        return (a.fee || 0) - (b.fee || 0);
      }
      return new Date(a.date) - new Date(b.date);
    });

    const computedPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, computedPages);
    const startIdx = (safePage - 1) * PAGE_SIZE;

    setEvents(sorted.slice(startIdx, startIdx + PAGE_SIZE));
    setTotalItems(sorted.length);
    setTotalPages(computedPages);
    setPreviewMode(true);
  }, [search, category, dateFilter, feeType, sortBy, currentPage]);

  useEffect(() => {
    let isMounted = true;

    async function fetchEvents() {
      try {
        const response = await eventService.getEvents({
          search: search.trim(),
          category,
          date: dateFilter,
          feeType,
          sort: sortBy,
          page: currentPage,
          limit: PAGE_SIZE,
        });

        if (!isMounted) return;
        const list = response?.events || [];
        setEvents(list);
        setTotalItems(response?.total ?? list.length);
        setTotalPages(response?.totalPages ?? 1);
        setPreviewMode(false);
      } catch {
        if (!isMounted) return;
        applyOfflineCatalog();
      } finally {
        if (isMounted) {
          setSettledKey(queryKey);
        }
      }
    }

    fetchEvents();
    return () => {
      isMounted = false;
    };
  }, [search, category, dateFilter, feeType, sortBy, currentPage, queryKey, applyOfflineCatalog]);

  const categoryCounts = useMemo(() => {
    const counts = { all: previewMode ? SAMPLE_EVENTS.length : totalItems };
    if (previewMode) {
      for (const cat of EVENT_CATEGORIES) {
        counts[cat] = SAMPLE_EVENTS.filter((e) => e.category === cat).length;
      }
    }
    return counts;
  }, [previewMode, totalItems]);

  const handleResetFilters = () => {
    setSearch('');
    setCategory('all');
    setDateFilter('all');
    setFeeType('all');
    setSortBy('soonest');
    setCurrentPage(1);
  };

  const renderSidebarFilters = () => (
    <div className="flex flex-col gap-space-md">
      <div className="flex items-center justify-between pb-space-xs border-b border-slate-100">
        <div className="flex items-center gap-space-xs">
          <Filter className="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 className="font-headline-sm text-headline-sm text-on-surface">
            Refine Events
          </h2>
        </div>
        <button
          type="button"
          onClick={handleResetFilters}
          className="font-body-sm text-body-sm text-outline hover:text-primary transition-colors"
        >
          Reset
        </button>
      </div>

      <div className="flex flex-col gap-space-xs">
        <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold">
          Event Category
        </span>
        <div className="space-y-1.5">
          {['all', ...EVENT_CATEGORIES].map((cat) => (
            <label
              key={cat}
              className="flex items-center gap-space-sm text-body-sm text-on-surface hover:text-primary cursor-pointer select-none py-0.5"
            >
              <input
                type="radio"
                name="sidebar-category"
                checked={category === cat}
                onChange={() => {
                  setCategory(cat);
                  setCurrentPage(1);
                }}
                className="text-primary focus:ring-primary h-4 w-4"
              />
              <span>{cat === 'all' ? 'All Categories' : cat}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-space-xs">
        <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold">
          Registration Fee
        </span>
        <div className="space-y-1.5">
          {[
            { value: 'all', label: 'All Events' },
            { value: 'free', label: 'Free Entry Only' },
            { value: 'paid', label: 'Paid Events' },
          ].map((option) => (
            <label
              key={option.value}
              className="flex items-center gap-space-sm text-body-sm text-on-surface hover:text-primary cursor-pointer select-none py-0.5"
            >
              <input
                type="radio"
                name="sidebar-fee"
                checked={feeType === option.value}
                onChange={() => {
                  setFeeType(option.value);
                  setCurrentPage(1);
                }}
                className="text-primary focus:ring-primary h-4 w-4"
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="p-space-sm rounded-xl bg-gradient-to-br from-primary-fixed/40 to-surface-container-high">
        <div className="flex items-center gap-1.5 mb-1">
          <ShieldCheck className="w-4 h-4 text-primary" aria-hidden="true" />
          <span className="font-label-sm text-label-sm text-on-surface font-semibold">
            Verified Listings Only
          </span>
        </div>
        <p className="font-body-sm text-[12px] text-on-surface-variant leading-snug">
          Every event displayed here has been reviewed and approved by campus administration.
        </p>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-margin-mobile sm:px-space-lg py-space-lg">
      <EventFilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setCurrentPage(1);
        }}
        category={category}
        onCategoryChange={(val) => {
          setCategory(val);
          setCurrentPage(1);
        }}
        dateFilter={dateFilter}
        onDateFilterChange={(val) => {
          setDateFilter(val);
          setCurrentPage(1);
        }}
        feeType={feeType}
        onFeeTypeChange={(val) => {
          setFeeType(val);
          setCurrentPage(1);
        }}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        totalCount={totalItems}
        categoryCounts={categoryCounts}
        onResetFilters={handleResetFilters}
        onOpenMobileFilters={() => setMobileFiltersOpen(true)}
      />

      {previewMode && (
        <AlertBanner
          variant="info"
          title="Sample Catalog Preview"
          message="Displaying verified sample campus events while backend API server is offline."
          className="mb-space-lg"
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* Desktop Sticky Filter Rail */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-20 bg-surface-container-lowest border border-slate-200 p-space-md rounded-2xl shadow-level-1">
          {renderSidebarFilters()}
        </aside>

        {/* Mobile Filter Drawer */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden bg-slate-900/40 backdrop-blur-sm flex justify-end">
            <div className="w-80 max-w-full bg-surface-container-lowest h-full p-space-lg overflow-y-auto shadow-level-4">
              <div className="flex items-center justify-between mb-space-md">
                <span className="font-headline-sm text-headline-sm text-on-surface">
                  Filters
                </span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="p-1.5 rounded-lg hover:bg-surface-container-low"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderSidebarFilters()}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="mt-space-lg w-full h-10 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md"
              >
                Apply Filters
              </button>
            </div>
          </div>
        )}

        {/* Events Catalogue Grid / List */}
        <div className="lg:col-span-9 flex flex-col gap-space-lg">
          {loading ? (
            <CardSkeleton count={6} />
          ) : events.length === 0 ? (
            <EmptyState
              icon={CalendarX2}
              title="No matching campus events"
              description="Try adjusting your search keywords, category selection, or date filters to see available events."
              actionLabel="Reset All Filters"
              onAction={handleResetFilters}
            />
          ) : (
            <>
              <div
                className={
                  viewMode === 'list'
                    ? 'flex flex-col gap-space-md'
                    : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-space-md'
                }
              >
                {events.map((event) => (
                  <EventCard key={event._id} event={event} viewMode={viewMode} />
                ))}
              </div>

              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
                itemLabel="events"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
