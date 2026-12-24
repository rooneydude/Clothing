"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Wardrobe" },
  { href: "/import", label: "Import" },
  { href: "/check", label: "Check fit" },
  { href: "/profile", label: "Profile" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="shell">
      <header className="top">
        <p className="brand">
          Fit Room
          <span>What you own, how it fits, and whether the next piece will.</span>
        </p>
        <nav>
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={path === link.href ? "active" : ""}>
              {link.label}
            </Link>
          ))}
        </nav>
      </header>
      {children}
    </div>
  );
}
