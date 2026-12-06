import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { formatNaira, nairaToKobo } from '../lib/money';
import type { Business } from '../lib/types';

type Line = { description: string; quantity: string; unitPrice: string; taxRate: string };

const emptyLine = (): Line => ({
  description: '',
  quantity: '1',
  unitPrice: '',
  taxRate: '7.5',
});

export default function NewInvoicePage() {
  const navigate = useNavigate();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [businessId, setBusinessId] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [lines, setLines] = useState<Line[]>([emptyLine()]);
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Business[]>('/businesses')
      .then((list) => {
        setBusinesses(list);
        setBusinessId(list[0]?.id ?? '');
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  function updateLine(index: number, patch: Partial<Line>) {
    setLines((current) => current.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }

  // Estimate in kobo, so the preview never uses floating-point money maths.
  let subtotal = 0n;
  let tax = 0n;
  for (const l of lines) {
    const unit = nairaToKobo(l.unitPrice || '0');
    const qty = Number.parseInt(l.quantity, 10);
    const rate = Number.parseFloat(l.taxRate || '0');
    if (!unit || !Number.isInteger(qty) || qty < 1 || Number.isNaN(rate)) continue;
    const lineTotal = BigInt(unit) * BigInt(qty);
    subtotal += lineTotal;
    tax += (lineTotal * BigInt(Math.round(rate * 100))) / 10000n;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!businessId) return setError('Choose a business');
    if (!invoiceNumber.trim()) return setError('Enter an invoice number');
    if (!dueDate) return setError('Choose a due date');

    const lineItems = [];
    for (const [i, l] of lines.entries()) {
      const unit = Number(l.unitPrice);
      const qty = Number.parseInt(l.quantity, 10);
      const rate = Number(l.taxRate);
      if (!l.description.trim() || !(unit > 0) || !(qty >= 1) || Number.isNaN(rate)) {
        return setError(`Check line ${i + 1}: description, quantity, price and tax are required`);
      }
      lineItems.push({
        description: l.description.trim(),
        quantity: qty,
        unitPrice: unit,
        taxRate: rate,
      });
    }

    setSubmitting(true);
    try {
      const res = await api<{ data: { id: string } }>('/invoices', {
        method: 'POST',
        idempotencyKey,
        body: {
          businessId,
          invoiceNumber: invoiceNumber.trim(),
          currency: 'NGN',
          dueDate,
          lineItems,
        },
      });
      navigate(`/invoices/${res.data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the invoice');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <Link to="/invoices" className="text-sm text-blue-700 hover:underline">
        ← All invoices
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-bold">New invoice</h1>

      <form onSubmit={submit} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-sm">
            <span className="mb-1 block text-gray-600">Business</span>
            <select
              className="w-full rounded border bg-white px-2 py-1.5"
              value={businessId}
              onChange={(e) => setBusinessId(e.target.value)}
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-gray-600">Invoice number</span>
            <input
              className="w-full rounded border bg-white px-2 py-1.5"
              placeholder="INV-0003"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-gray-600">Due date</span>
            <input
              type="date"
              className="w-full rounded border bg-white px-2 py-1.5"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </label>
        </div>

        <div>
          <h2 className="mb-2 text-lg font-semibold">Line items</h2>
          <div className="space-y-2">
            {lines.map((line, i) => (
              <div key={i} className="grid grid-cols-12 gap-2">
                <input
                  className="col-span-12 rounded border bg-white px-2 py-1.5 text-sm sm:col-span-5"
                  placeholder="Description"
                  value={line.description}
                  onChange={(e) => updateLine(i, { description: e.target.value })}
                />
                <input
                  className="col-span-3 rounded border bg-white px-2 py-1.5 text-sm sm:col-span-2"
                  placeholder="Qty"
                  inputMode="numeric"
                  value={line.quantity}
                  onChange={(e) => updateLine(i, { quantity: e.target.value })}
                />
                <input
                  className="col-span-5 rounded border bg-white px-2 py-1.5 text-sm sm:col-span-2"
                  placeholder="Unit price (₦)"
                  inputMode="decimal"
                  value={line.unitPrice}
                  onChange={(e) => updateLine(i, { unitPrice: e.target.value })}
                />
                <input
                  className="col-span-3 rounded border bg-white px-2 py-1.5 text-sm sm:col-span-2"
                  placeholder="Tax %"
                  inputMode="decimal"
                  value={line.taxRate}
                  onChange={(e) => updateLine(i, { taxRate: e.target.value })}
                />
                <button
                  type="button"
                  className="col-span-1 text-sm text-gray-500 hover:text-red-600 disabled:opacity-30"
                  disabled={lines.length === 1}
                  onClick={() => setLines((c) => c.filter((_, idx) => idx !== i))}
                  aria-label="Remove line"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="mt-3 text-sm text-blue-700 hover:underline"
            onClick={() => setLines((c) => [...c, emptyLine()])}
          >
            + Add line
          </button>
        </div>

        <dl className="ml-auto w-64 space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-600">Subtotal</dt>
            <dd>{formatNaira(subtotal.toString())}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-600">VAT (estimate)</dt>
            <dd>{formatNaira(tax.toString())}</dd>
          </div>
          <div className="flex justify-between border-t pt-1 font-semibold">
            <dt>Total</dt>
            <dd>{formatNaira((subtotal + tax).toString())}</dd>
          </div>
        </dl>

        {error && <p className="text-sm text-red-600">Error: {error}</p>}

        <button
          type="submit"
          disabled={submitting || businesses.length === 0}
          className="rounded bg-blue-700 px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {submitting ? 'Creating…' : 'Create invoice'}
        </button>
      </form>
    </section>
  );
}