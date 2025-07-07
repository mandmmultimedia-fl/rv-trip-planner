import { useState } from "react";
import { Link } from "wouter";
import { Construction, Menu } from "lucide-react";

export default function SharedHeader() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="bg-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-14 sm:h-16">
          <div className="flex items-center space-x-2 sm:space-x-3">
            <Construction className="h-6 w-6 sm:h-8 sm:w-8 text-forest" />
            <h1 className="text-lg sm:text-2xl font-bold text-foreground">RV Trip Planner</h1>
          </div>
          <nav className="hidden md:flex space-x-8">
            <Link href="/" className="text-muted-foreground hover:text-forest-600 transition-colors">Dashboard</Link>
            <Link href="/my-trips" className="text-muted-foreground hover:text-forest-600 transition-colors">My Trips</Link>
            <Link href="/saved-places" className="text-muted-foreground hover:text-forest-600 transition-colors">Saved Places</Link>
            <Link href="/packing-list" className="text-muted-foreground hover:text-forest-600 transition-colors">Packing List</Link>
            <Link href="/profile" className="text-muted-foreground hover:text-forest-600 transition-colors">Profile</Link>
          </nav>
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden text-muted-foreground p-2 rounded-lg hover:bg-muted active:bg-accent transition-colors touch-manipulation"
          >
            <Menu className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
        </div>
      </div>
      
      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white border-t shadow-lg">
          <nav className="px-4 py-3 space-y-3">
            <Link 
              href="/" 
              className="block text-muted-foreground hover:text-forest-600 transition-colors py-2"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Dashboard
            </Link>
            <Link 
              href="/my-trips" 
              className="block text-muted-foreground hover:text-forest-600 transition-colors py-2"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              My Trips
            </Link>
            <Link 
              href="/saved-places" 
              className="block text-muted-foreground hover:text-forest-600 transition-colors py-2"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Saved Places
            </Link>
            <Link 
              href="/packing-list" 
              className="block text-muted-foreground hover:text-forest-600 transition-colors py-2"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Packing List
            </Link>
            <Link 
              href="/profile" 
              className="block text-muted-foreground hover:text-forest-600 transition-colors py-2"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Profile
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}