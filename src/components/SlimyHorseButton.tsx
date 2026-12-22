// From Uiverse.io by vikiWayne - https://uiverse.io/vikiWayne/slimy-horse-19
// MIT License, Copyright (c) vikiWayne (Vaisakh)

import React from 'react';

export interface SlimyHorseButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Optional extra classes to adjust sizing or spacing */
  className?: string;
}

export const SlimyHorseButton = React.forwardRef<
  HTMLButtonElement,
  SlimyHorseButtonProps
>(function SlimyHorseButton(
  { children, className = '', type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      data-uiverse-raw="true"
      className={`gwm-slimy-horse-btn ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});
