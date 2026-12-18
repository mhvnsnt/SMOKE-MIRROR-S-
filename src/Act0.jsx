import React, { useState, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PointerLockControls, Box } from '@react-three/drei';
import * as THREE from 'three';
import { loadSettings } from './store/settings';
import { Environment } from './components/Environment';
import { LookPost } from './look/LookPost.jsx';
import { LookReflections } from './look/Sets.jsx';
import { CinematicCamera } from './look/Cinematic.jsx';
import { isCapture, simTime } from './look/time.js';
import { walkable } from './look/walkable.js';
import { look } from './look/tokens.js';

import paletteData from '../data/palette.json';
import act0Beats from '../data/act0-beats.json';

const AMBIENT_DEEP_BLUE = paletteData.opening_palette.tokens["Ambient.DeepBlue"].hex; 
const DISCOVERY_NEON_GREEN = paletteData.opening_palette.tokens["Discovery.NeonGreen"].hex;
const ROYAL_BLUE = paletteData.opening_palette.tokens["Ambient.RoyalBlue"].hex;   // #4000FF
const WARM_AMBER = paletteData.opening_palette.tokens["Warm.Amber"].hex;          // #FF8A00
// Derived from the canonical blue rather than invented greys.
const VOID_FLOOR   = '#02030c';                 // the darkest the ground reaches
const SWITCH_SPENT = '#123018';                 // a spent switch: dead green, not grey

// --- AUDIO GENERATORS ---
function generateClang() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(100, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.5);
  gain.gain.setValueAtTime(0.5, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.5);
}

function generateThud() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(60, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(20, ctx.currentTime + 0.1);
  gain.gain.setValueAtTime(0.2, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.1);
}

// --- GLOBAL INPUT STATE ---
const inputState = {
  move: { x: 0, y: 0 },
  look: { x: 0, y: 0 },
  interact: false,
  keys: { w: false, a: false, s: false, d: false, e: false }
};

const applyDeadzone = (val, dz = 0.2) => Math.abs(val) > dz ? val : 0;

const pollGamepad = () => {
  const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
  let gpMoveX = 0, gpMoveY = 0, gpLookX = 0, gpLookY = 0, gpInteract = false, gpPause = false;
  let debugInfo = "No controller detected";
  
  for (let i = 0; i < gamepads.length; i++) {
    const gp = gamepads[i];
    if (!gp || !gp.connected) continue;
    
    // Left Stick
    const lx = applyDeadzone(gp.axes[0]);
    const ly = applyDeadzone(gp.axes[1]);
    // Right Stick
    const rx = applyDeadzone(gp.axes[2]);
    const ry = applyDeadzone(gp.axes[3]);
    
    if (Math.abs(lx) > Math.abs(gpMoveX)) gpMoveX = lx;
    if (Math.abs(ly) > Math.abs(gpMoveY)) gpMoveY = ly;
    if (Math.abs(rx) > Math.abs(gpLookX)) gpLookX = rx;
    if (Math.abs(ry) > Math.abs(gpLookY)) gpLookY = ry;
    
    // Standard mapping: Face Button Bottom (A) is 0
    if (gp.buttons[0]?.pressed) { gpInteract = true; }
    if (gp.buttons[9]?.pressed) {
      gpPause = true;
    }

    
    debugInfo = `CONNECTED: ${gp.id}\nMapping: ${gp.mapping}\nLeft Stick: ${lx.toFixed(2)}, ${ly.toFixed(2)}\nRight Stick: ${rx.toFixed(2)}, ${ry.toFixed(2)}\nButton A: ${gpInteract}`;
  }
  return { gpMoveX, gpMoveY, gpLookX, gpLookY, gpInteract, gpPause, debugInfo };
};


// --- PLAYER CONTROLLER ---

