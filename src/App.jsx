import React, { useState, useEffect } from 'react';
import Act0 from './Act0';
import { MainMenu, SettingsMenu, PauseMenu } from './components/Menus';

export default function App() {
  const [appState, setAppState] = useState('BOOT');
  const [previousState, setPreviousState] = useState('MENU');
  const [hasSave, setHasSave] = useState(false);

  useEffect(() => {
    if (appState !== 'TITLE') return;
    
    const handleKeyDown = (e) => setAppState('MENU');
    window.addEventListener('keydown', handleKeyDown);
    
    let frame;
    const loop = () => {
      const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (let i = 0; i < gamepads.length; i++) {
        const gp = gamepads[i];
        if (gp && gp.buttons.some(b => b.pressed)) {
          setAppState('MENU');
          break;
        }
      }
      if (appState === 'TITLE') {
        frame = requestAnimationFrame(loop);
      }
    };
    frame = requestAnimationFrame(loop);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      cancelAnimationFrame(frame);
    };
  }, [appState]);


  useEffect(() => {
    if (appState === 'PAUSE' || appState === 'MENU' || appState === 'SETTINGS' || appState === 'TITLE') {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    }
  }, [appState]);

  
  useEffect(() => {
    const activated = localStorage.getItem('sm_act0_activated');
    if (activated === 'true') {
      setHasSave(true);
    }
    
    // Simulate boot
    
    const bootTimer = setTimeout(() => {
      setAppState('TITLE');
    }, 1500);

    
    return () => clearTimeout(bootTimer);
  }, []);

  const handleStartNew = () => {
    localStorage.removeItem('sm_act0_activated');
    setHasSave(false);
    setAppState('GAME');
  };

  const handleContinue = () => {
    setAppState('GAME');
  };

  return (
    <div className="w-full h-full relative bg-black font-sans selection:bg-none select-none overflow-hidden touch-none outline-none">
      
      {appState === 'BOOT' && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0a0a0c]">
          <div className="text-blue-500 text-7xl mb-8 font-black italic tracking-tighter">LYRA</div>
          <p className="text-white/30 tracking-[0.3em] text-xs uppercase animate-pulse">Initializing Framework...</p>
        </div>
      )}

      {appState === 'TITLE' && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0a0a0c]"
             onClick={() => setAppState('MENU')}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent z-0" />
          <div className="relative z-10 flex flex-col items-center">
            <h1 className="text-6xl md:text-8xl font-black italic tracking-tighter text-white mb-24 uppercase" style={{ textShadow: '4px 4px 0px rgba(0,0,0,0.5)' }}>
              SMOKE <span className="text-gray-500">&</span> MIRRORS
            </h1>
            <p className="text-white/50 tracking-[0.3em] text-sm uppercase animate-pulse">Press Any Button To Start</p>
          </div>
        </div>
      )}


      {(appState === 'MENU' || appState === 'PAUSE' || appState === 'SETTINGS') && (
        <div className="absolute inset-0 z-10 bg-black" /> // Background for menus
      )}
      
      {appState === 'MENU' && (
        <MainMenu 
          onStart={handleStartNew} 
          onContinue={handleContinue}
          hasSave={hasSave}
          onOpenSettings={() => { setPreviousState('MENU'); setAppState('SETTINGS'); }}
        />
      )}

      {appState === 'SETTINGS' && (
        <SettingsMenu onClose={() => setAppState(previousState)} />
      )}

      {/* Render Act0 underlying if we're in game or pause so we don't unmount it */}
      {(appState === 'GAME' || appState === 'PAUSE') && (
        <Act0 onPause={() => setAppState('PAUSE')} isPaused={appState === 'PAUSE'} />
      )}

      {appState === 'PAUSE' && (
        <PauseMenu 
          onResume={() => setAppState('GAME')}
          onOpenSettings={() => { setPreviousState('PAUSE'); setAppState('SETTINGS'); }}
          onQuit={() => {
            const activated = localStorage.getItem('sm_act0_activated');
            if (activated === 'true') setHasSave(true);
            setAppState('MENU');
          }}
        />
      )}
    </div>
  );
}
