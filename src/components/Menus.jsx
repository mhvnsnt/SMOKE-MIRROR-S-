import React, { useState, useMemo } from 'react';
import { loadSettings, saveSettings, defaultSettings } from '../store/settings';
import { useGamepadUI } from '../hooks/useGamepadUI';

function LyraMenuButton({ children, onClick, active, onPointerEnter }) {
  return (
    <button 
      onClick={onClick}
      onPointerEnter={onPointerEnter}
      className={`block w-full text-left px-8 py-4 text-2xl font-bold tracking-widest uppercase transition-all duration-200 focus:outline-none
        ${active ? 'text-black bg-white scale-105 shadow-[0_0_20px_rgba(255,255,255,0.5)]' : 'text-white/70 hover:text-white hover:bg-white/10'}`}
      style={{
        clipPath: 'polygon(0 0, 100% 0, 95% 100%, 0% 100%)',
        transform: active ? 'translateX(20px)' : 'translateX(0px)'
      }}
    >
      {children}
    </button>
  );
}

export function MainMenu({ onStart, onContinue, hasSave, onOpenSettings }) {
  const items = useMemo(() => {
    const list = [];
    if (hasSave) list.push({ id: 'continue', label: 'Continue Experience', action: onContinue });
    list.push({ id: 'start', label: 'Start Experience', action: onStart });
    list.push({ id: 'settings', label: 'Options', action: onOpenSettings });
    return list;
  }, [hasSave, onContinue, onStart, onOpenSettings]);

  const { selectedIndex, setSelectedIndex } = useGamepadUI({
    isActive: true,
    items,
    onSelect: (idx, id) => items[idx].action(),
  });

  return (
    <div className="absolute inset-0 z-50 flex pointer-events-auto bg-[#0a0a0c]">
      {/* Lyra-style background styling */}
      <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent z-0" />
      <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 70% 50%, #4a5a6a 0%, transparent 60%)' }} />
      <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 to-transparent opacity-50" />
      
      <div className="relative z-10 w-full h-full flex flex-col pl-16 md:pl-32 justify-center max-w-4xl">
        <div className="mb-16">
          <h1 className="text-6xl md:text-8xl font-black italic tracking-tighter text-white mb-2 uppercase" style={{ textShadow: '4px 4px 0px rgba(0,0,0,0.5)' }}>
            SMOKE <span className="text-gray-500">&</span> MIRRORS
          </h1>
          <div className="flex items-center gap-4 text-sm font-bold tracking-[0.3em] uppercase text-blue-400">
            <span className="w-8 h-[2px] bg-blue-400" />
            Lyra Foundation // Preview Build
          </div>
        </div>
        
        <div className="space-y-4 max-w-sm">
          {items.map((item, idx) => (
            <LyraMenuButton 
              key={item.id} 
              active={idx === selectedIndex}
              onPointerEnter={() => setSelectedIndex(idx)}
              onClick={item.action}
            >
              {item.label}
            </LyraMenuButton>
          ))}
        </div>

        <div className="absolute bottom-12 left-16 md:left-32 text-white/40 text-xs font-bold tracking-widest uppercase flex gap-8">
          <span>[A] Select</span>
          <span>[D-Pad] Navigate</span>
        </div>
      </div>
    </div>
  );
}

