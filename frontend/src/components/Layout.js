import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const NAV_ITEMS = [
  { to: '/dashboard',      label: 'Dashboard',      icon: '📊', roles: ['admin', 'volunteer'] },
  { to: '/beneficiaries',  label: 'Beneficiaries',  icon: '👥', roles: ['admin', 'volunteer'] },
  { to: '/distributions',  label: 'Distributions',  icon: '📦', roles: ['admin', 'volunteer'] },
  { to: '/scan',           label: 'Scan QR Code',   icon: '📷', roles: ['admin', 'volunteer'] },
  { to: '/public',         label: 'Public View',    icon: '🌐', roles: ['admin', 'volunteer'] },
];

const Layout = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.info('Logged out successfully');
    navigate('/login');
  };

  const allowedNav = NAV_ITEMS.filter(item => item.roles.includes(user?.role));

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-100">
        <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-white text-lg font-bold">
          ⛑️
        </div>
        <div>
          <div className="font-bold text-gray-900 text-sm leading-tight">ReliefChain</div>
          <div className="text-xs text-gray-400">Transparent Aid</div>
        </div>
      </div>

      {/* User info */}
      <div className="px-4 py-4 border-b border-gray-100">
        <div className="bg-blue-50 rounded-xl px-4 py-3">
          <div className="text-xs text-blue-500 font-medium uppercase tracking-wide">Signed in as</div>
          <div className="font-semibold text-gray-900 text-sm mt-0.5 truncate">{user?.name}</div>
          <div className="flex items-center gap-1.5 mt-1">
            <span className={`badge text-xs ${
              user?.role === 'admin'     ? 'badge-blue' :
              user?.role === 'volunteer' ? 'badge-green' : 'badge-gray'
            }`}>
              {user?.role?.toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {allowedNav.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <span className="text-lg">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}

        {isAdmin && (
          <>
            <div className="pt-3 pb-1 px-4">
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Admin</div>
            </div>
            <NavLink to="/beneficiaries/new" onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="text-lg">➕</span>
              <span>Register Beneficiary</span>
            </NavLink>
          </>
        )}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-gray-100">
        <button onClick={handleLogout} className="nav-link w-full text-red-500 hover:bg-red-50 hover:text-red-600">
          <span className="text-lg">🚪</span>
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-100 flex-shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-white z-50 overflow-y-auto">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile topbar */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-gray-100">
          <button onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="font-bold text-gray-900">⛑️ ReliefChain</div>
          <div className="w-9" />
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
