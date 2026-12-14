import React from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { DashboardTab } from './CreatorDashboard';

export type AppRouteView = 'home' | 'surprise';

interface HeaderProps {
  activeView: AppRouteView;
  dashboardTab: DashboardTab;
  onNavigateCreate: (section?: DashboardTab) => void;
  onPreviewDemo: (demoId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  dashboardTab,
  onNavigateCreate,
  onPreviewDemo,
}) => {
  const { user, signingIn, signInWithGoogle, signOut } = useAuth();

  return (
    <header className="fixed top-3 left-1/2 -translate-x-1/2 z-40 w-[min(95vw,1200px)] rounded-full bg-[#0c1412]/85 border border-white/10 shadow-xl px-4 sm:px-6 py-2.5">
      <div className="flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigateCreate('create')}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#F4F1EA] hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0 cursor-pointer text-left"
        >
          Instant 3D Christmas AR
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-xs sm:text-sm font-medium text-[#9FB0A9]">
          <button
            type="button"
            onClick={() => onNavigateCreate('create')}
            className={`hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'home' && dashboardTab === 'create' ? 'text-[#D4AF37]' : ''
            }`}
          >
            Create New
          </button>
          {user && (
            <button
              type="button"
              onClick={() => onNavigateCreate('list')}
              className={`hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'home' && dashboardTab === 'list' ? 'text-[#D4AF37]' : ''
              }`}
            >
              My Surprises
            </button>
          )}
          <button
            type="button"
            onClick={() => onPreviewDemo('demo-tree')}
            className={`hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'surprise' ? 'text-[#D4AF37]' : ''
            }`}
          >
            Live 3D Demo
          </button>
          <button
            type="button"
            onClick={() => onPreviewDemo('demo-snowglobe')}
            className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Snow Globe
          </button>
        </nav>

        {/* Zone 3: 1 primary auth / account control */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full border border-white/20 object-cover shrink-0"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-xs font-semibold text-[#D4AF37] shrink-0">
                    {user.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden sm:inline text-xs font-medium text-[#F4F1EA] max-w-[130px] truncate">
                  {user.displayName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-[#9FB0A9] hover:text-[#F4F1EA] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
              className="px-4 py-1.5 rounded-full bg-[#D4AF37] text-[#070b0a] text-xs font-semibold hover:bg-[#E5C453] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {signingIn ? 'Signing in...' : 'Continue with Google'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
