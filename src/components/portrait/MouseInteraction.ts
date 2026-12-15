export type MouseInteractionState = {
  targetYaw: number;
  targetPitch: number;
  currentYaw: number;
  currentPitch: number;
  ndcX: number;
  ndcY: number;
  hover: number;
  targetHover: number;
};

const MAX_YAW_RAD = 0.24; // ~13.7 deg natural cursor follow
const MAX_PITCH_RAD = 0.14; // ~8 deg vertical follow

export function createMouseInteraction(element: HTMLElement) {
  const state: MouseInteractionState = {
    targetYaw: 0,
    targetPitch: 0,
    currentYaw: 0,
    currentPitch: 0,
    ndcX: 0,
    ndcY: 0,
    hover: 0,
    targetHover: 0,
  };

  let inside = false;

  const updatePointer = (clientX: number, clientY: number) => {
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);

    state.ndcX = Math.max(-1, Math.min(1, nx));
    state.ndcY = Math.max(-1, Math.min(1, ny));
    state.targetYaw = state.ndcX * MAX_YAW_RAD;
    state.targetPitch = -state.ndcY * MAX_PITCH_RAD;
    state.targetHover = 1;
  };

  const onPointerMove = (e: PointerEvent) => {
    inside = true;
    updatePointer(e.clientX, e.clientY);
  };

  const onWindowMouseMove = (e: MouseEvent) => {
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const nx = Math.max(-1.2, Math.min(1.2, (e.clientX - cx) / Math.max(260, rect.width * 0.85)));
    const ny = Math.max(-1.2, Math.min(1.2, -(e.clientY - cy) / Math.max(260, rect.height * 0.85)));

    if (!inside) {
      state.targetYaw = nx * MAX_YAW_RAD * 0.72;
      state.targetPitch = -ny * MAX_PITCH_RAD * 0.72;
      state.ndcX = nx;
      state.ndcY = ny;
      state.targetHover = 0.35;
    }
  };

  const onPointerLeave = () => {
    inside = false;
    state.targetYaw = 0;
    state.targetPitch = 0;
    state.targetHover = 0;
  };

  element.addEventListener('pointermove', onPointerMove);
  element.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('mousemove', onWindowMouseMove, { passive: true });

  const step = (dt: number) => {
    const smooth = 1 - Math.exp(-5.2 * dt);
    state.currentYaw += (state.targetYaw - state.currentYaw) * smooth;
    state.currentPitch += (state.targetPitch - state.currentPitch) * smooth;
    state.hover += (state.targetHover - state.hover) * smooth;
  };

  const dispose = () => {
    element.removeEventListener('pointermove', onPointerMove);
    element.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('mousemove', onWindowMouseMove);
  };

  return { state, step, dispose };
}
