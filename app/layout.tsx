import type { Metadata } from 'next';
import './globals.css';
import { CartProvider } from '@/lib/CartContext';
import { WishlistProvider } from '@/lib/WishlistContext';
import LayoutShell from '@/components/LayoutShell';

export const metadata: Metadata = {
  metadataBase: new URL('https://dregital.shop'),
  title: {
    default: 'Dregital',
    template: '%s | Dregital',
  },
  alternates: {
    canonical: 'https://dregital.shop',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/icon.png', type: 'image/png', sizes: '192x192' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
    apple: '/icon.png',
  },
  description: 'Shop authentic technology, computer accessories, ANC headphones, TWS earbuds, GaN fast chargers, smart devices and daily tech essentials in Bangladesh with cash on delivery.',
  keywords: 'Dregital, Bangladesh ecommerce, gadgets, tech shop Dhaka, computer accessories, earbuds, smart watch',
  openGraph: {
    title: 'Dregital',
    description: 'Shop authentic technology, audio gear, smart gadgets, and computer accessories in Bangladesh.',
    url: 'https://dregital.shop',
    siteName: 'Dregital',
    locale: 'en_BD',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://img.mohasagor.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://img.mohasagor.com" />
        <link rel="preconnect" href="https://gdsmcwwewgtdqqhgxkpu.supabase.co" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://gdsmcwwewgtdqqhgxkpu.supabase.co" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@100..800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-white text-black min-h-screen">
        <CartProvider>
          <WishlistProvider>
            <LayoutShell>
              {children}
            </LayoutShell>
          </WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
}
