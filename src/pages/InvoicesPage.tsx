import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatNaira } from '../lib/money';
import type { Invoice, Paginated } from '../lib/types';
import StatusBadge from '../components/StatusBadge';
import { Link } from 'react-router-dom';

const PAGE_SIZE = 10;

export default function InvoicesPage() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Paginated<Invoice> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    api<Paginated<Invoice>>(`/invoices?page=${page}&limit=${PAGE_SIZE}`)
      .then((r) => {
        if (!cancelled) {
          setResult(r);
          setError(null);
        }
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, [page]);

  if (error) return <p className="text-red-600">Error: {error}</p>;
  if (!result) return <p>Loading…</p>;

  const { data, pagination } = result;

  return (
    <section>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Invoices</h1>
        <Link to="/invoices/new" className="rounded bg-blue-700 px-4 py-2 text-sm text-white">
          New invoice
        </Link>
      </div>

      {data.length === 0 ? (
        <p className="text-gray-600">No invoices yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Business</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Due</th>
              </tr>
            </thead>
            <tbody>
              {data.map((invoice) => (
                <tr key={invoice.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">
                    <Link to={`/invoices/${invoice.id}`} className="text-blue-700 hover:underline">
                      {invoice.invoiceNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{invoice.business?.name ?? '—'}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={invoice.status} />
                  </td>
                  <td className="px-4 py-3 text-right">{formatNaira(invoice.totalAmount)}</td>
                  <td className="px-4 py-3">
                    {new Date(invoice.dueDate).toLocaleDateString('en-NG', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
        <span>
          Page {pagination.page} of {Math.max(pagination.totalPages, 1)} · {pagination.total}{' '}
          invoices
        </span>
        <div className="flex gap-2">
          <button
            className="rounded border bg-white px-3 py-1 disabled:opacity-40"
            disabled={!pagination.hasPreviousPage}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <button
            className="rounded border bg-white px-3 py-1 disabled:opacity-40"
            disabled={!pagination.hasNextPage}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}