import { useState } from 'react';
import Modal from './Modal';

/**
 * Confirmation dialog supporting destructive/primary flows and optional reason input.
 */
export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  loading = false,
  requireReason = false,
  reasonLabel = 'Reason',
  reasonPlaceholder = 'Provide a brief explanation...',
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const handleClose = () => {
    setReason('');
    setError('');
    onClose();
  };

  const handleConfirm = () => {
    if (requireReason && !reason.trim()) {
      setError('Please enter a reason before continuing.');
      return;
    }
    const submittedReason = requireReason ? reason.trim() : undefined;
    setReason('');
    setError('');
    onConfirm(submittedReason);
  };

  const confirmButtonClass =
    variant === 'danger'
      ? 'bg-error hover:bg-red-700 text-on-error'
      : 'bg-primary-container hover:bg-primary text-on-primary';

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={title}
      maxWidthClass="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="h-10 px-space-md rounded-lg border border-slate-200 bg-surface-container-lowest text-on-surface font-label-md text-label-md hover:bg-surface-container-low disabled:opacity-50 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading}
            className={`h-10 px-space-md rounded-lg font-label-md text-label-md shadow-sm disabled:opacity-50 transition-colors ${confirmButtonClass}`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="font-body-md text-body-md text-on-surface-variant">{message}</p>

      {requireReason && (
        <div className="mt-space-md">
          <label
            htmlFor="confirm-dialog-reason"
            className="block font-label-md text-label-md text-on-surface mb-1.5"
          >
            {reasonLabel} <span className="text-error">*</span>
          </label>
          <textarea
            id="confirm-dialog-reason"
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError('');
            }}
            placeholder={reasonPlaceholder}
            className="w-full rounded-lg border border-slate-200 bg-surface-container-lowest px-3 py-2 font-body-md text-body-md text-on-surface placeholder:text-slate-400 focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/15"
          />
          {error && <p className="mt-1 font-body-sm text-body-sm text-error">{error}</p>}
        </div>
      )}
    </Modal>
  );
}
