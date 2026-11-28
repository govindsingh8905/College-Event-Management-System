import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { useNotifications } from '../../context/useNotifications';
import paymentService from '../../services/paymentService';
import registrationService from '../../services/registrationService';
import { ROUTES } from '../../utils/constants';
import { formatCurrency, formatDate } from '../../utils/formatters';
import AlertBanner from '../common/AlertBanner';
import Modal from '../common/Modal';

let razorpayLoadPromise = null;

function loadRazorpaySdk() {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  if (razorpayLoadPromise) {
    return razorpayLoadPromise;
  }

  razorpayLoadPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      razorpayLoadPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return razorpayLoadPromise;
}

/**
 * Event registration modal handling both free RSVP and Razorpay server-verified checkout.
 */
export default function RegistrationModal({
  isOpen,
  onClose,
  event,
  onRegistrationSuccess,
}) {
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();

  const [processing, setProcessing] = useState(false);
  const [step, setStep] = useState('review'); // 'review' | 'verifying' | 'success'
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmationMeta, setConfirmationMeta] = useState(null);

  if (!event) return null;

  const isFree = Number(event.fee || 0) <= 0;

  const handleClose = () => {
    if (processing) return;
    setStep('review');
    setErrorMessage('');
    setConfirmationMeta(null);
    onClose();
  };

  const handleFreeRegistration = async () => {
    setProcessing(true);
    setErrorMessage('');
    try {
      const response = await registrationService.registerFree(event._id);
      setConfirmationMeta(response?.registration || null);
      setStep('success');
      refreshNotifications();
      if (onRegistrationSuccess) onRegistrationSuccess();
    } catch (err) {
      setErrorMessage(
        err?.message || 'Unable to complete registration. Please check backend connectivity.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handlePaidRegistration = async () => {
    setProcessing(true);
    setErrorMessage('');

    try {
      const sdkLoaded = await loadRazorpaySdk();
      if (!sdkLoaded || !window.Razorpay) {
        setErrorMessage(
          'Razorpay Checkout SDK could not be loaded. Verify your network connection and retry.'
        );
        setProcessing(false);
        return;
      }

      const orderData = await paymentService.createOrder(event._id);
      const razorpayKey = orderData?.key || import.meta.env.VITE_RAZORPAY_KEY_ID;

      if (!orderData?.orderId || !razorpayKey) {
        setErrorMessage('Invalid payment order received from server.');
        setProcessing(false);
        return;
      }

      const options = {
        key: razorpayKey,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'CampusConnect',
        description: event.title,
        order_id: orderData.orderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: {
          color: '#4F46E5',
        },
        handler: async (rzpResponse) => {
          setStep('verifying');
          try {
            const verification = await paymentService.verifyPayment({
              razorpayOrderId: rzpResponse.razorpay_order_id,
              razorpayPaymentId: rzpResponse.razorpay_payment_id,
              razorpaySignature: rzpResponse.razorpay_signature,
              eventId: event._id,
            });
            setConfirmationMeta(verification?.registration || verification?.payment || null);
            setStep('success');
            refreshNotifications();
            if (onRegistrationSuccess) onRegistrationSuccess();
          } catch (verifyErr) {
            setStep('review');
            setErrorMessage(
              verifyErr?.message ||
                'Payment signature verification failed. Registration was not confirmed.'
            );
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
          },
        },
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.on('payment.failed', (failure) => {
        setProcessing(false);
        setErrorMessage(
          failure?.error?.description ||
            'Payment was declined or failed. You can retry checkout.'
        );
      });
      razorpayInstance.open();
    } catch (err) {
      setProcessing(false);
      setErrorMessage(
        err?.message || 'Unable to initiate Razorpay order. Ensure the backend server is running.'
      );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={
        step === 'success'
          ? 'Registration Confirmed'
          : isFree
            ? 'Confirm Free Registration'
            : 'Razorpay Secure Checkout'
      }
      subtitle={event.title}
      maxWidthClass="max-w-md"
      footer={
        step === 'success' ? (
          <div className="w-full flex items-center justify-end gap-space-sm">
            <button
              type="button"
              onClick={handleClose}
              className="h-10 px-space-md rounded-lg border border-slate-200 bg-surface-container-lowest text-on-surface font-label-md"
            >
              Done
            </button>
            <Link
              to={ROUTES.STUDENT_MY_EVENTS}
              onClick={handleClose}
              className="inline-flex items-center justify-center h-10 px-space-md rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md shadow-sm"
            >
              View in My Events
            </Link>
          </div>
        ) : undefined
      }
    >
      {step === 'success' ? (
        <div className="flex flex-col items-center text-center py-space-sm gap-space-md">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">
              You&rsquo;re registered for {event.title}
            </h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {isFree
                ? 'Your seat has been reserved and added to My Events.'
                : 'Your Razorpay payment was verified by the server and your pass is active.'}
            </p>
          </div>
          {confirmationMeta?._id && (
            <div className="w-full p-space-sm rounded-lg bg-surface-container-low font-mono text-xs text-on-surface-variant">
              Reference ID: {confirmationMeta._id}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-space-md">
          <div className="p-space-md rounded-xl bg-surface-container-low flex items-center justify-between border border-slate-200/70">
            <div>
              <span className="font-label-sm text-label-sm uppercase text-outline">
                Entry Pass
              </span>
              <p className="font-label-md text-label-md font-bold text-on-surface">
                {event.category} Event
              </p>
            </div>
            <div className="text-right">
              <span className="font-label-sm text-label-sm uppercase text-outline">
                Amount Due
              </span>
              <p className="font-headline-sm text-headline-sm font-bold text-primary tabular-nums">
                {formatCurrency(event.fee)}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-body-sm text-on-surface-variant">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary shrink-0" />
              <span className="tabular-nums">
                {formatDate(event.date)} • {event.startTime}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-secondary shrink-0" />
              <span>{event.venue}</span>
            </div>
          </div>

          <div className="p-space-sm rounded-xl bg-surface-container-lowest border border-slate-200 space-y-1">
            <span className="font-label-sm text-label-sm uppercase text-outline block">
              Student Participant
            </span>
            <p className="font-label-md text-label-md text-on-surface font-semibold">
              {user?.name || 'Student'}
            </p>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {user?.email} {user?.enrollmentNumber ? `• ${user.enrollmentNumber}` : ''}
            </p>
          </div>

          {errorMessage && (
            <AlertBanner
              variant="error"
              message={errorMessage}
              onDismiss={() => setErrorMessage('')}
            />
          )}

          <button
            type="button"
            disabled={processing || step === 'verifying'}
            onClick={isFree ? handleFreeRegistration : handlePaidRegistration}
            className="w-full h-11 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            {isFree ? (
              <Ticket className="w-4 h-4" />
            ) : (
              <CreditCard className="w-4 h-4" />
            )}
            <span>
              {step === 'verifying'
                ? 'Verifying Payment Signature...'
                : processing
                  ? 'Processing...'
                  : isFree
                    ? 'Confirm Free Registration'
                    : `Pay ${formatCurrency(event.fee)} via Razorpay`}
            </span>
          </button>

          <div className="flex items-center justify-center gap-1.5 text-outline font-body-sm text-[11px]">
            {isFree ? (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            <span>
              {isFree
                ? 'Unique registration enforced per student account'
                : 'Backend Razorpay order creation & HMAC-SHA256 verification'}
            </span>
          </div>
        </div>
      )}
    </Modal>
  );
}
