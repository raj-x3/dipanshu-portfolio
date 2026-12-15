import { PORTRAIT_SRC } from './PortraitModel';

export function PortraitFallback() {
  return (
    <img
      src={PORTRAIT_SRC}
      alt="Digital portrait of Dipanshu Raj"
      className="portrait-fallback-img"
    />
  );
}
