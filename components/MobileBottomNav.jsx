'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, CheckSquare, Target, Calendar, BarChart3 } from 'lucide-react';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { href: '/tasks', icon: CheckSquare, label: 'Tasks' },
  { href: '/goals', icon: Target, label: 'Goals' },
  { href: '/calendar', icon: Calendar, label: 'Calendar' },
  { href: '/reports', icon: BarChart3, label: 'Reports' },
];

export default function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-200/80 z-30 lg:hidden pb-safe"
      style={{ boxShadow: '0 -2px 16px rgba(15, 23, 42, 0.06)' }}
    >
      <div className="grid grid-cols-5 h-[62px]">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 relative transition-colors min-w-0 ${
                isActive ? 'text-purple-600' : 'text-gray-400 hover:text-gray-700'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[3px] bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full" />
              )}
              <div
                className={`flex items-center justify-center w-9 h-7 rounded-xl transition-colors ${
                  isActive ? 'bg-purple-100' : ''
                }`}
              >
                <item.icon className="w-[18px] h-[18px] flex-shrink-0" />
              </div>
              <span className={`text-[10px] leading-tight truncate ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
