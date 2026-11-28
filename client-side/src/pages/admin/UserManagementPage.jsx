import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  GraduationCap,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import { adminService } from '../../services/adminService';
import { isValidEmail, validatePassword } from '../../utils/validators';

export default function UserManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'organizers' ? 'organizers' : 'students';
  const initialAction = searchParams.get('action') === 'new';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState([]);
  const [organizers, setOrganizers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [alert, setAlert] = useState(null);

  // Status toggle confirmation
  const [userToToggle, setUserToToggle] = useState(null);
  const [isToggling, setIsToggling] = useState(false);

  // Provision Organizer Modal
  const [isCreateOrgModalOpen, setIsCreateOrgModalOpen] = useState(initialAction);
  const [newOrgForm, setNewOrgForm] = useState({
    name: '',
    email: '',
    organizationName: '',
    contactNumber: '',
    password: '',
  });
  const [isCreatingOrg, setIsCreatingOrg] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    let isMounted = true;

    async function loadUsers() {
      try {
        const [stuRes, orgRes] = await Promise.all([
          adminService.getStudents(),
          adminService.getOrganizers(),
        ]);
        if (isMounted) {
          if (stuRes.success) setStudents(stuRes.students || []);
          if (orgRes.success) setOrganizers(orgRes.organizers || []);
        }
      } catch (err) {
        if (isMounted) {
          setAlert({
            type: 'error',
            message: err?.message || 'Could not fetch live user directory. Showing cached roster.',
          });
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadUsers();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleConfirmToggleStatus = async () => {
    if (!userToToggle) return;
    setIsToggling(true);
    const targetStatus = userToToggle.status === 'active' ? 'deactivated' : 'active';
    try {
      const res = await adminService.toggleUserStatus(userToToggle._id, targetStatus);
      if (res.success) {
        const updatedStatus = res.user?.status || targetStatus;
        setAlert({
          type: 'success',
          message: `${userToToggle.name}'s account is now marked as ${updatedStatus}.`,
        });
        if (activeTab === 'students') {
          setStudents((prev) =>
            prev.map((s) => (s._id === userToToggle._id ? { ...s, status: updatedStatus } : s))
          );
        } else {
          setOrganizers((prev) =>
            prev.map((o) => (o._id === userToToggle._id ? { ...o, status: updatedStatus } : o))
          );
        }
        setUserToToggle(null);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Failed to update user account status.' });
    } finally {
      setIsToggling(false);
    }
  };

  const validateOrgForm = () => {
    const errors = {};
    if (newOrgForm.name.trim().length < 2) {
      errors.name = 'Representative name must be at least 2 characters';
    }
    if (!isValidEmail(newOrgForm.email)) {
      errors.email = 'Valid institutional email is required';
    }
    if (!newOrgForm.organizationName.trim()) {
      errors.organizationName = 'Official Organization / Club name is required';
    }
    const passwordCheck = validatePassword(newOrgForm.password);
    if (!passwordCheck.valid) {
      errors.password = passwordCheck.message;
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateOrganizer = async (e) => {
    e.preventDefault();
    if (!validateOrgForm()) return;

    setIsCreatingOrg(true);
    try {
      const res = await adminService.createOrganizer(newOrgForm);
      if (res.success) {
        setAlert({
          type: 'success',
          message: `Organizer "${newOrgForm.name}" for "${newOrgForm.organizationName}" provisioned successfully!`,
        });
        setOrganizers((prev) => [res.organizer, ...prev]);
        setIsCreateOrgModalOpen(false);
        setNewOrgForm({
          name: '',
          email: '',
          organizationName: '',
          contactNumber: '',
          password: '',
        });
        setFormErrors({});
      }
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Failed to provision organizer account.' });
    } finally {
      setIsCreatingOrg(false);
    }
  };

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (s.name || '').toLowerCase().includes(q) ||
          (s.email || '').toLowerCase().includes(q) ||
          (s.enrollmentNumber || '').toLowerCase().includes(q) ||
          (s.department || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, statusFilter, searchQuery]);

  const filteredOrganizers = useMemo(() => {
    return organizers.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (o.name || '').toLowerCase().includes(q) ||
          (o.email || '').toLowerCase().includes(q) ||
          (o.organizationName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [organizers, statusFilter, searchQuery]);

  return (
    <div className="flex flex-col gap-space-lg">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">Institutional Directory</h1>
          <p className="font-body-md text-sm text-on-surface-variant mt-1">
            Manage authenticated students, provision official club organizers, and configure account access.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateOrgModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container text-on-primary hover:bg-primary text-xs font-semibold shadow-xs transition-colors self-start sm:self-auto cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Provision Official Organizer
        </button>
      </div>

      {alert && (
        <AlertBanner
          variant={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {/* Directory Type Tabs & Controls */}
      <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-xs border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div className="flex items-center gap-2 bg-surface-container-low p-1 rounded-xl">
          <button
            type="button"
            onClick={() => handleTabChange('students')}
            className={`px-4 py-1.5 rounded-lg font-label-md text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'students'
                ? 'bg-surface-container-lowest text-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Students</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-primary/10 text-primary">
              {students.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('organizers')}
            className={`px-4 py-1.5 rounded-lg font-label-md text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'organizers'
                ? 'bg-surface-container-lowest text-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Organizers</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-primary/10 text-primary">
              {organizers.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === 'students'
                  ? 'Search by name, EN#, or email...'
                  : 'Search by club or organizer name...'
              }
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-surface-container-low focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-surface-container-low text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="deactivated">Deactivated</option>
          </select>
        </div>
      </div>

      {/* Directory Table */}
      {loading ? (
        <Loader label="Loading directory records..." />
      ) : activeTab === 'students' ? (
        filteredStudents.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No Students Found"
            description="No student profiles match your search or status criteria."
          />
        ) : (
          <div className="bg-surface-container-lowest rounded-xl shadow-xs border border-slate-200/80 overflow-hidden">
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low text-outline font-label-sm text-xs uppercase tracking-wider">
                    <th className="py-3 px-space-md pl-space-lg font-semibold">Student Name &amp; Email</th>
                    <th className="py-3 px-space-md font-semibold">Enrollment #</th>
                    <th className="py-3 px-space-md font-semibold">Department &amp; Sem</th>
                    <th className="py-3 px-space-md font-semibold">Registrations</th>
                    <th className="py-3 px-space-md font-semibold">Access Status</th>
                    <th className="py-3 px-space-md pr-space-lg text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-body-sm text-sm">
                  {filteredStudents.map((student) => (
                    <tr key={student._id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="py-3.5 px-space-md pl-space-lg">
                        <div className="min-w-0">
                          <div className="font-label-md text-sm font-semibold text-on-surface">
                            {student.name}
                          </div>
                          <div className="text-xs text-outline">{student.email}</div>
                        </div>
                      </td>
                      <td className="py-3.5 px-space-md whitespace-nowrap">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-surface-container text-on-surface">
                          {student.enrollmentNumber || 'N/A'}
                        </span>
                      </td>
                      <td className="py-3.5 px-space-md whitespace-nowrap">
                        <div className="text-xs text-on-surface font-medium">{student.department || 'General'}</div>
                        <div className="text-[11px] text-outline">Semester {student.semester || 1}</div>
                      </td>
                      <td className="py-3.5 px-space-md whitespace-nowrap">
                        <span className="font-label-md text-xs font-bold text-on-surface">
                          {student.registrationsCount || 0} Events
                        </span>
                      </td>
                      <td className="py-3.5 px-space-md whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            student.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              student.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          {student.status === 'active' ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="py-3.5 px-space-md pr-space-lg text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setUserToToggle(student)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            student.status === 'active'
                              ? 'bg-rose-50 text-error hover:bg-rose-100 border border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                          }`}
                        >
                          {student.status === 'active' ? 'Deactivate' : 'Reactivate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        filteredOrganizers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No Organizers Found"
            description="No chartered organizer accounts match your search query."
          />
        ) : (
          <div className="bg-surface-container-lowest rounded-xl shadow-xs border border-slate-200/80 overflow-hidden">
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low text-outline font-label-sm text-xs uppercase tracking-wider">
                    <th className="py-3 px-space-md pl-space-lg font-semibold">Organizer &amp; Society</th>
                    <th className="py-3 px-space-md font-semibold">Official Email</th>
                    <th className="py-3 px-space-md font-semibold">Contact Phone</th>
                    <th className="py-3 px-space-md font-semibold">Events Created</th>
                    <th className="py-3 px-space-md font-semibold">Status</th>
                    <th className="py-3 px-space-md pr-space-lg text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-body-sm text-sm">
                  {filteredOrganizers.map((org) => (
                    <tr key={org._id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="py-3.5 px-space-md pl-space-lg">
                        <div className="min-w-0">
                          <div className="font-label-md text-sm font-semibold text-on-surface">
                            {org.name}
                          </div>
                          <div className="text-xs font-medium text-primary">
                            {org.organizationName}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-space-md whitespace-nowrap">
                        <div className="text-xs text-on-surface font-mono">{org.email}</div>
                      </td>
                      <td className="py-3.5 px-space-md whitespace-nowrap">
                        <div className="text-xs text-outline">{org.contactNumber || 'N/A'}</div>
                      </td>
                      <td className="py-3.5 px-space-md whitespace-nowrap">
                        <span className="font-label-md text-xs font-bold text-on-surface">
                          {org.eventsCount || 0} Managed
                        </span>
                      </td>
                      <td className="py-3.5 px-space-md whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            org.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              org.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          {org.status === 'active' ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="py-3.5 px-space-md pr-space-lg text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setUserToToggle(org)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            org.status === 'active'
                              ? 'bg-rose-50 text-error hover:bg-rose-100 border border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                          }`}
                        >
                          {org.status === 'active' ? 'Suspend Access' : 'Restore Access'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Provision Official Organizer Modal */}
      <Modal
        isOpen={isCreateOrgModalOpen}
        onClose={() => setIsCreateOrgModalOpen(false)}
        title="Provision Official Organizer Account"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreateOrganizer} className="space-y-4">
          <p className="text-xs text-on-surface-variant">
            Authorize a collegiate club representative with organizer dashboard privileges.
          </p>

          <div>
            <label className="block font-label-md text-xs font-semibold text-on-surface mb-1">
              Representative Full Name <span className="text-error">*</span>
            </label>
            <input
              type="text"
              value={newOrgForm.name}
              onChange={(e) => setNewOrgForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g., Arjun Mehta"
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                formErrors.name ? 'border-error' : 'border-slate-200'
              }`}
            />
            {formErrors.name && (
              <p className="text-[11px] text-error mt-1">{formErrors.name}</p>
            )}
          </div>

          <div>
            <label className="block font-label-md text-xs font-semibold text-on-surface mb-1">
              Chartered Organization / Club Name <span className="text-error">*</span>
            </label>
            <input
              type="text"
              value={newOrgForm.organizationName}
              onChange={(e) =>
                setNewOrgForm((f) => ({ ...f, organizationName: e.target.value }))
              }
              placeholder="e.g., ACM Student Chapter & Tech Council"
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                formErrors.organizationName ? 'border-error' : 'border-slate-200'
              }`}
            />
            {formErrors.organizationName && (
              <p className="text-[11px] text-error mt-1">{formErrors.organizationName}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-label-md text-xs font-semibold text-on-surface mb-1">
                Institutional Email <span className="text-error">*</span>
              </label>
              <input
                type="email"
                value={newOrgForm.email}
                onChange={(e) => setNewOrgForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="acm@campusconnect.edu"
                className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  formErrors.email ? 'border-error' : 'border-slate-200'
                }`}
              />
              {formErrors.email && (
                <p className="text-[11px] text-error mt-1">{formErrors.email}</p>
              )}
            </div>

            <div>
              <label className="block font-label-md text-xs font-semibold text-on-surface mb-1">
                Contact Phone Number
              </label>
              <input
                type="tel"
                value={newOrgForm.contactNumber}
                onChange={(e) =>
                  setNewOrgForm((f) => ({ ...f, contactNumber: e.target.value }))
                }
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div>
            <label className="block font-label-md text-xs font-semibold text-on-surface mb-1">
              Temporary Provisioning Password <span className="text-error">*</span>
            </label>
            <input
              type="password"
              value={newOrgForm.password}
              onChange={(e) => setNewOrgForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="Minimum 8 characters"
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                formErrors.password ? 'border-error' : 'border-slate-200'
              }`}
            />
            {formErrors.password && (
              <p className="text-[11px] text-error mt-1">{formErrors.password}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateOrgModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-on-surface hover:bg-surface-container-low text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreatingOrg}
              className="px-4 py-2 rounded-lg bg-primary-container text-on-primary hover:bg-primary disabled:opacity-50 text-xs font-semibold shadow-xs cursor-pointer"
            >
              {isCreatingOrg ? 'Provisioning...' : 'Provision Organizer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Deactivate / Reactivate User Dialog */}
      <ConfirmDialog
        isOpen={Boolean(userToToggle)}
        title={userToToggle?.status === 'active' ? 'Suspend User Access' : 'Restore User Access'}
        message={`Are you sure you want to ${
          userToToggle?.status === 'active' ? 'deactivate' : 'reactivate'
        } the account for ${userToToggle?.name}? ${
          userToToggle?.status === 'active'
            ? 'They will immediately be blocked from logging into CampusConnect.'
            : 'They will regain normal platform access.'
        }`}
        confirmLabel={userToToggle?.status === 'active' ? 'Suspend Account' : 'Restore Account'}
        variant={userToToggle?.status === 'active' ? 'danger' : 'primary'}
        loading={isToggling}
        onConfirm={handleConfirmToggleStatus}
        onClose={() => setUserToToggle(null)}
      />
    </div>
  );
}
