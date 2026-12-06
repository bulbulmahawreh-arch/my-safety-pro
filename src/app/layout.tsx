import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'My Safety Pro | نظام إدارة السلامة المهنية',
  description: 'Personal Occupational Safety, Risk Assessment & Clinic/Emergency Management System',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="bg-slate-100 text-slate-900 antialiased min-h-screen">{children}</body>
    </html>
  );
}
