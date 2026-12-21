import "@fontsource-variable/noto-sans-arabic";
import "@fontsource/playfair-display/latin-500.css";
import "@fontsource/pacifico/latin-400.css";
import "@fontsource/bebas-neue/latin-400.css";
import "./globals.css";
export const metadata = {
  title: "Lamsa Menu | لوحة إدارة المنصة",
  description: "إدارة القوالب وهوية المطاعم الرقمية",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
