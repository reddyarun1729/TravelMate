import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Luggage,
  Compass,
  CalendarDays,
  Wallet,
  Vote,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import Logo from '../components/ui/Logo';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../hooks/useNotifications';
import { getInitials } from '../utils/formatters';

const SIDEBAR_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/trips', label: 'My Trips', icon: Luggage },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/itinerary', label: 'Itinerary', icon: CalendarDays },
  { to: '/expenses', label: 'Expenses', icon: Wallet },
  { to: '/polls', label: 'Group Polls', icon: Vote },
  { to: '/notifications', label: 'Notifications', icon: Bell, showBadge: true },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const MOBILE_TABS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/trips', label: 'Trips', icon: Luggage },
  { to: '/itinerary', label: 'Plan', icon: CalendarDays },
  { to: '/expenses', label: 'Split', icon: Wallet },
  { to: '/polls', label: 'Polls', icon: Vote },
];

export default function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [tabletDrawerOpen, setTabletDrawerOpen] = useState(false);
  const { user, profile, signOut } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Traveler';

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const renderNavLinks = (collapsed = false, onNavigate) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {SIDEBAR_ITEMS.map(({ to, label, icon: Icon, end, showBadge }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          title={collapsed ? label : undefined}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
              isActive
                ? 'bg-[#164E3B] text-white shadow-sm'
                : 'text-[#49544D] hover:bg-[#F1F4EE] hover:text-[#1D2420]'
            } ${collapsed ? 'justify-center px-2.5' : ''}`
          }
        >
          <div className="relative shrink-0">
            <Icon className="h-[18px] w-[18px]" />
            {showBadge && unreadCount > 0 && collapsed && (
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#F59E0B] ring-2 ring-white" />
            )}
          </div>
          {!collapsed && <span className="flex-1 truncate">{label}</span>}
          {!collapsed && showBadge && unreadCount > 0 && (
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#F59E0B] text-[#1D2420]">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F8F9F5] flex flex-col lg:flex-row">
      {/* Desktop Fixed / Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#E5E9E2] z-30 transition-all duration-200 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        <div className="h-18 px-4 flex items-center justify-between border-b border-[#E5E9E2]">
          {!sidebarCollapsed ? (
            <Logo to="/dashboard" size="sm" />
          ) : (
            <div className="mx-auto">
              <Logo to="/dashboard" size="sm" />
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label="Toggle sidebar"
            className="hidden lg:inline-flex p-1.5 rounded-lg text-[#5A655E] hover:bg-[#F8F9F5] hover:text-[#1D2420] cursor-pointer"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderNavLinks(sidebarCollapsed)}

        <div className="p-3 border-t border-[#E5E9E2] space-y-2">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-3 px-2.5 py-2 rounded-xl bg-[#F8F9F5]">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={displayName}
                  className="h-9 w-9 rounded-full object-cover border border-[#E5E9E2]"
                />
              ) : (
                <div className="h-9 w-9 rounded-full bg-[#164E3B] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {getInitials(displayName)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#1D2420] truncate">{displayName}</p>
                <p className="text-xs text-[#5A655E] truncate">{user?.email || 'Member'}</p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#5A655E] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer ${
              sidebarCollapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            {!sidebarCollapsed && <span>Log out</span>}
          </button>
        </div>
      </aside>

      {/* Tablet / Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E5E9E2] px-4 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setTabletDrawerOpen(true)}
            aria-label="Open menu"
            className="p-2 rounded-xl text-[#1D2420] hover:bg-[#F8F9F5] cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Logo to="/dashboard" size="sm" />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/trips?create=1')}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#164E3B] text-white text-xs font-semibold hover:bg-[#0F3729] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Trip
          </button>
          <button
            type="button"
            onClick={() => navigate('/notifications')}
            aria-label="Notifications"
            className="relative p-2 rounded-xl text-[#49544D] hover:bg-[#F8F9F5] cursor-pointer"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#F59E0B]" />
            )}
          </button>
        </div>
      </header>

      {/* Tablet / Mobile Slide-over Drawer */}
      {tabletDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            onClick={() => setTabletDrawerOpen(false)}
            className="fixed inset-0 bg-[#1D2420]/40 backdrop-blur-xs"
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#E5E9E2]">
              <Logo to="/dashboard" size="sm" />
              <button
                type="button"
                onClick={() => setTabletDrawerOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-xl text-[#5A655E] hover:bg-[#F8F9F5] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(false, () => setTabletDrawerOpen(false))}
            <div className="p-3 border-t border-[#E5E9E2]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Log out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 min-w-0 flex flex-col pb-20 md:pb-8 transition-all duration-200 ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E9E2] px-2 py-1.5 flex items-center justify-around">
        {MOBILE_TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#164E3B] font-semibold' : 'text-[#5A655E]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`p-1 rounded-lg ${isActive ? 'bg-[#164E3B]/10 text-[#164E3B]' : ''}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
