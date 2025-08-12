import { useState } from "react";
import { Button } from "@/components/ui/button";
import { WelcomeWizard } from "./WelcomeWizard";
import { Bot, HelpCircle } from "lucide-react";

export function WelcomeButton() {
  const [showWelcome, setShowWelcome] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowWelcome(true)}
        className="flex items-center space-x-2 text-green-700 border-green-200 hover:bg-green-50"
      >
        <Bot className="w-4 h-4" />
        <span>Meet RV Harvey</span>
        <HelpCircle className="w-4 h-4" />
      </Button>
      
      <WelcomeWizard
        isOpen={showWelcome}
        onComplete={() => setShowWelcome(false)}
        onClose={() => setShowWelcome(false)}
      />
    </>
  );
}