function Player({ isActivated, setInteractPrompt, onInteract, isPaused }) {
  const settings = loadSettings();

  const { camera } = useThree();
  const pitch = useRef(0);
  const yaw = useRef(0);
  const switchPos = new THREE.Vector3(0, 1.5, -5.1);

  
  // The walk test (tools/look/walk.mjs) steers through this, only in capture mode.
  useEffect(() => {
    if (!isCapture) return;
    window.__SM_WALK = {
      pos: () => [camera.position.x, camera.position.y, camera.position.z],
      setYaw: (y) => { yaw.current = y; pitch.current = 0; },
      keys: inputState.keys,
    };
    return () => { delete window.__SM_WALK; };
  }, [camera]);

  useFrame((state, delta) => {
    if (isPaused) return;
    
    const gp = pollGamepad();

    
    // Movement
    let moveX = gp.gpMoveX;
    let moveY = gp.gpMoveY; 
    
    if (inputState.keys.d) moveX += 1;
    if (inputState.keys.a) moveX -= 1;
    if (inputState.keys.s) moveY += 1;
    if (inputState.keys.w) moveY -= 1;
    
    if (inputState.move.x !== 0 || inputState.move.y !== 0) {
      moveX = inputState.move.x;
      moveY = inputState.move.y;
    }
    
    const moveVec = new THREE.Vector2(moveX, moveY);
    if (moveVec.length() > 1) moveVec.normalize();

    
    // Look (Gamepad + Touch)
    if (!document.pointerLockElement) {
      const deadzone = settings.controllerDeadzone;
      const lx = Math.abs(gp.gpLookX) > deadzone ? gp.gpLookX : 0;
      const ly = Math.abs(gp.gpLookY) > deadzone ? gp.gpLookY : 0;
      
      const invert = settings.invertY ? -1 : 1;
      const sens = settings.lookSensitivity;
      const touchSens = settings.touchLookSensitivity;
      
      yaw.current -= lx * delta * 2.5 * sens;
      pitch.current -= ly * delta * 2.5 * sens * invert;
      
      yaw.current -= inputState.look.x * touchSens;
      pitch.current -= inputState.look.y * touchSens * invert;
      
      inputState.look.x = 0;
      inputState.look.y = 0;
      
      pitch.current = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, pitch.current));
      
      camera.quaternion.setFromEuler(new THREE.Euler(pitch.current, yaw.current, 0, 'YXZ'));
    }


    // Apply Movement
    const speed = 4.0;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    forward.y = 0; forward.normalize();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    right.y = 0; right.normalize();
    
    const velocity = new THREE.Vector3();
    velocity.add(forward.multiplyScalar(-moveVec.y)); 
    velocity.add(right.multiplyScalar(moveVec.x));
    velocity.normalize().multiplyScalar(speed * delta);
    
    // Walkable space. The corridor beyond the doorway is REAL, not a backdrop —
    // the player can walk all the way to the amber doorway at z=-80.
    // Walkable space lives in src/look/walkable.js: every room in the
    // promo-look sets can be entered, and tests/walk.test.mjs proves it.

    // Axis-separated so the player SLIDES along a wall instead of sticking to
    // it. A single all-or-nothing test is what makes a room feel like it is
    // full of invisible walls even when the geometry is correct.
    const px = camera.position.x, pz = camera.position.z;
    const nx = px + velocity.x, nz = pz + velocity.z;
    let moved = false;
    if (walkable(nx, pz)) { camera.position.x = nx; moved = true; }
    if (walkable(camera.position.x, nz)) { camera.position.z = nz; moved = true; }

    if (!moved && velocity.length() > 0 && !isActivated && Math.random() < 0.05) {
      generateThud();
    }
    
    // Interaction
    const dist = camera.position.distanceTo(switchPos);
    const canInteract = dist < 2.5 && !isActivated;
    setInteractPrompt(canInteract);
    
    if (canInteract && (gp.gpInteract || inputState.interact || inputState.keys.e)) {
      onInteract();
      inputState.interact = false;
    }
  });

  return null;
}

// Exposes the renderer to the capture tool (tools/look/capture.mjs): with
// frameloop="never", window.__SM_RENDER(t) renders exactly the moment t.
function CaptureBridge() {
  const { advance, scene } = useThree();
  useEffect(() => {
    // t is in seconds; r3f's clock follows it, so delta between calls is exact
    window.__SM_RENDER = (t) => { window.__SM_TIME = t; advance(t); return true; };
    // capture-only: lets the look tools inspect what is on screen
    window.__SM_SCENE = scene;
    window.__SM_READY = true;
    return () => { delete window.__SM_RENDER; delete window.__SM_SCENE; window.__SM_READY = false; };
  }, [advance, scene]);
  return null;
}

// Remembers the moment the switch woke the structure, in the look clock, so
// the corridor fixtures can wake in sequence from it.
function WakeClock({ isActivated, onWake }) {
  const was = useRef(isActivated);
  useFrame((state) => {
    if (isActivated && !was.current) onWake(simTime(state));
    was.current = isActivated;
  });
  return null;
}

