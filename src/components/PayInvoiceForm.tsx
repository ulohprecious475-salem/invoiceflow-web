import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../lib/api';
import { formatNaira, nairaToKobo } from '../lib/money';
import type { Account, InvoiceDetail } from '../lib/types';

const RESERVING = ['COMPLETED', 'PROCESSING', 'INITIATED'];

export default function PayInvoiceForm({
  invoice,
  onPaid,
}: {
  invoice: InvoiceDetail;
  onPaid: () => void;
}) {
  const reserved = invoice.payments
    .filter((p) => RESERVING.includes(p.status))
    .reduce((total, p) => total + BigInt(p.amount), 0n);
  const outstanding = BigInt(invoice.totalAmount) - reserved;

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [payerId, setPayerId] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [amount, setAmount] = useState((Number(outstanding) / 100).toFixed(2));
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Account[]>(`/accounts?businessId=${invoice.businessId}`)
      .then((list) => {
        setAccounts(list);
        const payer = list.find(
          (a) => a.type === 'CUSTOMER_WALLET' && a.currency === invoice.currency,
        );
        const recipient = list.find(
          (a) => a.type === 'BUSINESS_WALLET' && a.currency === invoice.currency,
        );
        setPayerId(payer?.id ?? '');
        setRecipientId(recipient?.id ?? '');
      })
      .catch((e: Error) => setError(e.message));
  }, [invoice.businessId, invoice.currency]);

  const payers = accounts.filter(
    (a) => a.type === 'CUSTOMER_WALLET' && a.currency === invoice.currency,
  );
  const recipients = accounts.filter(
    (a) => a.type === 'BUSINESS_WALLET' && a.currency === invoice.currency,
  );

  if (outstanding <= 0n) {
    return (
      <p className="mb-4 text-sm text-gray-600">
        The full balance is covered by pending or completed payments.
      </p>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const kobo = nairaToKobo(amount);
    if (!kobo) {
      setError('Enter a valid amount, for example 53750.00');
      return;
    }
    if (BigInt(kobo) > outstanding) {
      setError(`The amount is more than the outstanding balance (${formatNaira(outstanding.toString())})`);
      return;
    }

    setSubmitting(true);
    try {
      await api('/payments', {
        method: 'POST',
        idempotencyKey,
        body: {
          invoiceId: invoice.id,
          payerAccountId: payerId,
          recipientAccountId: recipientId,
          amountKobo: kobo,
        },
      });
      setIdempotencyKey(crypto.randomUUID());
      onPaid();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
    } finally {
      setSubmitting(false);
    }
  }

  const noWallets = payers.length === 0 || recipients.length === 0;

  return (
    <form onSubmit={submit} className="mb-4 space-y-3 rounded-lg border bg-white p-4">
      <h3 className="font-medium">
        Pay this invoice · outstanding {formatNaira(outstanding.toString())}
      </h3>

      {noWallets ? (
        <p className="text-sm text-gray-600">
          This business needs a customer wallet and a business wallet first. Create them in
          Swagger for now.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm">
            <span className="mb-1 block text-gray-600">Pay from</span>
            <select
              className="w-full rounded border px-2 py-1.5"
              value={payerId}
              onChange={(e) => setPayerId(e.target.value)}
            >
              {payers.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({formatNaira(a.balance)})
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-gray-600">Pay to</span>
            <select
              className="w-full rounded border px-2 py-1.5"
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
            >
              {recipients.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-gray-600">Amount (₦)</span>
            <input
              className="w-full rounded border px-2 py-1.5"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              inputMode="decimal"
            />
          </label>
        </div>
      )}

      {error && <p className="text-sm text-red-600">Error: {error}</p>}

      <button
        type="submit"
        disabled={submitting || noWallets}
        className="rounded bg-blue-700 px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {submitting ? 'Submitting…' : 'Pay invoice'}
      </button>
    </form>
  );
}