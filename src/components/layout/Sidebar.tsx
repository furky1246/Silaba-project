import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, LogOut, X } from 'lucide-react';
import { BrandMark } from '../BrandMark';
import {
  NAVIGATION_SECTIONS,
  isNavLeafActive,
  type NavSection,
} from '../../config/navigation';

interface SidebarProps {
  username: string;
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
  isLoggingOut: boolean;
}

export function Sidebar({
  username,
  isOpen,
  onClose,
  onLogout,
  isLoggingOut,
}: SidebarProps) {
  const location = useLocation();
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    barang: true,
    pembelian: true,
    penjualan: true,
    pelanggan: true,
  });

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const isSectionActive = (section: NavSection): boolean => {
    if (section.to) {
      return location.pathname === section.to;
    }
    return Boolean(
      section.children?.some((child) => isNavLeafActive(location.pathname, child)),
    );
  };

  const renderNavigation = () => (
    <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-3">
      <ul className="flex flex-col gap-0.5">
        {NAVIGATION_SECTIONS.map((section) => {
          const Icon = section.icon;
          const active = isSectionActive(section);

          if (section.to) {
            return (
              <li key={section.id}>
                <Link
                  to={section.to}
                  onClick={onClose}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2.5 rounded-control px-3 py-[7px] text-[13.5px] leading-[20px] transition-colors ${
                    active
                      ? 'bg-primary text-white font-semibold shadow-card'
                      : 'text-text-secondary font-medium hover:bg-canvas hover:text-text-primary'
                  }`}
                >
                  <Icon
                    className={`h-[17px] w-[17px] shrink-0 ${
                      active ? 'text-white' : 'text-text-secondary'
                    }`}
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                  <span className="truncate">{section.label}</span>
                </Link>
              </li>
            );
          }

          const isExpanded = expandedGroups[section.id] ?? true;

          return (
            <li key={section.id} className="pt-1">
              <button
                type="button"
                onClick={() => toggleGroup(section.id)}
                aria-expanded={isExpanded}
                className={`w-full flex items-center justify-between gap-2 rounded-control px-3 py-[6px] text-[13.5px] leading-[20px] transition-colors ${
                  active
                    ? 'text-primary font-semibold'
                    : 'text-text-primary font-semibold hover:bg-canvas'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-[17px] w-[17px] shrink-0 ${
                      active ? 'text-primary' : 'text-text-secondary'
                    }`}
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                  <span className="truncate">{section.label}</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-text-secondary transition-transform duration-150 ${
                    isExpanded ? 'rotate-0' : '-rotate-90'
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isExpanded && section.children && (
                <ul className="mt-0.5 ml-3.5 pl-3 border-l border-border-subtle flex flex-col gap-0.5">
                  {section.children.map((child) => {
                    const childActive = isNavLeafActive(location.pathname, child);
                    return (
                      <li key={child.id}>
                        <Link
                          to={child.to}
                          onClick={onClose}
                          aria-current={childActive ? 'page' : undefined}
                          className={`block rounded-control px-3 py-[6px] text-[13px] leading-[18px] transition-colors ${
                            childActive
                              ? 'bg-primary text-white font-semibold shadow-card'
                              : 'text-text-secondary font-normal hover:bg-canvas hover:text-text-primary'
                          }`}
                        >
                          {child.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );

  const renderSidebarInner = (showCloseButton: boolean) => (
    <div className="h-full flex flex-col bg-surface border-r border-border">
      {/* Brand Header */}
      <div className="h-14 px-4 border-b border-border-subtle flex items-center justify-between gap-2 shrink-0">
        <Link to="/" onClick={onClose} className="min-w-0 focus:outline-none">
          <BrandMark variant="sidebar" />
        </Link>
        {showCloseButton && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu navigasi"
            className="p-1.5 rounded-control text-text-secondary hover:bg-canvas hover:text-text-primary transition-colors lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      {renderNavigation()}

      {/* Owner Session & Logout Footer */}
      <div className="border-t border-border-subtle p-2.5 flex flex-col gap-2 shrink-0">
        <div className="px-2.5 py-1.5 rounded-control bg-canvas border border-border-subtle flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[12px] leading-[15px] font-semibold text-text-primary truncate">
              Pemilik Usaha
            </p>
            <p className="text-[11px] leading-[14px] text-text-secondary truncate">
              @{username}
            </p>
          </div>
          <span
            className="h-2 w-2 rounded-full bg-success shrink-0"
            title="Sesi aktif"
            aria-hidden="true"
          />
        </div>

        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          className="w-full flex items-center justify-center gap-2 rounded-control border border-border px-3 py-1.5 text-[13px] leading-[18px] font-semibold text-text-secondary hover:border-danger-border hover:bg-danger-soft hover:text-danger disabled:opacity-60 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{isLoggingOut ? 'Keluar...' : 'Logout'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        data-testid="sidebar-desktop"
        className="hidden lg:block lg:w-[248px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen no-print"
      >
        {renderSidebarInner(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
          data-testid="sidebar-mobile-drawer"
        >
          <div
            className="fixed inset-0 bg-text-primary/40 transition-opacity"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] h-full shadow-lg">
            {renderSidebarInner(true)}
          </aside>
        </div>
      )}
    </>
  );
}
