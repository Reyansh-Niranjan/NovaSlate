import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import ErrorBoundary from "./components/ErrorBoundary";
import Footer from "./components/Footer";
import Header from "./components/Header";
import LandingPage from "./components/landing/LandingPage";
import { supabase } from "./lib/supabaseClient";

const Dashboard = lazy(() => import("./components/Dashboard"));
const PrivacyPolicy = lazy(() => import("./components/PrivacyPolicy"));
const TermsOfService = lazy(() => import("./components/TermsOfService"));

type View = "home" | "dashboard" | "privacy" | "terms";

function FullPageLoader() {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-border border-t-foreground" />
        <p className="text-xs font-mono text-muted-foreground">Loading workspace…</p>
      </div>
    </div>
  );
}

function getViewFromURL(): View {
  const { pathname, hash } = window.location;
  if (hash.startsWith("#dashboard") || pathname === "/dashboard") return "dashboard";
  if (hash.startsWith("#privacy") || pathname === "/privacy") return "privacy";
  if (hash.startsWith("#terms") || pathname === "/terms") return "terms";
  return "home";
}

export default function App() {
  const [currentView, setCurrentView] = useState<View>(getViewFromURL);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const navigateToView = useCallback((view: View) => {
    const hash = view === "home" ? "" : `#${view}`;
    window.history.pushState({}, "", `/${hash}`);
    setCurrentView(view);
  }, []);

  useEffect(() => {
    const shouldBeDark = currentView !== "home" && localStorage.getItem("theme") === "dark";
    document.documentElement.setAttribute("data-theme", shouldBeDark ? "dark" : "light");
    document.documentElement.classList.toggle("dark", shouldBeDark);
  }, [currentView]);

  useEffect(() => {
    const handleRouteChange = () => {
      if (window.location.hash.includes("access_token")) {
        const baseHash = window.location.hash.split("#")[1] || "";
        const target = baseHash ? `#${baseHash}` : "";
        window.history.replaceState({}, "", `${window.location.pathname}${target}`);
      }
      setCurrentView(getViewFromURL());
    };

    window.addEventListener("hashchange", handleRouteChange);
    window.addEventListener("popstate", handleRouteChange);
    return () => {
      window.removeEventListener("hashchange", handleRouteChange);
      window.removeEventListener("popstate", handleRouteChange);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (isMounted) setIsLoggedIn(Boolean(data.session));
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setIsLoggedIn(false);
        return;
      }
      if (session) {
        setIsLoggedIn(true);
        navigateToView("dashboard");
      }
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, [navigateToView]);

  useEffect(() => {
    if (currentView === "privacy" || currentView === "terms") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [currentView]);

  return (
    <ErrorBoundary>
      <Analytics />
      <div className="min-h-[100dvh] relative bg-background text-foreground">
        {currentView === "dashboard" ? (
          <Suspense fallback={<FullPageLoader />}>
            <Dashboard onLogout={() => navigateToView("home")} />
          </Suspense>
        ) : currentView === "privacy" || currentView === "terms" ? (
          <>
            <Header />
            <main className="relative z-10">
              <Suspense fallback={<FullPageLoader />}>
                {currentView === "privacy" ? <PrivacyPolicy /> : <TermsOfService />}
              </Suspense>
            </main>
            <Footer />
          </>
        ) : (
          <LandingPage
            isLoggedIn={isLoggedIn}
            onNavigateToDashboard={() => navigateToView("dashboard")}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
