"use client";

import Link from "next/link";
import { usePathname , useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";


type NavItem = {
  href: string;
  label: string;
  roles: string[];
};

export type NavCounts = {
  pendingDischarges?: number;
  incomingTransfers?: number;
  outgoingTransfers?: number;
};

const NAV_ITEMS: NavItem[] = [
  // Command Overview
  {
    href: "/dashboard",
    label: "Dashboard",
    roles: ["gate_keeper", "reception", "do", "hr", "admin"],
  },

  // Inmate Custody & Operations
  { href: "/inmates", label: "Inmates", roles: ["reception", "admin"] },
  { href: "/admit", label: "Admit", roles: ["reception", "admin"] },
  { href: "/cells", label: "Cells", roles: ["reception", "do", "admin"] },
  { href: "/gangs", label: "Gangs", roles: ["reception", "do", "admin"] },
  { href: "/properties", label: "Properties", roles: ["reception", "admin"] },
  {
    href: "/court-calendar",
    label: "Court",
    roles: ["reception", "do", "admin"],
  },
  {
    href: "/discharge",
    label: "Discharges",
    roles: ["reception", "do", "admin"],
  },
  { href: "/escapes", label: "Escapes", roles: ["reception", "do", "admin"] },

  // Gate & Visits
  {
    href: "/visitors",
    label: "Visitors",
    roles: ["gate_keeper", "do", "admin"],
  },
  {
    href: "/gate-logs",
    label: "Gate Logs",
    roles: ["gate_keeper", "do", "admin"],
  },

  // Officers, HR & Administration
  { href: "/officers", label: "Officers", roles: ["do", "hr", "admin"] },
  {
    href: "/transfers",
    label: "Transfers",
    roles: ["reception", "do", "hr", "admin"],
  },
  {
    href: "/attendance",
    label: "Attendance",
    roles: ["gate_keeper", "do", "hr", "admin"],
  },
  {
    href: "/leaves",
    label: "Leaves",
    roles: ["reception", "do", "hr", "admin"],
  },
  {
    href: "/post-login-book",
    label: "Post Book",
    roles: ["gate_keeper", "reception", "do", "hr", "admin"],
  }, {
    href: "/posts",
    label: "Posts",
    roles: ["do", "admin"],
  },
  { href: "/facilities", label: "Facilities", roles: ["admin"] },
  { href: "/register", label: "Register", roles: ["hr", "admin"] },
];

export default function NavLinks({ counts }: { counts?: NavCounts }) {
   
  const router = useRouter()
  const pathname = usePathname();
  const { data: session, status } = useSession();

  const role = (session?.user as { role?: string } | undefined)?.role ?? "";
  const allowedItems = NAV_ITEMS.filter((item) => item.roles.includes(role));

  if (status !== "authenticated" || !role || allowedItems.length === 0) {
    return null;
  }

  const transferTotal =
    (counts?.incomingTransfers ?? 0) + (counts?.outgoingTransfers ?? 0);

  function getBadgeCount(href: string): number {
    if (href === "/discharge") return counts?.pendingDischarges ?? 0;
    if (href === "/transfers") return transferTotal;
    return 0;
  }
 
 
  return (
    <header className="navbar bg-base-100 border-b border-base-200 px-4 sticky top-0 z-40 print:hidden">
      <div className="navbar-start w-auto shrink-0">
        {/* Mobile Dropdown */}
        <div className="dropdown">
          <div tabIndex={0} role="button" className="btn btn-ghost lg:hidden">
            <svg
              xmlns="http://w3.org"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h8m-8 6h16"
              />
            </svg>
          </div>
          <ul
            tabIndex={0}
            className="menu menu-sm dropdown-content bg-base-100 rounded-box z-50 mt-3 w-56 p-2 shadow border border-base-200 max-h-96 overflow-y-auto"
          >
            {allowedItems.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const badge = getBadgeCount(item.href);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center justify-between ${
                      isActive ? "active font-semibold" : ""
                    }`}
                  >
                    <span>{item.label}</span>
                    {badge > 0 && (
                      <span className="badge badge-warning badge-xs">
                        {badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <Link
          href="/dashboard"
          className="btn btn-ghost text-lg font-extrabold tracking-tight"
        >
          ZCMS
        </Link>
      </div>

      {/* Desktop Scrollable Horizontal Links */}
      <div className="navbar-center hidden lg:flex flex-1 overflow-x-auto mx-2">
        <ul className="menu menu-horizontal px-1 gap-1 flex-nowrap">
          {allowedItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const badge = getBadgeCount(item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`btn btn-xs whitespace-nowrap gap-1 ${
                    isActive ? "btn-primary" : "btn-ghost"
                  }`}
                >
                  <span>{item.label}</span>
                  {badge > 0 && (
                    <span className="badge badge-warning badge-xs px-1">
                      {badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Right User Role Badge & Sign Out */}
      <div className="navbar-end w-auto shrink-0 gap-2">
        <span className="badge badge-outline badge-sm uppercase font-mono">
          {role.replace("_", " ")}
        </span>
           <button
       type="button"
       onClick={async () => {
         await signOut({ redirect: false });
         router.push("/");
         router.refresh();
       }}
       className="btn btn-xs btn-ghost text-error"
     >
       Sign Out
     </button>

      </div>
    </header>
  );
}