export function SettingsMenu({ onClose }) {
  const [settings, setSettings] = useState(loadSettings());

  const updateSetting = (key, value) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  const items = useMemo(() => [
    { id: 'lookSensitivity', label: 'Look Sensitivity', type: 'slider', min: 0.1, max: 2.0, step: 0.1 },
    { id: 'touchLookSensitivity', label: 'Touch Look Sensitivity', type: 'slider', min: 0.1, max: 2.0, step: 0.1 },
    { id: 'controllerDeadzone', label: 'Controller Deadzone', type: 'slider', min: 0.0, max: 0.5, step: 0.05 },
    { id: 'invertY', label: 'Invert Y Axis', type: 'toggle' },
    { id: 'vibration', label: 'Controller Vibration', type: 'toggle' },
    { id: 'lookSmoothing', label: 'Look Smoothing', type: 'toggle' },
    { id: 'back', label: 'Back', type: 'button', action: onClose }
  ], [onClose]);

  const { selectedIndex, setSelectedIndex } = useGamepadUI({
    isActive: true,
    items,
    onSelect: (idx, id) => {
      const item = items[idx];
      if (item.type === 'button') item.action();
      else if (item.type === 'toggle') updateSetting(id, !settings[id]);
    },
    onChangeValue: (idx, direction) => {
      const item = items[idx];
      if (item.type === 'slider') {
        const current = settings[item.id];
        let next = current + (direction * item.step);
        next = Math.max(item.min, Math.min(item.max, next));
        next = Math.round(next * 100) / 100;
        updateSetting(item.id, next);
      } else if (item.type === 'toggle') {
        updateSetting(item.id, !settings[item.id]);
      }
    },
    onBack: onClose
  });

  return (
    <div className="absolute inset-0 bg-[#0a0a0c] z-50 flex pointer-events-auto">
      <div className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-black/50 z-0" />
      
      <div className="relative z-10 w-full h-full flex flex-col pl-16 md:pl-32 justify-center max-w-4xl">
        <h2 className="text-4xl md:text-5xl font-black italic tracking-tighter text-white mb-12 uppercase">
          Options
        </h2>
        
        <div className="space-y-2 max-w-xl">
          {items.map((item, idx) => {
            const active = idx === selectedIndex;
            
            if (item.type === 'button') {
              return (
                <div key={item.id} className="mt-12 max-w-xs">
                   <LyraMenuButton 
                      active={active}
                      onPointerEnter={() => setSelectedIndex(idx)}
                      onClick={item.action}
                    >
                      {item.label}
                    </LyraMenuButton>
                </div>
              );
            }
            
            return (
              <div 
                key={item.id} 
                className={`flex items-center justify-between px-6 py-4 transition-all duration-200 cursor-pointer 
                  ${active ? 'bg-white text-black scale-[1.02] shadow-lg' : 'bg-white/5 text-white/80 hover:bg-white/10'}`}
                style={{ clipPath: 'polygon(0 0, 100% 0, 98% 100%, 0% 100%)' }}
                onPointerEnter={() => setSelectedIndex(idx)}
                onClick={() => {
                  setSelectedIndex(idx);
                  if (item.type === 'toggle') updateSetting(item.id, !settings[item.id]);
                }}
              >
                <label className="font-bold tracking-wider uppercase pointer-events-none">
                  {item.label}
                </label>
                
                {item.type === 'slider' && (
                  <div className="flex items-center gap-4 pointer-events-none w-1/2">
                    <input type="range" min={item.min} max={item.max} step={item.step} 
                      value={settings[item.id]} 
                      onChange={e => {
                        setSelectedIndex(idx);
                        updateSetting(item.id, parseFloat(e.target.value));
                      }}
                      className={`w-full ${active ? 'accent-black' : 'accent-white'}`} />
                    <span className="font-mono font-bold w-12 text-right">{settings[item.id].toFixed(2)}</span>
                  </div>
                )}
                
                {item.type === 'toggle' && (
                  <div className="pointer-events-none">
                    <div className={`w-12 h-6 rounded-full p-1 transition-colors ${settings[item.id] ? (active ? 'bg-black' : 'bg-white') : 'bg-gray-500'}`}>
                      <div className={`w-4 h-4 rounded-full transition-transform ${settings[item.id] ? 'translate-x-6' : 'translate-x-0'} ${settings[item.id] && active ? 'bg-white' : 'bg-black'}`} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="absolute bottom-12 left-16 md:left-32 text-white/40 text-xs font-bold tracking-widest uppercase flex gap-8">
          <span>[A] Select / Toggle</span>
          <span>[D-Pad L/R] Adjust</span>
          <span>[B] Back</span>
        </div>
      </div>
    </div>
  );
}

export function PauseMenu({ onResume, onOpenSettings, onQuit }) {
  const items = useMemo(() => [
    { id: 'resume', label: 'Resume', action: onResume },
    { id: 'settings', label: 'Options', action: onOpenSettings },
    { id: 'quit', label: 'Return to Main Menu', action: onQuit }
  ], [onResume, onOpenSettings, onQuit]);

  const { selectedIndex, setSelectedIndex } = useGamepadUI({
    isActive: true,
    items,
    onSelect: (idx) => items[idx].action(),
    onBack: onResume,
    onPause: onResume
  });

  return (
    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex pointer-events-auto">
      <div className="absolute top-0 left-0 w-1/3 h-full bg-gradient-to-r from-black/90 to-transparent z-0" />
      
      <div className="relative z-10 w-full h-full flex flex-col pl-16 md:pl-32 justify-center max-w-4xl">
        <h2 className="text-5xl font-black italic tracking-tighter text-white mb-12 uppercase" style={{ textShadow: '4px 4px 0px rgba(0,0,0,0.5)' }}>
          PAUSED
        </h2>
        
        <div className="space-y-4 max-w-sm">
           {items.map((item, idx) => (
            <LyraMenuButton 
              key={item.id} 
              active={idx === selectedIndex}
              onPointerEnter={() => setSelectedIndex(idx)}
              onClick={item.action}
            >
              {item.label}
            </LyraMenuButton>
          ))}
        </div>
      </div>
    </div>
  );
}
