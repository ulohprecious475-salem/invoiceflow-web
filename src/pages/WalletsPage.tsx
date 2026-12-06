import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../lib/api';
import { formatNaira, nairaToKobo } from '../lib/money';
import type { Account, Business } from '../lib/types';

const TYPES = [
  { value: 'CUSTOMER_WALLET', label: 'Customer wallet (payer)' },
  { value: 'BUSINESS_WALLET', label: 'Business wallet (recipient)' },
  { value: 'SYSTEM_CLEARING', label: 'System clearing' },
];

const inputClass = 'w-full rounded border bg-white px-2 py-1.5 text-sm';

function AccountRow({
  account,
  amount,
  onAmountChange,
  onFund,
}: {
  account: Account;
  amount: string;
  onAmountChange: (value: string) => void;
  onFund: () => void;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div>
        <p className="text-sm font-medium">{account.name}</p>
        <p className="text-xs text-gray-500">{account.type.replace('_', ' ')}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm">{formatNaira(account.balance)}</span>
        {account.type === 'CUSTOMER_WALLET' && (
          <div className="flex gap-2">
            <input
              className="w-28 rounded border bg-white px-2 py-1 text-sm"
              placeholder="Fund (₦)"
              inputMode="decimal"
              value={amount}
              onChange={(e) => onAmountChange(e.target.value)}
            />
            <button
              type="button"
              className="rounded bg-green-600 px-3 py-1 text-sm text-white"
              onClick={onFund}
            >
              Fund
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

export default function WalletsPage() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [bName, setBName] = useState('');
  const [bEmail, setBEmail] = useState('');
  const [bPhone, setBPhone] = useState('');
  const [bTax, setBTax] = useState('');

  const [aBusiness, setABusiness] = useState('');
  const [aType, setAType] = useState('CUSTOMER_WALLET');
  const [aName, setAName] = useState('');

  const [fundAmounts, setFundAmounts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const [b, a] = await Promise.all([
      api<Business[]>('/businesses'),
      api<Account[]>('/accounts'),
    ]);
    setBusinesses(b);
    setAccounts(a);
    setABusiness((current) => current || b[0]?.id || '');
  }, []);

  useEffect(() => {
    load().catch((e: Error) => setError(e.message));
  }, [load]);

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    }
  }

  function createBusiness(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      await api('/businesses', {
        method: 'POST',
        body: {
          name: bName.trim(),
          email: bEmail.trim(),
          phone: bPhone.trim(),
          taxIdentificationNumber: bTax.trim(),
          defaultCurrency: 'NGN',
        },
      });
      setBName('');
      setBEmail('');
      setBPhone('');
      setBTax('');
    });
  }

  function createAccount(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      await api('/accounts', {
        method: 'POST',
        body: {
          businessId: aBusiness,
          type: aType,
          currency: 'NGN',
          name: aName.trim(),
        },
      });
      setAName('');
    });
  }

  function fund(accountId: string) {
    const kobo = nairaToKobo(fundAmounts[accountId] ?? '');
    if (!kobo) {
      setError('Enter a valid amount to fund, for example 100000');
      return;
    }
    run(async () => {
      await api(`/accounts/${accountId}/fund`, {
        method: 'POST',
        body: { amountKobo: kobo },
      });
      setFundAmounts((c) => ({ ...c, [accountId]: '' }));
    });
  }

  const hasClearing = accounts.some((a) => a.type === 'SYSTEM_CLEARING');
  const systemAccounts = accounts.filter((a) => !a.businessId);

  return (
    <section className="space-y-10">
      <h1 className="text-2xl font-bold">Businesses and wallets</h1>

      {error && <p className="text-sm text-red-600">Error: {error}</p>}

      {!hasClearing && (
        <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          No system clearing account exists yet. Payments and funding need one, so create a
          &quot;System clearing&quot; account below.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={createBusiness} className="space-y-3 rounded-lg border bg-white p-4">
          <h2 className="font-semibold">New business</h2>
          <input className={inputClass} placeholder="Name" value={bName} onChange={(e) => setBName(e.target.value)} />
          <input className={inputClass} placeholder="Email" value={bEmail} onChange={(e) => setBEmail(e.target.value)} />
          <input className={inputClass} placeholder="Phone, e.g. +2348012345678" value={bPhone} onChange={(e) => setBPhone(e.target.value)} />
          <input className={inputClass} placeholder="Tax identification number" value={bTax} onChange={(e) => setBTax(e.target.value)} />
          <button type="submit" className="rounded bg-blue-700 px-4 py-2 text-sm text-white">
            Create business
          </button>
        </form>

        <form onSubmit={createAccount} className="space-y-3 rounded-lg border bg-white p-4">
          <h2 className="font-semibold">New account</h2>
          <select className={inputClass} value={aBusiness} onChange={(e) => setABusiness(e.target.value)}>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select className={inputClass} value={aType} onChange={(e) => setAType(e.target.value)}>
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <input className={inputClass} placeholder="Account name" value={aName} onChange={(e) => setAName(e.target.value)} />
          <button
            type="submit"
            disabled={!aBusiness}
            className="rounded bg-blue-700 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            Create account
          </button>
        </form>
      </div>

      {businesses.map((b) => (
        <div key={b.id}>
          <h2 className="mb-2 text-lg font-semibold">{b.name}</h2>
          <ul className="divide-y rounded-lg border bg-white px-4">
            {accounts
              .filter((a) => a.businessId === b.id)
              .map((a) => (
                <AccountRow
                  key={a.id}
                  account={a}
                  amount={fundAmounts[a.id] ?? ''}
                  onAmountChange={(value) => setFundAmounts((c) => ({ ...c, [a.id]: value }))}
                  onFund={() => fund(a.id)}
                />
              ))}
          </ul>
        </div>
      ))}

      {systemAccounts.length > 0 && (
        <div>
          <h2 className="mb-2 text-lg font-semibold">System accounts</h2>
          <ul className="divide-y rounded-lg border bg-white px-4">
            {systemAccounts.map((a) => (
              <AccountRow
                key={a.id}
                account={a}
                amount={fundAmounts[a.id] ?? ''}
                onAmountChange={(value) => setFundAmounts((c) => ({ ...c, [a.id]: value }))}
                onFund={() => fund(a.id)}
              />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}