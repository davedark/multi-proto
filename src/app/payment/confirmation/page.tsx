"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  readPaymentConfirmation,
  type PaymentConfirmationData,
} from "@/lib/payment-confirmation";

function formatGBP(n: number) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(n);
}

export default function PaymentConfirmationPage() {
  const [data, setData] = useState<PaymentConfirmationData | null | undefined>(undefined);

  useEffect(() => {
    setData(readPaymentConfirmation());
  }, []);

  if (data === undefined) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-16 sm:px-6">
        <p className="text-sm text-ink-600">Loading…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-16 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-woods-700">
        Woods Private Banking
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink-900">
        {data ? "Payment submitted" : "No payment to show"}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-600">
        {data
          ? "Your instruction has been recorded for this prototype. No real funds are moved."
          : "Open this page right after confirming a payment, or start again from the payment flow."}
      </p>

      {data ? (
        <dl className="mt-8 space-y-4 rounded-lg border border-woods-200 bg-white p-5 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-600">Submitted</dt>
            <dd className="font-mono text-ink-900">
              {new Date(data.paidAt).toLocaleString("en-GB")}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-600">Payees</dt>
            <dd className="font-medium text-ink-900">{data.payeeCount}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-woods-100 pt-4">
            <dt className="text-ink-600">Total</dt>
            <dd className="text-lg font-semibold tabular-nums text-woods-900">
              {formatGBP(data.totalAmount)}
            </dd>
          </div>
        </dl>
      ) : null}

      <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Link
          href="/accounts"
          className="inline-flex items-center justify-center rounded-lg border border-woods-200 bg-white px-5 py-2.5 text-center text-sm font-semibold text-ink-900 hover:bg-woods-50"
        >
          Back to accounts
        </Link>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-lg bg-woods-800 px-5 py-2.5 text-center text-sm font-semibold text-white hover:bg-woods-900"
        >
          Make another payment
        </Link>
      </div>
    </div>
  );
}
