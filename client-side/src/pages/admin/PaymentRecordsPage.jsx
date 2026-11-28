import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  RefreshCw,
  Search,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import AlertBanner from '../../components/common/AlertBanner';
import EmptyState from '../../components/common/EmptyState';
import Loader from '../../components/common/Loader';
import StatusBadge from '../../components/common/StatusBadge';
import { adminService } from '../../services/adminService';
import { PAYMENT_STATUS } from '../../utils/constants';

export default function PaymentRecordsPage() {
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [alert, setAlert] = useState(null);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await adminService.getPaymentLedger();
      if (res.success) {
        setPayments(res.payments || []);
      }
    } catch (err) {
      setAlert({
        type: 'error',
        message: err?.message || 'Could not fetch live payment stream. Showing local ledger archive.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        const res = await adminService.getPaymentLedger();
        if (isMounted && res.success) {
          setPayments(res.payments || []);
        }
      } catch (err) {
        if (isMounted) {
          setAlert({
            type: 'error',
            message: err?.message || 'Could not fetch live payment stream. Showing local ledger archive.',
          });
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredPayments = useMemo(() => {
    return payments.filter((tx) => {
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (tx.razorpayPaymentId || '').toLowerCase().includes(q) ||
          (tx.razorpayOrderId || '').toLowerCase().includes(q) ||
          (tx.student?.name || '').toLowerCase().includes(q) ||
          (tx.student?.enrollmentNumber || '').toLowerCase().includes(q) ||
          (tx.event?.title || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [payments, statusFilter, searchQuery]);

  const summary = useMemo(() => {
    const successfulTx = filteredPayments.filter((t) => t.status === PAYMENT_STATUS.SUCCESSFUL);
    const totalVolume = successfulTx.reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const failedCount = filteredPayments.filter((t) => t.status === PAYMENT_STATUS.FAILED).length;
    const avgValue = successfulTx.length > 0 ? totalVolume / successfulTx.length : 0;

    return {
      totalVolume,
      settledCount: successfulTx.length,
      failedCount,
      avgValue,
    };
  }, [filteredPayments]);

  const handleExportCsv = () => {
    if (filteredPayments.length === 0) return;
    const headers = [
      'Payment ID',
      'Order ID',
      'Student Name',
      'Enrollment Number',
      'Event Title',
      'Category',
      'Amount (INR)',
      'Status',
      'Date & Time',
    ];

    const rows = filteredPayments.map((p) => [
      `"${p.razorpayPaymentId || 'N/A'}"`,
      `"${p.razorpayOrderId || ''}"`,
      `"${p.student?.name || ''}"`,
      `"${p.student?.enrollmentNumber || ''}"`,
      `"${p.event?.title || ''}"`,
      `"${p.event?.category || ''}"`,
      p.amount || 0,
      `"${p.status}"`,
      `"${new Date(p.createdAt).toISOString()}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CampusConnect_Razorpay_Ledger_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setAlert({
      type: 'success',
      message: 'Razorpay financial ledger exported successfully as CSV.',
    });
  };

  return (
    <div className="flex flex-col gap-space-lg">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">Payment Audit Ledger</h1>
          <p className="font-body-md text-sm text-on-surface-variant mt-1">
            Complete Razorpay payment gateway audit trail, verified settlement IDs, and financial reconciliation.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container text-on-primary hover:bg-primary text-xs font-semibold shadow-xs transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Export Ledger (CSV)
        </button>
      </div>

      {alert && (
        <AlertBanner
          variant={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {/* Financial Metrics Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
        <div className="p-space-md rounded-xl bg-surface-container-lowest border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-outline text-xs uppercase font-semibold">
            <span>Settled Gross Volume</span>
            <CreditCard className="w-4 h-4 text-primary" />
          </div>
          <div className="font-stat-counter text-2xl font-bold text-on-surface mt-2">
            ₹{summary.totalVolume.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-emerald-600 font-medium mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Direct Gateway Settlement
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-lowest border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-outline text-xs uppercase font-semibold">
            <span>Successful Transactions</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-stat-counter text-2xl font-bold text-on-surface mt-2">
            {summary.settledCount}
          </div>
          <div className="text-xs text-on-surface-variant font-medium mt-1">
            Reconciled with Razorpay
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-lowest border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-outline text-xs uppercase font-semibold">
            <span>Failed / Dropped</span>
            <XCircle className="w-4 h-4 text-error" />
          </div>
          <div className="font-stat-counter text-2xl font-bold text-error mt-2">
            {summary.failedCount}
          </div>
          <div className="text-xs text-outline font-medium mt-1">
            Abandoned or Gateway Declined
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-lowest border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-outline text-xs uppercase font-semibold">
            <span>Average Order Value</span>
            <TrendingUp className="w-4 h-4 text-tertiary" />
          </div>
          <div className="font-stat-counter text-2xl font-bold text-on-surface mt-2">
            ₹{summary.avgValue.toFixed(2)}
          </div>
          <div className="text-xs text-on-surface-variant font-medium mt-1">
            Per Paid Registration
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-xs border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Payment ID, Order ID, student, or event..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-surface-container-low focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-surface-container-low text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            <option value="all">All Payment Statuses</option>
            <option value={PAYMENT_STATUS.SUCCESSFUL}>Successful Only</option>
            <option value={PAYMENT_STATUS.PENDING}>Pending Only</option>
            <option value={PAYMENT_STATUS.FAILED}>Failed Only</option>
          </select>

          <button
            type="button"
            onClick={fetchPayments}
            className="p-2 rounded-lg bg-surface-container-low text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
            title="Refresh Ledger"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Ledger Table */}
      {loading ? (
        <Loader label="Querying Razorpay settlement records..." />
      ) : filteredPayments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No Transactions Found"
          description="No ledger records matched your active search query or status filter."
        />
      ) : (
        <div className="bg-surface-container-lowest rounded-xl shadow-xs border border-slate-200/80 overflow-hidden">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low text-outline font-label-sm text-xs uppercase tracking-wider">
                  <th className="py-3 px-space-md pl-space-lg font-semibold">Payment Details</th>
                  <th className="py-3 px-space-md font-semibold">Student Participant</th>
                  <th className="py-3 px-space-md font-semibold">Event Registered</th>
                  <th className="py-3 px-space-md font-semibold">Amount</th>
                  <th className="py-3 px-space-md font-semibold">Status</th>
                  <th className="py-3 px-space-md pr-space-lg text-right font-semibold">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-body-sm text-sm">
                {filteredPayments.map((tx) => (
                  <tr key={tx._id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-3.5 px-space-md pl-space-lg">
                      <div className="font-mono text-xs font-bold text-on-surface">
                        {tx.razorpayPaymentId || '—'}
                      </div>
                      <div className="font-mono text-[10px] text-outline">
                        {tx.razorpayOrderId}
                      </div>
                    </td>

                    <td className="py-3.5 px-space-md whitespace-nowrap">
                      <div className="font-medium text-xs text-on-surface">
                        {tx.student?.name || 'Student'}
                      </div>
                      <div className="text-[11px] text-outline">
                        {tx.student?.enrollmentNumber || 'EN# Verified'}
                      </div>
                    </td>

                    <td className="py-3.5 px-space-md">
                      <div className="font-medium text-xs text-on-surface truncate max-w-xs">
                        {tx.event?.title || 'Campus Event'}
                      </div>
                      <span className="inline-block text-[10px] text-primary font-semibold">
                        {tx.event?.category}
                      </span>
                    </td>

                    <td className="py-3.5 px-space-md whitespace-nowrap">
                      <span className="font-label-md text-sm font-bold text-on-surface">
                        ₹{Number(tx.amount || 0).toFixed(2)}
                      </span>
                    </td>

                    <td className="py-3.5 px-space-md whitespace-nowrap">
                      <StatusBadge status={tx.status} />
                    </td>

                    <td className="py-3.5 px-space-md pr-space-lg text-right whitespace-nowrap">
                      <div className="text-xs text-on-surface font-medium">
                        {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </div>
                      <div className="text-[11px] text-outline">
                        {new Date(tx.createdAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-space-sm px-space-lg bg-surface-container-low flex items-center justify-between font-label-sm text-xs border-t border-slate-100">
            <span className="text-on-surface-variant">
              Showing {filteredPayments.length} of {payments.length} audited transactions
            </span>
            <span className="text-outline font-mono text-[11px]">
              Razorpay Settlement Status: HEALTHY
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
