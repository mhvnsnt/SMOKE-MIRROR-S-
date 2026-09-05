import { useEffect, useRef, useState } from 'react';

export function useGamepadUI({ isActive, items, onSelect, onBack, onPause, onChangeValue }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const lastInputTime = useRef(0);
  const DEBOUNCE = 180; // ms

  useEffect(() => {
    if (!isActive) return;

    let frame;
    const loop = () => {
      const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
      const now = performance.now();

      for (let i = 0; i < gamepads.length; i++) {
        const gp = gamepads[i];
        if (!gp || !gp.connected) continue;

        if (now - lastInputTime.current < DEBOUNCE) continue;

        let moved = false;

        // D-Pad Up (12) or Left Stick Y < -0.5
        if (gp.buttons[12]?.pressed || gp.axes[1] < -0.5) {
          setSelectedIndex((s) => (s > 0 ? s - 1 : items.length - 1));
          moved = true;
        }
        // D-Pad Down (13) or Left Stick Y > 0.5
        else if (gp.buttons[13]?.pressed || gp.axes[1] > 0.5) {
          setSelectedIndex((s) => (s < items.length - 1 ? s + 1 : 0));
          moved = true;
        }
        // D-Pad Left (14) or Left Stick X < -0.5
        else if (gp.buttons[14]?.pressed || gp.axes[0] < -0.5) {
          if (onChangeValue) onChangeValue(selectedIndex, -1);
          moved = true;
        }
        // D-Pad Right (15) or Left Stick X > 0.5
        else if (gp.buttons[15]?.pressed || gp.axes[0] > 0.5) {
          if (onChangeValue) onChangeValue(selectedIndex, 1);
          moved = true;
        }
        // A Button (0) - Confirm
        else if (gp.buttons[0]?.pressed) {
          if (onSelect) onSelect(selectedIndex, items[selectedIndex].id);
          moved = true;
        }
        // B Button (1) - Cancel/Back
        else if (gp.buttons[1]?.pressed) {
          if (onBack) onBack();
          moved = true;
        }
        // Start/Menu Button (9)
        else if (gp.buttons[9]?.pressed) {
          if (onPause) onPause();
          moved = true;
        }

        if (moved) {
          lastInputTime.current = now;
          break; // Process one gamepad at a time
        }
      }
      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
    
    return () => cancelAnimationFrame(frame);
  }, [isActive, items, selectedIndex, onSelect, onBack, onPause, onChangeValue]);

  // Keyboard support
  useEffect(() => {
    if (!isActive) return;
    
    const handleKeyDown = (e) => {
      let moved = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        setSelectedIndex((s) => (s > 0 ? s - 1 : items.length - 1));
        moved = true;
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        setSelectedIndex((s) => (s < items.length - 1 ? s + 1 : 0));
        moved = true;
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        if (onChangeValue) onChangeValue(selectedIndex, -1);
        moved = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        if (onChangeValue) onChangeValue(selectedIndex, 1);
        moved = true;
      } else if (e.code === 'Enter' || e.code === 'Space') {
        if (onSelect) onSelect(selectedIndex, items[selectedIndex].id);
        moved = true;
      } else if (e.code === 'Escape' || e.code === 'Backspace') {
        if (onBack && e.code === 'Backspace') onBack();
        else if (onPause && e.code === 'Escape') onPause();
        else if (onBack) onBack(); // Fallback for Escape mapped to back
        moved = true;
      }
      
      if (moved) {
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, items, selectedIndex, onSelect, onBack, onPause, onChangeValue]);

  return { selectedIndex, setSelectedIndex };
}
