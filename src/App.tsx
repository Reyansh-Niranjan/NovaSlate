import { useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import type { Session } from "@supabase/supabase-js";
import LandingPage from "./components/landing/LandingPage";
import Dashboard from "./components/Dashboard";
import { supabase } from "./lib/supabaseClient";

type AppView = "landing" | "dashboard";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [view, setView] = useState<AppView>("landing");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "light");
    document.documentElement.classList.remove("dark");
  }, []);

  useEffect(() => {
    const handleRouteChange = () => {
      if (window.location.hash.includes("access_token")) {
        const baseHash = window.location.hash.split("#")[1] || "";
        const target = baseHash ? `#${baseHash}` : "";
        window.history.replaceState({}, "", `${window.location.pathname}${target}`);
      }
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
      if (!isMounted) return;
      setSession(data.session);
      if (data.session) {
        setView("dashboard");
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === "SIGNED_OUT") {
        setSession(null);
        setView("landing");
        return;
      }
      if (nextSession) {
        setSession(nextSession);
        if (event === "SIGNED_IN") {
          setView("dashboard");
        }
      }
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const isLoggedIn = Boolean(session);

  return (
    <>
      <Analytics />
      <div className="min-h-[100dvh] relative bg-background text-foreground">
        {isLoggedIn && view === "dashboard" ? (
          <Dashboard
            user={session?.user ?? null}
            onBackToHome={() => setView("landing")}
            onSignedOut={() => {
              setSession(null);
              setView("landing");
            }}
          />
        ) : (
          <LandingPage
            isLoggedIn={isLoggedIn}
            onNavigateToDashboard={() => {
              if (isLoggedIn) setView("dashboard");
            }}
          />
        )}
      </div>
    </>
  );
}
