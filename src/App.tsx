import { useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import LandingPage from "./components/landing/LandingPage";
import { supabase } from "./lib/supabaseClient";

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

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
      if (isMounted) setIsLoggedIn(Boolean(data.session));
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setIsLoggedIn(false);
        return;
      }
      if (session) {
        setIsLoggedIn(true);
      }
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return (
    <>
      <Analytics />
      <div className="min-h-[100dvh] relative bg-background text-foreground">
        <LandingPage isLoggedIn={isLoggedIn} />
      </div>
    </>
  );
}
