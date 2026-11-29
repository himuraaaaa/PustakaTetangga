interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function TutorialSpotlight({ targetRect }: { targetRect: SpotlightRect | null }) {
  return (
    <>
      <svg
        aria-hidden="true"
        className="fixed inset-0 z-40 h-full w-full pointer-events-none"
      >
        <defs>
          <mask id="pustaka-tutorial-spotlight">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {targetRect && (
              <rect
                x={targetRect.left}
                y={targetRect.top}
                width={targetRect.width}
                height={targetRect.height}
                rx={10}
                ry={10}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(9, 9, 11, 0.64)"
          mask="url(#pustaka-tutorial-spotlight)"
        />
      </svg>
      {targetRect && (
        <div
          aria-hidden="true"
          className="fixed z-40 pointer-events-none rounded-[10px] border-2 border-[#3B82F6] transition-all duration-150 ease-out"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.35)',
          }}
        />
      )}
    </>
  );
}
