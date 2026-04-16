import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from '@/context/providers';
import { cn } from '@/lib/utils';

// SEO and Metadata Constants
const appTitle = 'UniLife IA: Diagnóstico Sistêmico para Sua Vida';
const appDescription =
  'O UniLife IA conecta os pontos entre sua Saúde, Bem-estar, Finanças e Carreira para lhe dar clareza para agir e otimizar sua vida.';
const appUrl = new URL('https://unilife-ai-app.web.app'); // Plausible Firebase Hosting URL
const socialCardImageUrl =
  'https://images.unsplash.com/photo-1738082956220-a1f20a8632ce?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwzfHxhYnN0cmFjdCUyMG5ldHdvcmt8ZW58MHx8fHwxNzcwMzU0MzAwfDA&ixlib=rb-4.1.0&q=80&w=1200';

export const metadata: Metadata = {
  title: appTitle,
  description: appDescription,
  applicationName: 'UniLife IA',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'UniLife IA',
  },
  formatDetection: {
    telephone: false,
  },
  keywords: ['IA', 'bem-estar', 'finanças', 'carreira', 'saúde', 'diagnóstico', 'produtividade'],
  metadataBase: appUrl,
  openGraph: {
    title: appTitle,
    description: appDescription,
    url: appUrl,
    siteName: 'UniLife IA',
    images: [
      {
        url: socialCardImageUrl,
        width: 1200,
        height: 630,
        alt: 'Rede neural abstrata representando a conexão de dados da vida.',
      },
    ],
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: appTitle,
    description: appDescription,
    images: [socialCardImageUrl],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: '#00BCD4', // Cor primária do tema: Caribbean Blue
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className="scrollbar-hide">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="https://res.cloudinary.com/dyywattlc/image/upload/v1739194244/unilife-icon-192_pvnfzv.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Days+One&family=Inter:wght@400;500;700&family=Share+Tech+Mono&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className={cn("font-body antialiased scrollbar-hide")}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}