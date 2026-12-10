import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Salon Management API', description: 'Salon booking and product API' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
