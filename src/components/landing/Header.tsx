import React from "react";
import { Button } from "../ui/button";

interface HeaderProps {
  onNavigateToLogin?: () => void;
  onNavigateToDashboard?: () => void;
  isLoggedIn?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onNavigateToLogin,
  onNavigateToDashboard,
  isLoggedIn = false,
}) => {
  const handleAction = () => {
    if (isLoggedIn) {
      onNavigateToDashboard?.();
      return;
    }
    if (onNavigateToLogin) {
      onNavigateToLogin();
      return;
    }
    window.location.hash = "#login";
  };

  return (
    <header className="site-head">
      <div className="s__brand">
        <a aria-current="page" href="/" className="s__logo flex items-center gap-3 group" aria-label="NovaSlate">
          <img src="/novaslate_icon.png" alt="NovaSlate" className="w-9 h-9 object-contain" />
          <span className="font-bold text-xl tracking-tight hidden sm:inline-block text-[var(--color-heading)] font-heading">
            NovaSlate
          </span>
        </a>
      </div>
      <nav className="s__nav">
        <ul className="s__menu">
          <li className="s__menu-item s__menu-item--cta">
            <Button onClick={handleAction} className="s__menu-link s__menu-link--cta">
              {isLoggedIn ? "Dashboard" : "Get Started"}
            </Button>
          </li>
        </ul>
      </nav>
    </header>
  );
};
