import React, { useEffect, type ReactNode } from "react";
import ReactDOM from "react-dom";
import CookieBanner from "../components/CookieBanner";

/**
 * Root Application Layout with Development-Mode @axe-core/react Integration
 * Logs WCAG 2.1 AA & IS 5568 accessibility violations to the browser console during development.
 */
export interface RootLayoutProps {
  children: ReactNode;
}

export function initAxeReactDevAudit(): void {
  if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
    import("@axe-core/react")
      .then((axeModule) => {
        const axe = axeModule.default;
        axe(React, ReactDOM, 1000);
      })
      .catch(() => {
        // Non-blocking in environments without DOM mount
      });
  }
}

export default function RootLayout({ children }: RootLayoutProps) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      initAxeReactDevAudit();
    }
  }, []);

  return (
    <html lang="he" dir="rtl">
      <body className="min-h-screen bg-[#FFFBF4] text-[#2E2118] antialiased focus-visible:outline-none">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:right-4 focus:z-[100] focus:rounded-xl focus:bg-[#2E2118] focus:px-4 focus:py-2 focus:text-white focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          דלג לתוכן הראשי
        </a>
        <main id="main-content">{children}</main>
        <CookieBanner />
      </body>
    </html>
  );
}

