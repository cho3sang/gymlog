"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Home",
    icon: (
      <>
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <path d="M9 22V12h6v10" />
      </>
    ),
  },
  {
    href: "/log",
    label: "Log",
    icon: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v8M8 12h8" />
      </>
    ),
  },
  {
    href: "/plans",
    label: "Plans",
    icon: <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />,
  },
  {
    href: "/history",
    label: "History",
    icon: (
      <>
        <path d="M12 8v4l2 2" />
        <path d="M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5" />
      </>
    ),
  },
  {
    href: "/progress",
    label: "Progress",
    icon: <path d="M22 12h-4l-3 9L9 3l-3 9H2" />,
  },
];

/** A tab bar on phones and tablets, a sidebar on desktop. */
export default function MainNav() {
  const pathname = usePathname();

  if (pathname === "/") {
    return null;
  }

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-[#0d0d0d] pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:w-56 lg:border-r lg:border-t-0 lg:px-3 lg:py-10"
    >
      <Link
        href="/dashboard"
        className="mb-8 hidden px-3 font-display text-4xl leading-none lg:block"
      >
        GymLog
      </Link>
      <div className="mx-auto flex h-16 max-w-md items-center justify-around lg:h-auto lg:flex-col lg:items-stretch lg:gap-1">
        {NAV_ITEMS.map(({ href, label, icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 rounded-lg px-3 py-2 lg:flex-row lg:gap-3 lg:rounded-xl lg:py-3 ${
                active
                  ? "text-brand lg:bg-raised"
                  : "text-muted hover:text-white"
              }`}
            >
              <svg
                aria-hidden
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={active ? 2.5 : 1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {icon}
              </svg>
              <span className="text-[10px] font-medium uppercase tracking-wider lg:text-sm lg:normal-case lg:tracking-normal">
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
