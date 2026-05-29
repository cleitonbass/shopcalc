import React, { useState, useEffect } from 'react';
import { Home } from './components/Home';
import { ActiveSession } from './components/ActiveSession';
import { ShoppingSession } from './types';
import { getSessions } from './lib/storage';

export default function App() {
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  
  // Quick way to ensure we handle initial load if needed
  useEffect(() => {
    // Optionally auto-open last incomplete session? No, let's keep it manual.
  }, []);

  const handleStartSession = (id: string) => {
    setCurrentSessionId(id);
  };

  const handleBackHome = () => {
    setCurrentSessionId(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <main className="max-w-4xl mx-auto h-screen flex flex-col bg-white shadow-sm overflow-hidden relative border-x border-gray-200">
        {currentSessionId ? (
          <ActiveSession sessionId={currentSessionId} onBack={handleBackHome} />
        ) : (
          <Home onStartSession={handleStartSession} />
        )}
      </main>
    </div>
  );
}
