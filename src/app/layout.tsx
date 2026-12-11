import type { Metadata, Viewport } from 'next';
import React from 'react';
import { Plus_Jakarta_Sans } from 'next/font/google';
import '../index.css';
import '../styles/tokens.css';
import '../styles/refinements.css';
import '../styles/system.css';
import '../styles/stories.css';
import QueryProvider from '@/providers/QueryProvider';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import SocketInitializer from '@/components/common/SocketInitializer';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import { siteUrl } from '@/lib/site';

// Self-hosted at build time by next/font: no runtime request to Google, no layout shift.
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-jakarta',
});

const description =
  'SINC is the Society for Innovation, Network & Collaboration: a professional network where builders, designers and researchers share work, join domain communities and message each other.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: 'SINC — Society for Innovation, Network & Collaboration',
    template: '%s · SINC',
  },
  description,
  applicationName: 'SINC',
  icons: {
    icon: [
      { url: '/brand/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/brand/favicon-48.png', sizes: '48x48', type: 'image/png' },
    ],
    apple: { url: '/brand/apple-touch-icon.png', sizes: '180x180' },
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    siteName: 'SINC',
    title: 'SINC — Where ambition finds its people',
    description,
    images: [{ url: '/images/sinc-corporate-logo.png', width: 1254, height: 1254, alt: 'SINC emblem' }],
  },
  twitter: {
    card: 'summary',
    title: 'SINC — Where ambition finds its people',
    description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0B1017' },
    { media: '(prefers-color-scheme: light)', color: '#F4F7FB' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className={jakarta.variable} suppressHydrationWarning>
      <head>
        {/* Applies the saved theme before first paint, so light-mode users never see a dark flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('sinc_theme');var d=t==='light'||t==='dark'?t:(t==='system'&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');var r=document.documentElement;r.setAttribute('data-theme',d);r.classList.add('theme-'+d);r.style.colorScheme=d;}catch(e){}})();",
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <a href="#sinc-main-content" className="sinc-skip-link">
          Skip to content
        </a>
        <ErrorBoundary>
          <QueryProvider>
            <AuthProvider>
              <ThemeProvider>
                <ToastProvider>
                  <SocketInitializer />
                  {children}
                </ToastProvider>
              </ThemeProvider>
            </AuthProvider>
          </QueryProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
