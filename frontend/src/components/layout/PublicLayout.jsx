import { Outlet } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';

const PublicLayout = () => {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 360);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex flex-col min-h-screen bg-white text-[#202020] selection:bg-[#151B4B] selection:text-white">
      <Navbar />
      <main className="flex-grow">
        <Outlet />
      </main>
      <Footer />

      {showScrollTop && (
        <button
          onClick={scrollToTop}
          aria-label="Scroll to top"
          className="fixed bottom-20 right-5 z-50 w-10 h-10 rounded-md bg-white hover:bg-[#F7F7F7] text-[#202020] hover:text-[#151B4B] border border-[#D9D9D9] hover:border-[#151B4B] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
        >
          <ArrowUp size={18} strokeWidth={2} />
        </button>
      )}
    </div>
  );
};

export default PublicLayout;
