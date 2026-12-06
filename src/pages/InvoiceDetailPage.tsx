import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { formatNaira } from '../lib/money';
import type { InvoiceDetail } from '../lib/types';
import StatusBadge from '../components/StatusBadge';
import PayInvoiceForm from '../components/PayInvoiceForm';

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setInvoice(await api<InvoiceDetail>(`/invoices/${id}`));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load invoice');
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function simulate(paymentId: string, action: 'settle' | 'fail') {
    setBusyId(paymentId);
    setActionError(null);
    try {
      await api(`/demo/payments/${paymentId}/${action}`, { method: 'POST' });
      await load();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusyId(null);
    }
  }

  if (error) return <p className="text-red-600">Error: {error}</p>;
  if (!invoice) return <p>Loading…</p>;

  return (
    <section className="space-y-8">
      <div>
        <Link to="/invoices" className="text-sm text-blue-700 hover:underline">
          ← All invoices
        </Link>
        <div className="mt-2 flex items-center gap-3">
          <h1 className="text-2xl font-bold">{invoice.invoiceNumber}</h1>
          <StatusBadge status={invoice.status} />
        </div>
        <p className="mt-1 text-sm text-gray-600">
          {invoice.business?.name} · Due {fmtDate(invoice.dueDate)}
          {invoice.nrsReference && ` · NRS ${invoice.nrsReference}`}
        </p>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Line items</h2>
        <div className="overflow-x-auto rounded-lg border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 text-right font-medium">Qty</th>
                <th className="px-4 py-3 text-right font-medium">Unit price</th>
                <th className="px-4 py-3 text-right font-medium">Tax</th>
                <th className="px-4 py-3 text-right font-medium">Line total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lineItems.map((item) => (
                <tr key={item.id} className="border-b last:border-0">
                  <td className="px-4 py-3">{item.description}</td>
                  <td className="px-4 py-3 text-right">{item.quantity}</td>
                  <td className="px-4 py-3 text-right">{formatNaira(item.unitPrice)}</td>
                  <td className="px-4 py-3 text-right">{item.taxRate}%</td>
                  <td className="px-4 py-3 text-right">{formatNaira(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="mt-3 ml-auto w-64 space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-600">Subtotal</dt>
            <dd>{formatNaira(invoice.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-600">VAT</dt>
            <dd>{formatNaira(invoice.taxTotal)}</dd>
          </div>
          <div className="flex justify-between border-t pt-1 font-semibold">
            <dt>Total</dt>
            <dd>{formatNaira(invoice.totalAmount)}</dd>
          </div>
        </dl>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Payments</h2>
        {actionError && <p className="mb-3 text-sm text-red-600">Error: {actionError}</p>}
                {(invoice.status === 'ISSUED' || invoice.status === 'PARTIALLY_PAID') && (
          <PayInvoiceForm
            key={`${invoice.payments.length}-${invoice.status}`}
            invoice={invoice}
            onPaid={load}
          />
        )}
        {invoice.payments.length === 0 ? (
          <p className="text-sm text-gray-600">No payments yet.</p>
        ) : (
          <ul className="space-y-3">
            {invoice.payments.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-white p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{formatNaira(p.amount)}</span>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    {fmtDateTime(p.createdAt)} · {p.providerReference}
                  </p>
                </div>
                {p.status === 'PROCESSING' && (
                  <div className="flex gap-2 text-sm">
                    <button
                      className="rounded bg-green-600 px-3 py-1 text-white disabled:opacity-50"
                      disabled={busyId === p.id}
                      onClick={() => simulate(p.id, 'settle')}
                    >
                      Simulate confirmation
                    </button>
                    <button
                      className="rounded border px-3 py-1 disabled:opacity-50"
                      disabled={busyId === p.id}
                      onClick={() => simulate(p.id, 'fail')}
                    >
                      Simulate failure
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Status history</h2>
        <ol className="space-y-3 border-l-2 border-gray-200 pl-4">
          {invoice.statusHistory.map((h) => (
            <li key={h.id}>
              <div className="flex items-center gap-2">
                <StatusBadge status={h.toStatus} />
                <span className="text-xs text-gray-500">{fmtDateTime(h.createdAt)}</span>
              </div>
              <p className="mt-1 text-sm text-gray-700">
                {h.reason}
                {h.changedBy && <span className="text-gray-500"> · {h.changedBy}</span>}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}