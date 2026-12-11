import '../styles/global.scss';
import Footer from '../components/footer';
import ParallaxContextProvider from '../components/utilities/ParallaxContextProvider';
import { Mulish } from 'next/font/google';
import { BotIdClient } from 'botid/client';
import { SITE_NAME, SITE_URL } from './seo';

const mulish = Mulish({
  subsets: ['latin'],
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-mulish',
});

// Site-wide defaults. Pages override what they need.
export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description:
    'Mitchell Design is a design and development agency in Baltimore, Maryland, building brands, websites, e-commerce stores, and custom applications.',
  icons: {
    icon: '/files/favicon.ico',
  },
  openGraph: {
    siteName: SITE_NAME,
    locale: 'en_US',
    type: 'website',
  },
  // Share images come from the opengraph-image.js files (src/app/og/card.js).
  twitter: {
    card: 'summary_large_image',
  },
};

// Vercel BotID challenges these requests; the route checks the result.
const botProtectedRoutes = [{ path: '/api/inquiries', method: 'POST' }];

// Content that animates in on scroll starts hidden; show it when JS is off.
const noScriptStyles =
  '.init-invisible{opacity:1}.init-width-none{width:100%}.init-height-none{height:100%}';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <BotIdClient protect={botProtectedRoutes} />
      </head>
      <body className={mulish.variable}>
        <noscript>
          <style dangerouslySetInnerHTML={{ __html: noScriptStyles }} />
        </noscript>
        <div className="outer-wrapper">
          <div className="main-container">
            <ParallaxContextProvider>{children}</ParallaxContextProvider>
          </div>
        </div>
        <Footer />
      </body>
    </html>
  );
}
