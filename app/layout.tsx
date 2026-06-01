// app/layout.tsx
import { Toaster } from '@/components/ui/toaster';
import Providers from './providers';
import './globals.css';

export const metadata = {
  title: 'AI HR System',
  description: 'AI-powered hiring platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
        <Toaster />
      </body>
    </html>
  );
}