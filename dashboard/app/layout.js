import './globals.css';

export const metadata = {
  title: 'MAUKA Admin Dashboard',
  description: 'Verification, moderation, and opportunity management for MAUKA',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
