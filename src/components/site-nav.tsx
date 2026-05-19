"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import ThemeToggle from "@/components/theme-toggle";

const links = [
  { href: "/", label: "الرئيسية" },
  { href: "/exam", label: "الاختبار" },
  { href: "/flashcards", label: "البطاقات" },
];

export default function SiteNav() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="site-brand" aria-label="بوابة الاختبارات">
          بوابة الاختبارات الوطنية
        </Link>

        <nav className="site-nav" aria-label="التنقل الرئيسي">
          {links.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={isActive ? "site-nav-link active" : "site-nav-link"}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <ThemeToggle />
      </div>
    </header>
  );
}
