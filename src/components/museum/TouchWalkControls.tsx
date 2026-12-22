import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, RotateCw, Zap } from 'lucide-react';
import { computeJoystickVector } from '../../utils/walkControls';

export interface TouchWalkState {
  forward: number;
  strafe: number;
  turn: number;
  sprint: boolean;
}

interface TouchWalkControlsProps {
  touchWalkRef: React.MutableRefObject<TouchWalkState>;
  onActivity: () => void;
}

const PAD_MAX_RADIUS = 32;

export function TouchWalkControls({ touchWalkRef, onActivity }: TouchWalkControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [sprinting, setSprinting] = useState(false);

  const updateStickFromPointer = (clientX: number, clientY: number) => {
    if (!padRef.current) return;
    const rect = padRef.current.getBoundingClientRect();
    const res = computeJoystickVector({
      clientX,
      clientY,
      centerX: rect.left + rect.width / 2,
      centerY: rect.top + rect.height / 2,
      maxRadius: PAD_MAX_RADIUS,
    });
    touchWalkRef.current.strafe = res.strafe;
    touchWalkRef.current.forward = res.forward;
    setKnobOffset({ x: res.knobX, y: res.knobY });
    onActivity();
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    touchWalkRef.current.strafe = 0;
    touchWalkRef.current.forward = 0;
    setKnobOffset({ x: 0, y: 0 });
  };

  const setTurn = (dir: number) => {
    touchWalkRef.current.turn = dir;
    if (dir !== 0) onActivity();
  };

  const toggleSprint = () => {
    setSprinting((prev) => {
      const next = !prev;
      touchWalkRef.current.sprint = next;
      return next;
    });
  };

  return (
    <div
      data-testid="walk-touch-controls"
      aria-label="Gallery walk touch controls"
      className="fixed bottom-[10.75rem] sm:bottom-[8.5rem] xl:bottom-20 left-3 xl:left-5 z-25 flex items-end gap-2 select-none font-journal-sans"
    >
      {/* Frosted analog thumbstick */}
      <div
        ref={padRef}
        role="application"
        aria-label="Drag to walk inside the gallery"
        data-testid="walk-joystick-pad"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerIdRef.current = e.pointerId;
          updateStickFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          updateStickFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        onPointerCancel={resetStick}
        className="relative w-24 h-24 rounded-full bg-[#FFFFFF]/28 backdrop-blur-[3px] border border-[#0B0B0B]/35 touch-none flex items-center justify-center cursor-grab active:cursor-grabbing"
      >
        {/* Crosshair ticks */}
        <span aria-hidden="true" className="absolute top-1.5 text-[9px] font-bold text-[#0B0B0B]/70 [text-shadow:0_0_6px_rgba(255,255,255,0.95)]">
          W
        </span>
        <span aria-hidden="true" className="absolute bottom-1.5 text-[9px] font-bold text-[#0B0B0B]/70 [text-shadow:0_0_6px_rgba(255,255,255,0.95)]">
          S
        </span>
        <ChevronLeft aria-hidden="true" className="absolute left-1.5 w-3 h-3 text-[#0B0B0B]/60" />
        <ChevronRight aria-hidden="true" className="absolute right-1.5 w-3 h-3 text-[#0B0B0B]/60" />

        {/* Movable cobalt-accented thumb knob */}
        <span
          aria-hidden="true"
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
          className="w-9 h-9 rounded-full bg-[#0B0B0B]/85 border-2 border-[#3D6EF2] shadow-md transition-transform duration-75 pointer-events-none flex items-center justify-center"
        >
          <span className="w-2 h-2 rounded-full bg-[#FFFFFF]" />
        </span>
      </div>

      {/* Frosted turn & sprint cluster */}
      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          data-uiverse-raw="true"
          data-testid="walk-sprint-btn"
          aria-pressed={sprinting}
          aria-label={sprinting ? 'Disable sprint speed' : 'Enable sprint speed'}
          onClick={toggleSprint}
          className={`inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-none border text-[10px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer ${
            sprinting
              ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
              : 'bg-[#FFFFFF]/32 backdrop-blur-[3px] border-[#0B0B0B]/40 text-[#0B0B0B] [text-shadow:0_0_8px_rgba(255,255,255,0.95)] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] hover:[text-shadow:none]'
          }`}
        >
          <Zap className="w-3 h-3" aria-hidden="true" />
          <span>{sprinting ? 'Sprint' : 'Walk'}</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            data-uiverse-raw="true"
            data-testid="walk-turn-left-btn"
            aria-label="Turn camera left"
            onPointerDown={(e) => {
              e.preventDefault();
              setTurn(1);
            }}
            onPointerUp={() => setTurn(0)}
            onPointerLeave={() => setTurn(0)}
            onPointerCancel={() => setTurn(0)}
            className="w-9 h-9 rounded-none bg-[#FFFFFF]/32 backdrop-blur-[3px] border border-[#0B0B0B]/40 text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] flex items-center justify-center cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-uiverse-raw="true"
            data-testid="walk-turn-right-btn"
            aria-label="Turn camera right"
            onPointerDown={(e) => {
              e.preventDefault();
              setTurn(-1);
            }}
            onPointerUp={() => setTurn(0)}
            onPointerLeave={() => setTurn(0)}
            onPointerCancel={() => setTurn(0)}
            className="w-9 h-9 rounded-none bg-[#FFFFFF]/32 backdrop-blur-[3px] border border-[#0B0B0B]/40 text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] flex items-center justify-center cursor-pointer transition-colors"
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
