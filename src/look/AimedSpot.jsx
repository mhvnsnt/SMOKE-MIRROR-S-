import React, { useRef, useEffect } from 'react';

// A spotlight that actually points where you tell it. `target-position` does
// nothing in r3f (the default target sits at the origin and is never added to
// the scene). This mounts a real target and binds it. (Moved here from
// Environment.jsx so the look sets can use it too; behaviour unchanged.)
export function AimedSpot({ position, aim, ...props }) {
  const light = useRef();
  const target = useRef();
  useEffect(() => {
    if (light.current && target.current) {
      light.current.target = target.current;
      target.current.updateMatrixWorld();
    }
  });
  return (
    <>
      <spotLight ref={light} position={position} {...props} />
      <object3D ref={target} position={aim} />
    </>
  );
}
