import { useState, useEffect } from "react";

const WELCOME_WIZARD_KEY = "rv-harvey-welcome-completed";

export function useWelcomeWizard() {
  const [showWelcome, setShowWelcome] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user has completed welcome wizard
    const completed = localStorage.getItem(WELCOME_WIZARD_KEY);
    if (!completed) {
      setShowWelcome(true);
    }
    setIsLoading(false);
  }, []);

  const completeWelcome = () => {
    localStorage.setItem(WELCOME_WIZARD_KEY, "true");
    setShowWelcome(false);
  };

  const resetWelcome = () => {
    localStorage.removeItem(WELCOME_WIZARD_KEY);
    setShowWelcome(true);
  };

  const skipWelcome = () => {
    setShowWelcome(false);
  };

  return {
    showWelcome,
    isLoading,
    completeWelcome,
    resetWelcome,
    skipWelcome,
  };
}