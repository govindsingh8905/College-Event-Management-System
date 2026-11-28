import { useEffect, useMemo, useState } from 'react';
import { CreditCard, ExternalLink, Search, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/Loader';
import StatusBadge from '../../components/common/StatusBadge';
import paymentService from '../../services/paymentService';
import registrationService from '../../services/registrationService';
import { ROUTES } from '../../utils/constants';
import { formatCurrency, formatDate } from '../../utils/formatters';

/**
 * Student My Events & Payment History page fulfilling PRD Sections 6.6 & 6.13.
 */
export default function MyRegistrationsPage() {
  const [activeTab, setActiveTab] = useState('registrations'); // 'registrations' | 'payments'
  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'free' | 'paid'
  const [searchQuery, setSearchQuery] = useState('');

  const [registrations, setRegistrations] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadMyData() {
      try {
        const [regRes, payRes] = await Promise.allSettled([
          registrationService.getMyEvents(),
          paymentService.getMyPayments(),
        ]);

        if (!isMounted) return;

        if (regRes.status === 'fulfilled') {
          const regList = regRes.value?.registrations || regRes.value || [];
          setRegistrations(Array.isArray(regList) ? regList : []);
        }

        if (payRes.status === 'fulfilled') {
          const payList = payRes.value?.payments || payRes.value || [];
          setPayments(Array.isArray(payList) ? payList : []);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadMyData();
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((reg) => {
      if (filterStatus === 'free' && reg.paymentStatus !== 'free') return false;
      if (filterStatus === 'paid' && reg.paymentStatus === 'free') return false;
      if (q) {
        const text = [reg.event?.title, reg.event?.venue, reg.event?.category]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [registrations, filterStatus, searchQuery]);

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-space-md">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">
            My Events &amp; Passes
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            View your registered events, registration statuses, attendance, and payment records.
          </p>
        </div>

        <div className="inline-flex bg-surface-container-low p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('registrations')}
            className={`px-4 py-2 rounded-lg font-label-md text-label-md flex items-center gap-1.5 transition-all ${
              activeTab === 'registrations'
                ? 'bg-surface-container-lowest text-on-surface shadow-sm font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Ticket className="w-4 h-4" />
            <span>Registered Events ({registrations.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('payments')}
            className={`px-4 py-2 rounded-lg font-label-md text-label-md flex items-center gap-1.5 transition-all ${
              activeTab === 'payments'
                ? 'bg-surface-container-lowest text-on-surface shadow-sm font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Payment Records ({payments.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'registrations' ? (
        <section className="bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 p-space-lg space-y-space-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
            <div className="relative flex items-center w-full sm:max-w-xs h-10 px-3 rounded-lg bg-surface-container-low border border-transparent focus-within:border-primary-container focus-within:bg-surface-container-lowest">
              <Search className="w-4 h-4 text-outline mr-2 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search my events..."
                className="w-full bg-transparent font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {[
                { key: 'all', label: 'All' },
                { key: 'free', label: 'Free' },
                { key: 'paid', label: 'Paid' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilterStatus(item.key)}
                  className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm transition-colors ${
                    filterStatus === item.key
                      ? 'bg-primary-container text-on-primary font-semibold'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <TableSkeleton rows={4} columns={6} />
          ) : filteredRegistrations.length === 0 ? (
            <EmptyState
              icon={Ticket}
              title="No event registrations found"
              description="Once you register for an event, your registration status, payment confirmation, and event details will appear here."
              actionElement={
                <Link
                  to={ROUTES.EXPLORE}
                  className="inline-flex items-center justify-center h-10 px-space-md rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md"
                >
                  Explore Campus Events
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-outline font-label-sm text-label-sm uppercase tracking-wider">
                    <th className="py-3 px-4">Event Name</th>
                    <th className="py-3 px-4">Event Date</th>
                    <th className="py-3 px-4">Venue</th>
                    <th className="py-3 px-4">Registration</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Event Status</th>
                    <th className="py-3 px-4">Attendance</th>
                    <th className="py-3 px-4">Registered On</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRegistrations.map((reg) => (
                    <tr key={reg._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-label-md text-label-md text-on-surface font-semibold">
                        {reg.event?.title}
                      </td>
                      <td className="py-3.5 px-4 font-body-sm text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                        {formatDate(reg.event?.date)}
                      </td>
                      <td className="py-3.5 px-4 font-body-sm text-body-sm text-on-surface-variant">
                        {reg.event?.venue}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={reg.registrationStatus || 'confirmed'} />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge
                          status={reg.paymentStatus}
                          label={
                            reg.paymentStatus === 'free'
                              ? 'Free'
                              : `${reg.paymentStatus} (${formatCurrency(reg.event?.fee)})`
                          }
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={reg.event?.status || 'published'} />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={reg.attendanceStatus || 'unmarked'} />
                      </td>
                      <td className="py-3.5 px-4 font-body-sm text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                        {formatDate(reg.registrationDate || reg.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          to={`/events/${reg.event?._id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-primary font-label-sm text-label-sm font-semibold"
                        >
                          <span>View</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 p-space-lg">
          {loading ? (
            <TableSkeleton rows={4} columns={5} />
          ) : payments.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No payment transactions yet"
              description="Your Razorpay payment receipts and statuses for paid events will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-outline font-label-sm text-label-sm uppercase tracking-wider">
                    <th className="py-3 px-4">Event</th>
                    <th className="py-3 px-4">Razorpay Order ID</th>
                    <th className="py-3 px-4">Payment ID</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((pay) => (
                    <tr key={pay._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-label-md text-label-md text-on-surface font-semibold">
                        {pay.event?.title || 'Campus Event'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-on-surface-variant">
                        {pay.razorpayOrderId}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-on-surface-variant">
                        {pay.razorpayPaymentId || '—'}
                      </td>
                      <td className="py-3.5 px-4 font-label-md font-semibold text-on-surface tabular-nums">
                        {formatCurrency(pay.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={pay.status} />
                      </td>
                      <td className="py-3.5 px-4 font-body-sm text-body-sm text-on-surface-variant tabular-nums">
                        {formatDate(pay.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
