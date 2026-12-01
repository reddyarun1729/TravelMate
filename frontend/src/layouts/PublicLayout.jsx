import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';
import Logo from '../components/ui/Logo';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';

export default function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { label: 'Home', href: '/#home' },
    { label: 'Explore', href: '/#explore' },
    { label: 'Features', href: '/#features' },
    { label: 'About', href: '/#about' },
  ];

  const handleAnchorClick = (href) => {
    setMobileMenuOpen(false);
    if (href.startsWith('/#')) {
      const id = href.slice(2);
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9F5]">
      <header className="sticky top-0 z-40 bg-[#F8F9F5]/85 backdrop-blur-md border-b border-[#E5E9E2]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <Logo showTagline={false} />

          <nav className="hidden md:flex items-center gap-8">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleAnchorClick(item.href)}
                className="text-sm font-medium text-[#49544D] hover:text-[#164E3B] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <Button onClick={() => navigate('/dashboard')} size="md">
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-medium text-[#1D2420] hover:text-[#164E3B] transition-colors"
                >
                  Login
                </Link>
                <Button onClick={() => navigate('/register')} size="md">
                  Get Started
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-xl text-[#1D2420] hover:bg-white border border-transparent hover:border-[#E5E9E2] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E5E9E2] bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleAnchorClick(item.href)}
                  className="text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#1D2420] hover:bg-[#F8F9F5]"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="pt-2 border-t border-[#E5E9E2] flex flex-col gap-2">
              {user ? (
                <Button onClick={() => navigate('/dashboard')} className="w-full">
                  Go to Dashboard
                </Button>
              ) : (
                <>
                  <NavLink
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full h-11 rounded-xl border border-[#DCE2D8] flex items-center justify-center text-sm font-medium text-[#1D2420]"
                  >
                    Login
                  </NavLink>
                  <Button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/register');
                    }}
                    className="w-full"
                  >
                    Get Started
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
