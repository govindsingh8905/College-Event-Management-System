import Razorpay from 'razorpay';

let razorpayInstance = null;

/**
 * Lazily initialize and return the Razorpay SDK client using server environment secrets.
 * @returns {Razorpay}
 */
export function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (
    !keyId ||
    !keySecret ||
    keyId.includes('YourKeyIdHere') ||
    keySecret.includes('YourRazorpaySecretKeyHere')
  ) {
    throw new Error(
      'Razorpay credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured in server-side/.env.'
    );
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }

  return razorpayInstance;
}

export default getRazorpayClient;
