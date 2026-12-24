import React, { useEffect, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { Header } from "./Header";
import { Hero } from "./Hero";
import { Usps } from "./Usps";
import { Work } from "./Work";
import { Catchphrase } from "./Catchphrase";
import { Faq } from "./Faq";
import { FinalCta } from "./FinalCta";
import { Footer } from "./Footer";
import { ContactModal } from "./ContactModal";
import { LoginModal } from "../LoginModal";

gsap.registerPlugin(ScrollTrigger);

export interface LandingPageProps {
  onNavigateToLogin?: () => void;
  onNavigateToDashboard?: () => void;
  isLoggedIn?: boolean;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigateToLogin,
  onNavigateToDashboard,
  isLoggedIn = false,
}) => {
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(
    () => typeof window !== "undefined" && window.location.hash.startsWith("#login")
  );

  useEffect(() => {
    const handleHash = () => {
      if (window.location.hash.startsWith("#login")) {
        setIsLoginOpen(true);
        onNavigateToLogin?.();
      }
    };
    window.addEventListener("hashchange", handleHash);
    window.addEventListener("popstate", handleHash);
    return () => {
      window.removeEventListener("hashchange", handleHash);
      window.removeEventListener("popstate", handleHash);
    };
  }, [onNavigateToLogin]);

  useEffect(() => {
    const hadDark = document.documentElement.classList.contains("dark");
    document.documentElement.classList.remove("dark");
    document.documentElement.setAttribute("data-theme", "light");

    return () => {
      if (hadDark || localStorage.getItem("theme") === "dark") {
        document.documentElement.classList.add("dark");
        document.documentElement.setAttribute("data-theme", "dark");
      }
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on("scroll", ScrollTrigger.update);
    const tickerCallback = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCallback);

    return () => {
      gsap.ticker.remove(tickerCallback);
      lenis.destroy();
    };
  }, []);

  const handleOpenLogin = () => {
    if (!window.location.hash.startsWith("#login")) {
      window.history.pushState({}, "", "#login");
    }
    setIsLoginOpen(true);
    onNavigateToLogin?.();
  };

  const handleCloseLogin = () => {
    setIsLoginOpen(false);
    if (window.location.hash.startsWith("#login")) {
      window.history.replaceState({}, "", `${window.location.pathname}${window.location.search}`);
    }
  };

  return (
    <div className="landing-page-root relative min-h-screen bg-[var(--color-white-darker)] text-[#2b2b2b] selection:bg-[var(--color-accent)] selection:text-white">
      <Header
        onNavigateToLogin={handleOpenLogin}
        onNavigateToDashboard={onNavigateToDashboard}
        isLoggedIn={isLoggedIn}
      />

      <main id="main-content" tabIndex={-1}>
        <Hero />
        <Usps />
        <Work />
        <Catchphrase />
        <Faq onOpenContact={() => setIsContactOpen(true)} />
        <FinalCta onOpenContact={() => setIsContactOpen(true)} />
      </main>

      <Footer />

      <ContactModal isOpen={isContactOpen} onClose={() => setIsContactOpen(false)} />
      <LoginModal
        isOpen={isLoginOpen}
        onClose={handleCloseLogin}
        onSuccess={onNavigateToDashboard}
      />
    </div>
  );
};

export default LandingPage;
