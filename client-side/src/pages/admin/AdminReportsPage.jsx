import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  GraduationCap,
  Printer,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import AlertBanner from '../../components/common/AlertBanner';
import Loader from '../../components/common/Loader';
import MetricCard from '../../components/common/MetricCard';
import { adminService } from '../../services/adminService';

export default function AdminReportsPage() {
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState(null);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchReports() {
      try {
        const res = await adminService.getPlatformReports();
        if (isMounted && res.success) {
          setReportData(res);
        }
      } catch (err) {
        if (isMounted) {
          setAlert({
            type: 'error',
            message: err?.message || 'Could not fetch live analytics. Showing academic session benchmark.',
          });
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchReports();

    return () => {
      isMounted = false;
    };
  }, []);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <Loader label="Compiling campus-wide event intelligence..." />;
  }

  const { summary, categoryBreakdown, departmentActivity } = reportData || {};

  return (
    <div className="flex flex-col gap-space-lg print:p-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">
            Campus Event Intelligence &amp; Reports
          </h1>
          <p className="font-body-md text-sm text-on-surface-variant mt-1">
            Aggregated university turnout metrics, student engagement across faculties, and financial reporting.
          </p>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container text-xs font-semibold transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Report
          </button>
        </div>
      </div>

      {alert && (
        <AlertBanner
          variant={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {/* 4 Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
        <MetricCard
          label="Total Campus Footfall"
          value={(summary?.totalFootfall ?? 0).toLocaleString('en-IN')}
          subtitle="Verified student check-ins / RSVPs"
          icon={Users}
        />
        <MetricCard
          label="Average Turnout Rate"
          value={`${summary?.averageTurnoutRate ?? 0}%`}
          subtitle="Verified check-ins vs RSVP"
          icon={TrendingUp}
        />
        <MetricCard
          label="Gross Revenue Settled"
          value={`₹${(summary?.totalRevenueGross ?? 0).toLocaleString('en-IN')}`}
          subtitle="Razorpay verified receipts"
          icon={Zap}
        />
        <MetricCard
          label="Participating Faculties"
          value={summary?.activeDepartmentsCount ?? 0}
          subtitle="Academic departments active"
          icon={GraduationCap}
        />
      </div>

      {/* Category Performance Matrix */}
      <div className="bg-surface-container-lowest rounded-xl shadow-xs border border-slate-200/80 p-space-lg">
        <div className="flex items-center justify-between pb-space-sm mb-space-md border-b border-slate-100">
          <div>
            <h2 className="font-headline-sm text-base font-bold text-on-surface">
              Engagement by Event Category
            </h2>
            <p className="text-xs text-on-surface-variant">
              Footfall and revenue distribution across technical, cultural, sports, and academic tracks.
            </p>
          </div>
          <span className="font-label-sm text-xs font-medium text-outline">
            Full Academic Year
          </span>
        </div>

        {(categoryBreakdown || []).length === 0 ? (
          <p className="text-xs text-on-surface-variant py-4 text-center">
            No published or completed events to summarize yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-space-md">
            {(categoryBreakdown || []).map((cat) => (
              <div
                key={cat.category}
                className="p-space-md rounded-xl bg-surface-container-low/50 border border-slate-100 flex flex-col justify-between"
              >
                <div>
                  <span className="font-label-sm text-xs font-bold text-primary block">
                    {cat.category}
                  </span>
                  <span className="text-[11px] text-outline mt-0.5 block">
                    {cat.eventsCount} Approved Events
                  </span>
                </div>

                <div className="my-3">
                  <div className="text-xl font-bold text-on-surface">
                    {Number(cat.footfall || 0).toLocaleString('en-IN')}
                  </div>
                  <div className="text-[10px] text-on-surface-variant uppercase font-semibold">
                    Attendees
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs font-semibold">
                  <span className="text-outline text-[11px]">Gross:</span>
                  <span className="text-on-surface">₹{Number(cat.revenue || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Department-wise Turnout Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-xs border border-slate-200/80 overflow-hidden">
        <div className="p-space-lg pb-space-sm border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="font-headline-sm text-base font-bold text-on-surface">
              Departmental Turnout &amp; Club Activity
            </h2>
            <p className="text-xs text-on-surface-variant">
              Comparative event hosting volume and average student attendance rates by faculty.
            </p>
          </div>
          <span className="text-xs text-outline font-medium">Deans Honor Roll</span>
        </div>

        {(departmentActivity || []).length === 0 ? (
          <p className="text-xs text-on-surface-variant p-space-lg text-center">
            Departmental turnout metrics will populate once students register for campus events.
          </p>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low text-outline font-label-sm text-xs uppercase tracking-wider">
                  <th className="py-3 px-space-md pl-space-lg font-semibold">Faculty / Department</th>
                  <th className="py-3 px-space-md font-semibold">Events Hosted</th>
                  <th className="py-3 px-space-md font-semibold">Total Registrations</th>
                  <th className="py-3 px-space-md font-semibold">Turnout Rate</th>
                  <th className="py-3 px-space-md pr-space-lg text-right font-semibold">Benchmark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-body-sm text-sm">
                {(departmentActivity || []).map((dept) => (
                  <tr key={dept.department} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-3.5 px-space-md pl-space-lg font-semibold text-xs text-on-surface">
                      {dept.department}
                    </td>
                    <td className="py-3.5 px-space-md whitespace-nowrap text-xs text-on-surface">
                      {dept.events} Events
                    </td>
                    <td className="py-3.5 px-space-md whitespace-nowrap text-xs text-on-surface">
                      {Number(dept.registrations || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-space-md whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-surface-container rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-primary-container h-full rounded-full"
                            style={{ width: `${dept.turnoutPct}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-on-surface">{dept.turnoutPct}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-space-md pr-space-lg text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          dept.turnoutPct >= 85
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-indigo-50 text-indigo-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {dept.turnoutPct >= 85 ? 'Exceeding SLA' : 'Optimal'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
