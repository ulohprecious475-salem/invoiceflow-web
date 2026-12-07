import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { clearToken } from '../lib/api';

export default function Layout() {
  const navigate = useNavigate();

  const logout = () => {
    clearToken();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-8 px-6 py-4">
          <span className="text-lg font-bold">InvoiceFlow</span>
          <nav className="flex gap-4 text-sm">
            {[
              { to: '/invoices', label: 'Invoices' },
              { to: '/wallets', label: 'Wallets' },
            ].map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  isActive ? 'font-semibold text-blue-700' : 'text-gray-600 hover:text-gray-900'
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <button
            onClick={logout}
            className="ml-auto text-sm text-gray-600 hover:text-gray-900"
          >
            Logout
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}