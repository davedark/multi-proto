import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Accounts — Woods",
  description: "Woods accounts overview (prototype)",
};

export default function AccountsPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 py-16 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-woods-700">
        Woods Private Banking
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink-900">Accounts</h1>
      <p className="mt-3 text-sm text-ink-600">
        This placeholder stands in for your main banking home. In a full product, balances and
        recent activity would appear here.
      </p>
      <div className="mt-10 rounded-lg border border-woods-200 bg-white p-5">
        <p className="text-sm font-medium text-ink-900">Business current</p>
        <p className="mt-1 font-mono text-sm text-ink-600">12-34-56 / 00 11 22 33</p>
      </div>
      <Link
        href="/"
        className="mt-8 inline-flex w-fit rounded-lg bg-woods-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-woods-900"
      >
        Payments
      </Link>
    </main>
  );
}
