import type { Metadata, Viewport } from 'next';
import {
  Space_Grotesk,
  Share_Tech_Mono,
  Noto_Sans_Tamil,
  Noto_Sans_Devanagari,
} from 'next/font/google';
import { LocaleProvider } from '@/contexts/LocaleContext';
import { StationAudioProvider } from '@/contexts/StationAudioContext';
import { SmoothScrollProvider } from '@/components/providers/SmoothScrollProvider';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  variable: '--font-space-grotesk',
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
});

const shareTechMono = Share_Tech_Mono({
  variable: '--font-share-tech-mono',
  subsets: ['latin'],
  weight: ['400'],
  display: 'swap',
});

const notoSansTamil = Noto_Sans_Tamil({
  variable: '--font-noto-tamil',
  subsets: ['tamil'],
  weight: ['400', '500', '700'],
  display: 'swap',
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  variable: '--font-noto-devanagari',
  subsets: ['devanagari'],
  weight: ['400', '500', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MERIDIAN Listening Station 07 — The Last Transmission',
  description:
    'MERIDIAN Signal & Geomagnetic Observatory (Fictional). Monitoring terrestrial carrier drift and high-latitude magnetospheric disturbances since 1979.',
  icons: {
    icon: '/favicon.ico',
  },
};

export const viewport: Viewport = {
  themeColor: '#12090c',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${shareTechMono.variable} ${notoSansTamil.variable} ${notoSansDevanagari.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-cabinet-blackout text-bone-lettering font-mono selection:bg-recording-ink selection:text-cabinet-blackout">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-1 focus:bg-tuning-phosphor focus:text-cabinet-blackout focus:font-bold"
        >
          Skip to main content
        </a>
        <LocaleProvider>
          <StationAudioProvider>
            <TooltipProvider>
              <SmoothScrollProvider>
                <div id="main-content" className="flex-1 flex flex-col">
                  {children}
                </div>
              </SmoothScrollProvider>
            </TooltipProvider>
          </StationAudioProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
