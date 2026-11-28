import { useState } from 'react';
import { BadgeCheck, IdCard, Mail, Save, User } from 'lucide-react';
import AlertBanner from '../../components/common/AlertBanner';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/useAuth';
import authService from '../../services/authService';
import { getInitials } from '../../utils/formatters';

/**
 * Student Profile page aligned with PRD Section 5.1.
 */
export default function StudentProfilePage() {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ variant: '', message: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    setFeedback({ variant: '', message: '' });

    try {
      const response = await authService.updateProfile({
        name: name.trim(),
        department: department.trim(),
      });
      if (response?.user) {
        updateUser(response.user);
      } else {
        updateUser({ name: name.trim(), department: department.trim() });
      }
      setFeedback({
        variant: 'success',
        message: 'Profile changes saved successfully.',
      });
    } catch (err) {
      if (err?.status || err?.response) {
        setFeedback({
          variant: 'error',
          message: err?.message || 'Unable to update profile.',
        });
      } else {
        updateUser({
          name: name.trim(),
          department: department.trim(),
        });
        setFeedback({
          variant: 'info',
          message: 'Backend offline: changes stored in local session only.',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-space-lg">
      <div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface">
          Student Profile
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Review your verified college credentials and manage your profile details.
        </p>
      </div>

      <div className="bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 p-space-lg sm:p-space-xl space-y-space-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md pb-space-lg border-b border-slate-100">
          <div className="flex items-center gap-space-md">
            <div className="w-16 h-16 rounded-2xl bg-primary-fixed text-primary font-headline-md font-bold flex items-center justify-center">
              {getInitials(user?.name)}
            </div>
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                {user?.name || 'Student Account'}
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {user?.email}
              </p>
            </div>
          </div>

          <StatusBadge status={user?.status || 'active'} pulse />
        </div>

        {feedback.message && (
          <AlertBanner
            variant={feedback.variant}
            message={feedback.message}
            onDismiss={() => setFeedback({ variant: '', message: '' })}
          />
        )}

        <form onSubmit={handleSubmit} className="space-y-space-md">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="profile-name"
                className="font-label-sm text-label-sm text-on-surface"
              >
                Full Name
              </label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-outline absolute left-3 pointer-events-none" />
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full h-10 pl-10 pr-3 rounded-lg border border-slate-200 bg-surface-container-lowest text-on-surface font-body-md focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/15"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="profile-dept"
                className="font-label-sm text-label-sm text-on-surface"
              >
                Department / Branch
              </label>
              <div className="relative flex items-center">
                <BadgeCheck className="w-4 h-4 text-outline absolute left-3 pointer-events-none" />
                <input
                  id="profile-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Computer Science & Engineering"
                  className="w-full h-10 pl-10 pr-3 rounded-lg border border-slate-200 bg-surface-container-lowest text-on-surface font-body-md focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/15"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-label-sm text-label-sm text-outline">
                College Email (Verified)
              </label>
              <div className="h-10 px-3 rounded-lg bg-surface-container-low border border-slate-200 flex items-center gap-2 text-on-surface-variant font-body-md">
                <Mail className="w-4 h-4 shrink-0" />
                <span className="truncate">{user?.email || 'Not assigned'}</span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-label-sm text-label-sm text-outline">
                Enrollment Number
              </label>
              <div className="h-10 px-3 rounded-lg bg-surface-container-low border border-slate-200 flex items-center gap-2 text-on-surface-variant font-body-md">
                <IdCard className="w-4 h-4 shrink-0" />
                <span>{user?.enrollmentNumber || 'Not assigned'}</span>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 h-10 px-space-md rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md shadow-sm transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
