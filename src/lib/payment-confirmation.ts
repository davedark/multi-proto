export const WOODS_PAYMENT_CONFIRMATION_KEY = "woods:payment-confirmation";

export type PaymentConfirmationData = {
  paidAt: string;
  totalAmount: number;
  payeeCount: number;
};

export function persistPaymentConfirmation(data: PaymentConfirmationData): void {
  try {
    sessionStorage.setItem(WOODS_PAYMENT_CONFIRMATION_KEY, JSON.stringify(data));
  } catch {
    // ignore quota / private mode
  }
}

export function readPaymentConfirmation(): PaymentConfirmationData | null {
  try {
    const raw = sessionStorage.getItem(WOODS_PAYMENT_CONFIRMATION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PaymentConfirmationData;
    if (
      typeof parsed?.paidAt !== "string" ||
      typeof parsed?.totalAmount !== "number" ||
      typeof parsed?.payeeCount !== "number"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
