import { useEffect, useState } from 'react';
import { api } from './lib/api';

type Business = { id: string; name: string };

export default function App() {
  const [businesses, setBusinesses] = useState<Business[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Business[]>('/businesses')
      .then(setBusinesses)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">InvoiceFlow</h1>
      {error && <p className="mt-4 text-red-600">Error: {error}</p>}
      {!error && !businesses && <p className="mt-4">Loading…</p>}
      {businesses && (
        <ul className="mt-4 list-disc pl-5">
          {businesses.map((b) => (
            <li key={b.id}>{b.name}</li>
          ))}
        </ul>
      )}
    </main>
  );
}