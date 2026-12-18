import './globals.css';
import { StoreProvider } from '../lib/store';
import Header from '../components/Header';
import Footer from '../components/Footer';
import BottomNav from '../components/BottomNav';
import Toast from '../components/Toast';
import Assistant from '../components/Assistant';
import AccentApplier from '../components/AccentApplier';

export const metadata = {
  title: 'متجر الأماني كوزماتك | جمالك.. بتفاصيلك',
  description: 'مستحضرات تجميل وعناية مختارة بعناية — توصيل لكل مناطق قطاع غزة، والدفع بتحويل بنكي أو محفظة.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <StoreProvider>
          <AccentApplier />
          <Header />
          <main className="min-h-[60vh]">{children}</main>
          <Footer />
          <BottomNav />
          <Toast />
          <Assistant />
        </StoreProvider>
      </body>
    </html>
  );
}