export default function Act0({ onPause, isPaused, cinematic = false, cinematicShot = null }) {
  const settings = loadSettings();
    const [isActivated, setIsActivated] = useState(() => localStorage.getItem('sm_act0_activated') === 'true');
  const [interactPrompt, setInteractPrompt] = useState(false);
  const [flickerState, setFlickerState] = useState(0); 
  const [wakeAt, setWakeAt] = useState(-100);
  // Touch controls exist only where touch exists, and carry no letters.
  const [touchUI, setTouchUI] = useState(() => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  // The cinematic shows the world awake without writing the player's save.
  const awake = cinematic || isActivated;

  
  // Poll gamepad for pause
  useEffect(() => {
    let frame;
    const loop = () => {
      if (!isPaused) {
        const gp = pollGamepad();
        if (gp.gpPause) {
          onPause();
        }
      }
      frame = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(frame);
  }, [onPause]);

  const joystickRef = useRef(null);
  const [joystickThumb, setJoystickThumb] = useState({ x: 0, y: 0 });
  const lastLookTouch = useRef({ x: 0, y: 0 });
  const containerRef = useRef(null);

  useEffect(() => {
    
    
    const handleKeyDown = (e) => {
      const code = e.code;
      if (code === 'Escape') {
        onPause();
        return;
      }

      if (code === 'KeyW') inputState.keys.w = true;
      if (code === 'KeyA') inputState.keys.a = true;
      if (code === 'KeyS') inputState.keys.s = true;
      if (code === 'KeyD') inputState.keys.d = true;
      if (code === 'KeyE') inputState.keys.e = true;
      
      // Prevent browser spatial navigation/scrolling
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        e.preventDefault();
      }
    };
    
    const handleKeyUp = (e) => {
      const code = e.code;
      if (code === 'KeyW') inputState.keys.w = false;
      if (code === 'KeyA') inputState.keys.a = false;
      if (code === 'KeyS') inputState.keys.s = false;
      if (code === 'KeyD') inputState.keys.d = false;
      if (code === 'KeyE') inputState.keys.e = false;
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const requestPointerLock = () => {
    
    if (containerRef.current) containerRef.current.focus();
  };

  // TOUCH HANDLERS
  const handleJoystickStart = (e) => { 
    e.target.setPointerCapture(e.pointerId);
    handleJoystickMove(e); 
  };
  
  const handleJoystickMove = (e) => {
    if (!joystickRef.current) return;
    const rect = joystickRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2;
    
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    
    setJoystickThumb({ x: dx, y: dy });
    inputState.move.x = dx / maxR;
    inputState.move.y = dy / maxR;
  };
  
  const handleJoystickEnd = (e) => {
    e.target.releasePointerCapture(e.pointerId);
    setJoystickThumb({ x: 0, y: 0 });
    inputState.move.x = 0;
    inputState.move.y = 0;
  };

  const handleLookStart = (e) => {
    e.target.setPointerCapture(e.pointerId);
    lastLookTouch.current = { x: e.clientX, y: e.clientY };
  };
  
  const handleLookMove = (e) => {
    if (e.buttons > 0 || e.pointerType === 'touch') {
      const dx = e.clientX - lastLookTouch.current.x;
      const dy = e.clientY - lastLookTouch.current.y;
      inputState.look.x += dx * 0.005;
      inputState.look.y += dy * 0.005;
      lastLookTouch.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleInteract = () => {
    if (isActivated || flickerState > 0) return;
    setFlickerState(1); 
    setInteractPrompt(false);
    
    setTimeout(() => {
      generateClang();
      setFlickerState(2);
      
      let flickerCount = 0;
      const flickerInterval = setInterval(() => {
        setFlickerState(prev => prev === 2 ? 2.5 : 2);
        flickerCount++;
        if (flickerCount > 6) {
          clearInterval(flickerInterval);
          setFlickerState(3);
          setIsActivated(true);
          localStorage.setItem('sm_act0_activated', 'true');
        }
      }, 300);
    }, 1500);
  };

  return (
    <div 
      ref={containerRef}
      tabIndex={0}
      className="w-full h-full relative bg-black font-sans selection:bg-none select-none overflow-hidden touch-none outline-none focus:outline-none"
      onClick={requestPointerLock}
    >
      
      
      {/* No control text, ever (look-spec.json -> presentation). The look zone is
          invisible; the joystick and the interact ring appear only on touch
          devices, and name no key or button. The cinematic shows nothing. */}
      {!cinematic && (
        <div className="absolute inset-0 z-40 pointer-events-none touch-none"
             onPointerDownCapture={(e) => { if (e.pointerType === 'touch') setTouchUI(true); }}>
          <div 
            className="absolute top-0 right-0 w-1/2 h-full pointer-events-auto touch-none"
            onPointerDown={(e) => { if (e.pointerType === 'touch') setTouchUI(true); handleLookStart(e); }}
            onPointerMove={handleLookMove}
            onPointerUp={(e) => e.target.releasePointerCapture(e.pointerId)}
            onPointerCancel={(e) => e.target.releasePointerCapture(e.pointerId)}
          />
          {touchUI && (
            <div 
              ref={joystickRef}
              className="absolute bottom-12 left-12 w-32 h-32 rounded-full border border-white/10 bg-white/[0.03] pointer-events-auto touch-none"
              onPointerDown={handleJoystickStart}
              onPointerMove={(e) => { if (e.buttons > 0 || e.pointerType === 'touch') handleJoystickMove(e); }}
              onPointerUp={handleJoystickEnd}
              onPointerCancel={handleJoystickEnd}
            >
              <div 
                className="absolute w-12 h-12 rounded-full bg-white/20 -ml-6 -mt-6 pointer-events-none transition-transform duration-75"
                style={{ left: `calc(50% + ${joystickThumb.x}px)`, top: `calc(50% + ${joystickThumb.y}px)` }}
              />
            </div>
          )}
          {touchUI && interactPrompt && flickerState === 0 && (
            <button 
              aria-label="interact"
              className="absolute bottom-16 right-16 w-16 h-16 rounded-full border-2 border-[#72FF18]/50 bg-[#72FF18]/15 pointer-events-auto touch-none active:bg-[#72FF18]/40"
              onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); inputState.interact = true; }}
            />
          )}
        </div>
      )}
      
      {/* Tone mapping moved into the grade pass (src/look/LookPost.jsx): the
          renderer writes linear HDR, bloom reads it, and the grade applies
          exposure -> ACES -> split tone -> a black floor that resolves to
          #081052, so the canonical blue survives the curve (the reason Linear
          was chosen here before). */}
      <Canvas
        camera={{ position: [0, 1.5, 2], fov: cinematic ? look.camera.fov : 70 }}
        dpr={isCapture ? 1 : [1, 2]}
        frameloop={isCapture ? 'never' : 'always'}
        gl={{ antialias: false, toneMapping: THREE.NoToneMapping, preserveDrawingBuffer: isCapture }}
      >
        <color attach="background" args={[AMBIENT_DEEP_BLUE]} />
        {/* Exponential fog to the canonical blue, never to black. */}
        <fogExp2 attach="fog" args={[AMBIENT_DEEP_BLUE, awake ? look.atmosphere.fog.density_awake : look.atmosphere.fog.density_dark]} />
        <ambientLight intensity={awake ? 0.22 : 0.12} color={AMBIENT_DEEP_BLUE} />
        <hemisphereLight args={[AMBIENT_DEEP_BLUE, VOID_FLOOR, awake ? 0.22 : 0.11]} />
        
        <group position={[0, 1.5, -5]}>
          <Box args={[0.2, 0.3, 0.1]}>
            <meshStandardMaterial 
              color={awake ? SWITCH_SPENT : DISCOVERY_NEON_GREEN} 
              emissive={awake ? VOID_FLOOR : DISCOVERY_NEON_GREEN} 
              emissiveIntensity={awake ? 0 : 0.8} 
              toneMapped={false} 
            />
          </Box>
          {!awake && <pointLight color={DISCOVERY_NEON_GREEN} intensity={2.2} distance={14} decay={1.6} />}
        </group>
        
        <LookReflections />
        <Environment isActivated={awake} flickerState={cinematic ? 3 : flickerState} wakeAt={cinematic ? -100 : wakeAt} />
        <WakeClock isActivated={isActivated} onWake={setWakeAt} />

        {cinematic ? (
          <CinematicCamera only={cinematicShot} />
        ) : (
          <>
            <Player isActivated={isActivated} setInteractPrompt={setInteractPrompt} onInteract={handleInteract} isPaused={isPaused} />
            <PointerLockControls selector="#root" />
          </>
        )}
        {isCapture && <CaptureBridge />}
        <LookPost />
      </Canvas>
    </div>
  );
}
