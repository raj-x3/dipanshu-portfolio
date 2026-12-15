export type ViewPreset =
  | 'front'
  | 'left-three-quarter'
  | 'left-profile'
  | 'back'
  | 'right-profile'
  | 'right-three-quarter';

export const VIEW_PRESET_ANGLES: Record<ViewPreset, { yaw: number; pitch: number; label: string }> = {
  front: { yaw: 0, pitch: 0, label: 'FRONT' },
  'left-three-quarter': { yaw: -Math.PI * 0.25, pitch: 0.03, label: 'LEFT 3/4' },
  'left-profile': { yaw: -Math.PI * 0.5, pitch: 0, label: 'LEFT PROFILE' },
  back: { yaw: Math.PI, pitch: 0.04, label: 'BACK' },
  'right-profile': { yaw: Math.PI * 0.5, pitch: 0, label: 'RIGHT PROFILE' },
  'right-three-quarter': { yaw: Math.PI * 0.25, pitch: 0.03, label: 'RIGHT 3/4' },
};

export function createDragControls(
  element: HTMLElement,
  onBurst?: () => void
) {
  let dragging = false;
  let movedDistance = 0;
  let lastX = 0;
  let lastY = 0;

  let targetOrbitYaw = 0;
  let targetOrbitPitch = 0;
  let currentOrbitYaw = 0;
  let currentOrbitPitch = 0;
  let velocityYaw = 0;
  let velocityPitch = 0;

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    dragging = true;
    movedDistance = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    velocityYaw = 0;
    velocityPitch = 0;
    element.setPointerCapture?.(e.pointerId);
    element.style.cursor = 'grabbing';
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    movedDistance += Math.hypot(dx, dy);

    const yawDelta = dx * 0.0085;
    const pitchDelta = dy * 0.0045;

    targetOrbitYaw += yawDelta;
    targetOrbitPitch = Math.max(-0.48, Math.min(0.48, targetOrbitPitch + pitchDelta));
    velocityYaw = yawDelta;
    velocityPitch = pitchDelta;
  };

  const endDrag = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    element.releasePointerCapture?.(e.pointerId);
    element.style.cursor = 'grab';

    // Short click triggers particle dispersion & smooth restoration
    if (movedDistance < 6) {
      onBurst?.();
    }
  };

  element.style.cursor = 'grab';
  element.addEventListener('pointerdown', onPointerDown);
  element.addEventListener('pointermove', onPointerMove);
  element.addEventListener('pointerup', endDrag);
  element.addEventListener('pointercancel', endDrag);

  const setPreset = (preset: ViewPreset) => {
    const cfg = VIEW_PRESET_ANGLES[preset];
    targetOrbitYaw = cfg.yaw;
    targetOrbitPitch = cfg.pitch;
    velocityYaw = 0;
    velocityPitch = 0;
  };

  const step = (dt: number) => {
    if (!dragging) {
      targetOrbitYaw += velocityYaw * (dt * 30);
      targetOrbitPitch = Math.max(-0.48, Math.min(0.48, targetOrbitPitch + velocityPitch * (dt * 20)));
      const friction = Math.exp(-6.5 * dt);
      velocityYaw *= friction;
      velocityPitch *= friction;
    }

    const smooth = 1 - Math.exp(-7.5 * dt);
    currentOrbitYaw += (targetOrbitYaw - currentOrbitYaw) * smooth;
    currentOrbitPitch += (targetOrbitPitch - currentOrbitPitch) * smooth;

    return {
      yaw: currentOrbitYaw,
      pitch: currentOrbitPitch,
      isDragging: dragging,
    };
  };

  const dispose = () => {
    element.removeEventListener('pointerdown', onPointerDown);
    element.removeEventListener('pointermove', onPointerMove);
    element.removeEventListener('pointerup', endDrag);
    element.removeEventListener('pointercancel', endDrag);
  };

  return { setPreset, step, dispose };
}
