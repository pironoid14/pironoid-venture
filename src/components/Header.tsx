import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';

interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (sectionId: string) => void;
}

const NAV_LINKS = [
  { id: 'packages', label: 'Packages' },
  { id: 'apply', label: 'Apply' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'applications', label: 'Applications' },
];

export function Header({ theme, onToggleTheme, onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#07110C]/95 backdrop-blur-md border-b border-[#DCE7DF] dark:border-[#1D3327] transition-colors no-print">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-xl font-semibold tracking-tight text-[#0C1F15] dark:text-[#EEF5F0] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116943] dark:focus-visible:ring-[#28B376] rounded-sm"
        >
          Pironoid Ventures
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleLinkClick(link.id)}
              className="text-sm font-medium text-[#425449] dark:text-[#A4B9AC] hover:text-[#0C1F15] dark:hover:text-[#EEF5F0] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116943] dark:focus-visible:ring-[#28B376] rounded-sm"
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Theme switch affordance + primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-10 h-10 flex items-center justify-center rounded-md border border-[#DCE7DF] dark:border-[#1D3327] text-[#283B30] dark:text-[#CDE0D3] hover:bg-[#F2F8F4] dark:hover:bg-[#102218] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116943] dark:focus-visible:ring-[#28B376]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => handleLinkClick('apply')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium rounded-md bg-[#116943] hover:bg-[#0D5335] text-white dark:bg-[#28B376] dark:hover:bg-[#34C686] dark:text-[#05130C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#116943] dark:focus-visible:ring-[#28B376] dark:focus-visible:ring-offset-[#07110C]"
          >
            Start Project
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden w-10 h-10 flex items-center justify-center rounded-md border border-[#DCE7DF] dark:border-[#1D3327] text-[#0C1F15] dark:text-[#EEF5F0] cursor-pointer shrink-0"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#DCE7DF] dark:border-[#1D3327] bg-white dark:bg-[#07110C] px-6 py-4 flex flex-col gap-2">
          {NAV_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleLinkClick(link.id)}
              className="w-full text-left py-2.5 text-sm font-medium text-[#283B30] dark:text-[#DCE8E0] hover:text-[#116943] dark:hover:text-[#28B376] transition-colors cursor-pointer"
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleLinkClick('apply')}
            className="mt-2 w-full py-2.5 text-sm font-medium rounded-md bg-[#116943] hover:bg-[#0D5335] text-white dark:bg-[#28B376] dark:text-[#05130C] transition-colors cursor-pointer"
          >
            Start Project
          </button>
        </div>
      )}
    </header>
  );
}
