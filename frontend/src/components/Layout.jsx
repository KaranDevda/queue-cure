import { NavLink, Outlet } from 'react-router-dom';

export default function Layout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-healthcare-50 via-white to-slate-50">
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-healthcare-600 text-lg font-bold text-white shadow-sm">
              Q
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                Queue Cure
              </h1>
              <p className="text-xs text-slate-500">Real-time clinic queue management</p>
            </div>
          </div>

          <nav className="flex gap-1 rounded-xl bg-slate-100 p-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `rounded-lg px-4 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-white text-healthcare-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`
              }
            >
              Reception
            </NavLink>
            <NavLink
              to="/waiting"
              className={({ isActive }) =>
                `rounded-lg px-4 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-white text-healthcare-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`
              }
            >
              Waiting Room
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
