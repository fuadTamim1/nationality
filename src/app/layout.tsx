import type { Metadata } from "next";
import { Cairo } from "next/font/google";

import SiteNav from "@/components/site-nav";

import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "بوابة الاختبارات الوطنية",
  description:
    "منصة عربية لتدريب التربية الوطنية: اختبارات موقّتة، شروحات، وبطاقات تعليمية.",
};

const themeBootScript = `
(() => {
  try {
    const key = 'exam-portal-theme';
    const saved = localStorage.getItem(key);
    const isDark = saved === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  } catch {
    document.documentElement.classList.remove('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="app-body">
        <SiteNav />
        <main className="app-main">{children}</main>
      </body>
    </html>
  );
}
