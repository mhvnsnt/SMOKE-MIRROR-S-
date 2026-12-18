import React, { useState, useEffect } from 'react';
import Act0 from './Act0';
import { MainMenu, SettingsMenu, PauseMenu } from './components/Menus';
import { params } from './look/time.js';

// ?mode=cinematic        the attract loop, straight away, nothing on screen
// ?mode=cinematic&shot=N one shot of it (used by the capture tool)
const START_CINEMATIC = params.get('mode') === 'cinematic';
// ?mode=walk opens straight into play: used by the walk test (tools/look/walk.mjs)
const START_WALK = params.get('mode') === 'walk';
const START_SHOT = params.has('shot') ? Number(params.get('shot')) : null;

export default function App() {
  const [appState, setAppState] = useState(START_CINEMATIC ? 'CINEMATIC' : START_WALK ? 'GAME' : 'BOOT');
  const [previousState, setPreviousState] = useState('MENU');
  const [hasSave, setHasSave] = useState(false);

  useEffect(() => {
    if (appState !== 'TITLE' && !(appState === 'CINEMATIC' && !START_CINEMATIC)) return;
    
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
      if (appState === 'TITLE' || appState === 'CINEMATIC') {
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
    
    if (START_CINEMATIC || START_WALK) return;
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

      {/* The title sits over the engine's own attract loop: the promo, live.
          No "press any button" text — any key, button or tap still starts. */}
      {(appState === 'TITLE' || appState === 'CINEMATIC') && (
        <Act0 cinematic cinematicShot={START_SHOT} isPaused={false} onPause={() => { if (!START_CINEMATIC) setAppState('MENU'); }} />
      )}
      {appState === 'TITLE' && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center"
             onClick={() => setAppState('MENU')}
        >
          <h1 className="relative text-5xl md:text-7xl font-black tracking-[0.18em] text-white/85 uppercase sm-title-fade"
              style={{ textShadow: '0 0 30px rgba(64,0,255,0.45)' }}>
            SMOKE <span className="text-[#FF8A00]/80">&</span> MIRRORS
          </h1>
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
