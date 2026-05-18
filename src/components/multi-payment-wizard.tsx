"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { persistPaymentConfirmation } from "@/lib/payment-confirmation";
import { PAYEES, type Payee } from "@/data/payees";

const PAGE_SIZE = 10;

/** Payments must be strictly more than £0.10 */
const MIN_AMOUNT_GBP = 0.1;

type Step = 1 | 2 | 3;
type DateMode = "now" | "single" | "perPayee";

function formatSortAccount(p: Payee) {
  return `${p.sortCode} · ${p.accountNumber}`;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function parseAmount(value: string): number {
  const n = Number.parseFloat(value.replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function validateStep2Amount(raw: string | undefined): string | null {
  if (raw === undefined || raw.trim() === "") {
    return "Enter an amount.";
  }
  const n = Number.parseFloat(raw.replace(/,/g, "").trim());
  if (!Number.isFinite(n)) {
    return "Enter a valid amount.";
  }
  if (n <= MIN_AMOUNT_GBP) {
    return "Amount must be more than £0.10.";
  }
  return null;
}

function formatGBP(n: number) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(n);
}

function payeeById(id: string): Payee | undefined {
  return PAYEES.find((p) => p.id === id);
}

export function MultiPaymentWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [page, setPage] = useState(0);

  const [tableSelected, setTableSelected] = useState<Set<string>>(() => new Set());
  const [batchOrder, setBatchOrder] = useState<string[]>([]);

  const [dateMode, setDateMode] = useState<DateMode>("now");
  const [singleDate, setSingleDate] = useState(todayISO);
  const [perPayeeDates, setPerPayeeDates] = useState<Record<string, string>>({});

  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [references, setReferences] = useState<Record<string, string>>({});
  const [amountErrors, setAmountErrors] = useState<Record<string, string>>({});

  const totalPages = Math.ceil(PAYEES.length / PAGE_SIZE);
  const pageRows = useMemo(() => {
    const start = page * PAGE_SIZE;
    return PAYEES.slice(start, start + PAGE_SIZE);
  }, [page]);

  const batchPayees = useMemo(
    () => batchOrder.map((id) => payeeById(id)).filter(Boolean) as Payee[],
    [batchOrder],
  );

  const selectedCount = tableSelected.size;
  const showMultiMenu = selectedCount > 1;

  function toggleRow(id: string) {
    setTableSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function togglePageRows(checked: boolean) {
    setTableSelected((prev) => {
      const next = new Set(prev);
      for (const p of pageRows) {
        if (checked) next.add(p.id);
        else next.delete(p.id);
      }
      return next;
    });
  }

  const pageAllSelected =
    pageRows.length > 0 && pageRows.every((p) => tableSelected.has(p.id));
  const pageSomeSelected = pageRows.some((p) => tableSelected.has(p.id));

  const headerCheckboxRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = headerCheckboxRef.current;
    if (!el) return;
    el.indeterminate = !pageAllSelected && pageSomeSelected;
  }, [pageAllSelected, pageSomeSelected]);

  function addSelectionToBatch() {
    if (tableSelected.size === 0) return;
    setBatchOrder((prev) => {
      const next = [...prev];
      for (const id of tableSelected) {
        if (!next.includes(id)) next.push(id);
      }
      return next;
    });
    setTableSelected(new Set());
  }

  function cancelSelectionMenu() {
    setTableSelected(new Set());
  }

  function removeFromBatch(id: string) {
    setBatchOrder((prev) => prev.filter((x) => x !== id));
    setAmounts((a) => {
      const { [id]: _, ...rest } = a;
      return rest;
    });
    setReferences((r) => {
      const { [id]: _, ...rest } = r;
      return rest;
    });
    setPerPayeeDates((d) => {
      const { [id]: _, ...rest } = d;
      return rest;
    });
    setAmountErrors((e) => {
      const { [id]: _, ...rest } = e;
      return rest;
    });
  }

  function goStep2() {
    if (batchOrder.length === 0) return;
    setAmountErrors({});
    setReferences((prev) => {
      const next = { ...prev };
      for (const id of batchOrder) {
        const p = payeeById(id);
        if (p && next[id] === undefined) next[id] = p.reference;
      }
      return next;
    });
    setAmounts((prev) => {
      const next = { ...prev };
      for (const id of batchOrder) {
        if (next[id] === undefined) next[id] = "";
      }
      return next;
    });
    setPerPayeeDates((prev) => {
      const next = { ...prev };
      for (const id of batchOrder) {
        if (next[id] === undefined) next[id] = singleDate;
      }
      return next;
    });
    setStep(2);
  }

  function goToReview() {
    const nextErrors: Record<string, string> = {};
    for (const id of batchOrder) {
      const err = validateStep2Amount(amounts[id]);
      if (err) nextErrors[id] = err;
    }
    setAmountErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setStep(3);
  }

  function effectiveDateForPayee(id: string): string {
    if (dateMode === "now") return todayISO();
    if (dateMode === "single") return singleDate;
    return perPayeeDates[id] ?? todayISO();
  }

  const totalAmount = useMemo(() => {
    return batchOrder.reduce((sum, id) => sum + parseAmount(amounts[id] ?? "0"), 0);
  }, [batchOrder, amounts]);

  function confirmPay() {
    persistPaymentConfirmation({
      paidAt: new Date().toISOString(),
      totalAmount,
      payeeCount: batchPayees.length,
    });
    router.push("/payment/confirmation");
  }

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-5xl flex-col px-4 pb-32 pt-10 sm:px-6 lg:px-8">
      <header className="mb-10 flex flex-col gap-6 border-b border-woods-200/80 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-woods-700">
            Woods Private Banking
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-woods-950 sm:text-4xl">
            Multi payee payment
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-600">
            Send one instruction to multiple UK accounts. Select trusted payees, set timing and
            references, then review before authorising.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-woods-200 bg-white px-4 py-3">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-woods-500 ring-4 ring-woods-100" />
          <div>
            <p className="text-xs font-medium text-ink-500">Business current</p>
            <p className="font-mono text-sm text-ink-900">12-34-56 / 00 11 22 33</p>
          </div>
        </div>
      </header>

      <ol className="mb-10 grid gap-3 sm:grid-cols-3" aria-label="Payment steps">
        {[
          { n: 1, label: "Choose who to pay" },
          { n: 2, label: "Payment details" },
          { n: 3, label: "Review and pay" },
        ].map((s) => {
          const active = step === s.n;
          const done = step > s.n;
          return (
            <li
              key={s.n}
              className={[
                "flex items-center gap-3 rounded-lg border px-4 py-3 transition",
                active
                  ? "border-woods-600 bg-white"
                  : done
                    ? "border-woods-200 bg-woods-50"
                    : "border-woods-100 bg-white",
              ].join(" ")}
            >
              <span
                className={[
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                  active
                    ? "bg-woods-700 text-white"
                    : done
                      ? "bg-woods-200 text-woods-900"
                      : "bg-woods-100 text-woods-700",
                ].join(" ")}
              >
                {done ? "✓" : s.n}
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-woods-800">
                  Step {s.n}
                </p>
                <p className="text-sm font-medium text-ink-900">{s.label}</p>
              </div>
            </li>
          );
        })}
      </ol>

      {step === 1 && (
        <section className="space-y-6" aria-labelledby="step1-heading">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="step1-heading" className="text-lg font-semibold text-ink-900">
                Choose who to pay
              </h2>
              <p className="text-sm text-ink-600">
                {PAYEES.length} saved payees · select one or more rows, then add them to this
                payment.
              </p>
            </div>
            {batchPayees.length > 0 && (
              <button
                type="button"
                onClick={goStep2}
                className="inline-flex items-center justify-center rounded-lg bg-woods-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-woods-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woods-700"
              >
                Continue to payment details
              </button>
            )}
          </div>

          {batchPayees.length > 0 && (
            <div className="rounded-lg border border-woods-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-woods-800">
                Payees in this payment ({batchPayees.length})
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {batchPayees.map((p) => (
                  <li
                    key={p.id}
                    className="inline-flex items-center gap-2 rounded-full border border-woods-200 bg-woods-50 px-3 py-1 text-sm text-ink-800"
                  >
                    <span className="max-w-[200px] truncate font-medium">{p.name}</span>
                    <button
                      type="button"
                      onClick={() => removeFromBatch(p.id)}
                      className="rounded-full p-1 text-ink-500 hover:bg-woods-100 hover:text-ink-900"
                      aria-label={`Remove ${p.name} from payment`}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="overflow-hidden rounded-lg border border-woods-200 bg-white">
            <div className="flex flex-col gap-3 border-b border-woods-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-medium text-ink-800">Saved payees</p>
              <div className="flex items-center gap-2 text-xs text-ink-600">
                <span>
                  Page {page + 1} of {totalPages}
                </span>
                <div className="inline-flex rounded-lg border border-woods-200 bg-woods-50 p-0.5">
                  <button
                    type="button"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="rounded-md px-2 py-1 font-medium text-ink-800 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages - 1}
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    className="rounded-md px-2 py-1 font-medium text-ink-800 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left text-sm">
                <thead className="bg-woods-50/90 text-xs font-semibold uppercase tracking-wide text-woods-900">
                  <tr>
                    <th scope="col" className="w-12 px-4 py-3">
                      <span className="sr-only">Select</span>
                      <input
                        ref={headerCheckboxRef}
                        type="checkbox"
                        className="h-4 w-4 rounded border-woods-300 text-woods-700 focus:ring-woods-600"
                        checked={pageAllSelected}
                        onChange={(e) => togglePageRows(e.target.checked)}
                        aria-label="Select all on this page"
                      />
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Payee name
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Sort code / account number
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Reference
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-woods-100">
                  {pageRows.map((p) => {
                    const checked = tableSelected.has(p.id);
                    return (
                      <tr
                        key={p.id}
                        className={checked ? "bg-woods-50/70" : "bg-white hover:bg-woods-50/40"}
                      >
                        <td className="px-4 py-3 align-middle">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-woods-300 text-woods-700 focus:ring-woods-600"
                            checked={checked}
                            onChange={() => toggleRow(p.id)}
                            aria-label={`Select ${p.name}`}
                          />
                        </td>
                        <td className="px-4 py-3 font-medium text-ink-900">{p.name}</td>
                        <td className="px-4 py-3 font-mono text-xs text-ink-700 sm:text-sm">
                          {formatSortAccount(p)}
                        </td>
                        <td className="px-4 py-3 text-ink-700">{p.reference}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {selectedCount === 1 && (
            <div
              className="flex flex-col gap-3 rounded-lg border border-dashed border-woods-300 bg-woods-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              role="status"
            >
              <p className="text-sm text-ink-700">
                <span className="font-semibold text-ink-900">1 payee selected.</span> Add them to
                this payment to continue.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={addSelectionToBatch}
                  className="rounded-xl bg-woods-700 px-4 py-2 text-sm font-semibold text-white hover:bg-woods-800"
                >
                  Add payee to payment
                </button>
                <button
                  type="button"
                  onClick={cancelSelectionMenu}
                  className="rounded-xl border border-woods-300 bg-white px-4 py-2 text-sm font-semibold text-ink-800 hover:bg-woods-50"
                >
                  Clear selection
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {step === 2 && (
        <section className="space-y-8" aria-labelledby="step2-heading">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="step2-heading" className="text-lg font-semibold text-ink-900">
                Add payment details
              </h2>
              <p className="text-sm text-ink-600">
                Set when funds should leave Woods. Each amount must be more than £0.10; reference is
                optional.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-xl border border-woods-200 bg-white px-4 py-2 text-sm font-semibold text-ink-800 hover:bg-woods-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={goToReview}
                className="rounded-xl bg-woods-800 px-4 py-2 text-sm font-semibold text-white hover:bg-woods-900"
              >
                Continue to review
              </button>
            </div>
          </div>

          <fieldset className="rounded-lg border border-woods-200 bg-white p-5">
            <legend className="px-1 text-sm font-semibold text-ink-900">Payment date</legend>
            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              <label className="flex cursor-pointer gap-3 rounded-lg border border-woods-100 bg-woods-50 p-4 hover:border-woods-300 has-[:checked]:border-woods-600 has-[:checked]:bg-white">
                <input
                  type="radio"
                  name="dateMode"
                  className="mt-1 text-woods-700 focus:ring-woods-600"
                  checked={dateMode === "now"}
                  onChange={() => setDateMode("now")}
                />
                <span>
                  <span className="block text-sm font-semibold text-ink-900">Now</span>
                  <span className="mt-1 block text-xs text-ink-600">
                    Send with today&apos;s value date where scheme rules allow.
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer gap-3 rounded-lg border border-woods-100 bg-woods-50 p-4 hover:border-woods-300 has-[:checked]:border-woods-600 has-[:checked]:bg-white">
                <input
                  type="radio"
                  name="dateMode"
                  className="mt-1 text-woods-700 focus:ring-woods-600"
                  checked={dateMode === "single"}
                  onChange={() => setDateMode("single")}
                />
                <span>
                  <span className="block text-sm font-semibold text-ink-900">Select date</span>
                  <span className="mt-1 block text-xs text-ink-600">
                    One value date for every payee in this batch.
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer gap-3 rounded-lg border border-woods-100 bg-woods-50 p-4 hover:border-woods-300 has-[:checked]:border-woods-600 has-[:checked]:bg-white">
                <input
                  type="radio"
                  name="dateMode"
                  className="mt-1 text-woods-700 focus:ring-woods-600"
                  checked={dateMode === "perPayee"}
                  onChange={() => setDateMode("perPayee")}
                />
                <span>
                  <span className="block text-sm font-semibold text-ink-900">
                    Different dates per payee
                  </span>
                  <span className="mt-1 block text-xs text-ink-600">
                    Choose a value date alongside each amount.
                  </span>
                </span>
              </label>
            </div>

            {dateMode === "single" && (
              <div className="mt-5 flex flex-wrap items-end gap-3">
                <label className="text-sm font-medium text-ink-800">
                  Value date
                  <input
                    type="date"
                    value={singleDate}
                    onChange={(e) => setSingleDate(e.target.value)}
                    className="mt-1 block rounded-md border border-woods-200 bg-white px-3 py-2 font-mono text-sm text-ink-900 focus:border-woods-600 focus:outline-none focus:ring-1 focus:ring-woods-500"
                  />
                </label>
              </div>
            )}
          </fieldset>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-ink-900">Payees</h3>
            <ul className="space-y-4">
              {batchPayees.map((p) => (
                <li
                  key={p.id}
                  className="rounded-lg border border-woods-200 bg-white p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <p className="font-semibold text-ink-900">{p.name}</p>
                      <p className="mt-1 font-mono text-xs text-ink-600 sm:text-sm">
                        {formatSortAccount(p)}
                      </p>
                    </div>
                    {dateMode === "perPayee" && (
                      <label className="text-sm font-medium text-ink-800 lg:text-right">
                        Value date
                        <input
                          type="date"
                          value={perPayeeDates[p.id] ?? todayISO()}
                          onChange={(e) =>
                            setPerPayeeDates((d) => ({ ...d, [p.id]: e.target.value }))
                          }
                          className="mt-1 block rounded-md border border-woods-200 bg-white px-3 py-2 font-mono text-sm text-ink-900 focus:border-woods-600 focus:outline-none focus:ring-1 focus:ring-woods-500 lg:ml-auto"
                        />
                      </label>
                    )}
                  </div>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-medium text-ink-800">
                      Reference{" "}
                      <span className="font-normal text-ink-500">(optional)</span>
                      <input
                        type="text"
                        value={references[p.id] ?? ""}
                        onChange={(e) =>
                          setReferences((r) => ({
                            ...r,
                            [p.id]: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-md border border-woods-200 bg-white px-3 py-2 text-sm text-ink-900 focus:border-woods-600 focus:outline-none focus:ring-1 focus:ring-woods-500"
                      />
                    </label>
                    <div>
                      <label
                        htmlFor={`amount-${p.id}`}
                        className="text-sm font-medium text-ink-800"
                      >
                        Amount (GBP)
                      </label>
                      <input
                        id={`amount-${p.id}`}
                        inputMode="decimal"
                        type="text"
                        placeholder="0.00"
                        autoComplete="off"
                        aria-invalid={amountErrors[p.id] ? "true" : "false"}
                        aria-describedby={
                          amountErrors[p.id] ? `amount-error-${p.id}` : undefined
                        }
                        value={amounts[p.id] ?? ""}
                        onChange={(e) => {
                          const v = e.target.value;
                          setAmounts((a) => ({
                            ...a,
                            [p.id]: v,
                          }));
                          setAmountErrors((prev) => {
                            if (!(p.id in prev)) return prev;
                            const { [p.id]: _removed, ...rest } = prev;
                            return rest;
                          });
                        }}
                        onBlur={() => {
                          const err = validateStep2Amount(amounts[p.id]);
                          setAmountErrors((prev) => {
                            if (!err) {
                              const { [p.id]: _r, ...rest } = prev;
                              return rest;
                            }
                            return { ...prev, [p.id]: err };
                          });
                        }}
                        className={[
                          "mt-1 w-full rounded-md border bg-white px-3 py-2 font-mono text-sm text-ink-900 focus:outline-none focus:ring-1",
                          amountErrors[p.id]
                            ? "border-red-500 focus:border-red-600 focus:ring-red-500"
                            : "border-woods-200 focus:border-woods-600 focus:ring-woods-500",
                        ].join(" ")}
                      />
                      {amountErrors[p.id] ? (
                        <p
                          id={`amount-error-${p.id}`}
                          className="mt-1.5 text-sm text-red-600"
                          role="alert"
                        >
                          {amountErrors[p.id]}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="space-y-8" aria-labelledby="step3-heading">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="step3-heading" className="text-lg font-semibold text-ink-900">
                Review and pay
              </h2>
              <p className="text-sm text-ink-600">
                Check every line before authorising. This prototype does not move real money.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-xl border border-woods-200 bg-white px-4 py-2 text-sm font-semibold text-ink-800 hover:bg-woods-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={confirmPay}
                className="rounded-xl bg-woods-800 px-4 py-2 text-sm font-semibold text-white hover:bg-woods-900"
              >
                Confirm and pay
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-lg border border-woods-200 bg-white p-5 lg:col-span-2">
              <h3 className="text-sm font-semibold text-ink-900">Payment lines</h3>
              <ul className="mt-4 divide-y divide-woods-100">
                {batchPayees.map((p) => (
                  <li key={p.id} className="flex flex-col gap-2 py-4 first:pt-0 sm:flex-row sm:justify-between">
                    <div>
                      <p className="font-medium text-ink-900">{p.name}</p>
                      <p className="mt-0.5 font-mono text-xs text-ink-600">
                        {formatSortAccount(p)}
                      </p>
                      <p className="mt-1 text-xs text-ink-600">
                        Ref: <span className="font-medium text-ink-800">{references[p.id]}</span>
                      </p>
                      <p className="mt-1 text-xs text-ink-600">
                        Value date:{" "}
                        <span className="font-mono font-medium text-ink-800">
                          {effectiveDateForPayee(p.id)}
                        </span>
                      </p>
                    </div>
                    <p className="text-right text-base font-semibold text-woods-900">
                      {formatGBP(parseAmount(amounts[p.id] ?? "0"))}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <aside className="space-y-4 rounded-lg border border-woods-800 bg-woods-900 p-5 text-woods-50">
              <p className="text-xs font-semibold uppercase tracking-wide text-woods-200">
                Summary
              </p>
              <p className="text-3xl font-semibold tabular-nums tracking-tight text-white">
                {formatGBP(totalAmount)}
              </p>
              <dl className="space-y-2 text-sm text-woods-100">
                <div className="flex justify-between gap-4">
                  <dt>Payees</dt>
                  <dd className="font-medium text-white">{batchPayees.length}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>Date mode</dt>
                  <dd className="text-right font-medium text-white">
                    {dateMode === "now"
                      ? "Immediate"
                      : dateMode === "single"
                        ? "Single date"
                        : "Per payee"}
                  </dd>
                </div>
              </dl>
            </aside>
          </div>
        </section>
      )}

      {showMultiMenu && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-4"
          role="dialog"
          aria-label="Selection actions"
        >
          <div className="pointer-events-auto flex w-full max-w-lg flex-col gap-3 rounded-lg border border-woods-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-800">
              <span className="font-semibold text-ink-900">{selectedCount} payees selected</span>
              <span className="hidden sm:inline"> — </span>
              <span className="block text-ink-600 sm:inline">
                Add them to this payment or cancel the selection.
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={addSelectionToBatch}
                className="flex-1 rounded-xl bg-woods-800 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-woods-900 sm:flex-none"
              >
                Add to multi payment
              </button>
              <button
                type="button"
                onClick={cancelSelectionMenu}
                className="flex-1 rounded-xl border border-woods-200 bg-white px-4 py-2 text-center text-sm font-semibold text-ink-800 hover:bg-woods-50 sm:flex-none"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="mt-auto border-t border-woods-200/80 pt-8 text-xs text-ink-500">
        <p>
          Woods is a fictitious brand for design exploration. FCA authorisation simulated. Customer
          funds protected in line with UK banking norms in this prototype narrative only.
        </p>
      </footer>
    </div>
  );
}
