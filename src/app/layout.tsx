import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Flerwin Website',
  description: 'Simple content management website',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}