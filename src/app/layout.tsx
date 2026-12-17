import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { config } from "@/lib/config";
import { getCurrentUser } from "@/lib/user-session";

export const metadata: Metadata = {
  title: { default: "Food Nearby", template: "%s · Food Nearby" },
  description: `Decide what to eat and find nearby places to eat it in ${config.launchArea.name}.`,
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#c2410c" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="container">
            <Link href="/" className="logo" aria-label="Food Nearby home">
              <span aria-hidden>🍜</span>
              <span className="logo-text">
                Food <span className="logo-accent">Nearby</span>
              </span>
            </Link>
            <nav className="nav" aria-label="Main">
              <Link href="/foods">Foods</Link>
              <Link href="/restaurants">Nearby</Link>
              <Link href="/random">Pick for me</Link>
              {user ? (
                <Link href="/account" className="nav-account" title={user.email} aria-label="Your account">
                  <span aria-hidden className="nav-account-icon">👤</span>
                  <span className="nav-account-text">Account</span>
                </Link>
              ) : (
                <Link href="/account/sign-in" className="nav-account" aria-label="Sign in">
                  <span aria-hidden className="nav-account-icon">👤</span>
                  <span className="nav-account-text">Sign in</span>
                </Link>
              )}
            </nav>
          </div>
        </header>
        <main className="main">
          <div className="container">{children}</div>
        </main>
        <footer className="site-footer">
          <div className="container spread">
            <span>
              Food Nearby MVP · Coverage: {config.launchArea.name}
            </span>
            <span>
              Place data ©{" "}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
                OpenStreetMap contributors
              </a>{" "}
              (ODbL)
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
