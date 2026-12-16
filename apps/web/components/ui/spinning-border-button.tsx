import * as React from 'react';
import { ArrowRight } from 'lucide-react';

export type SpinningBorderButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>;

export const SpinningBorderButton = React.forwardRef<HTMLButtonElement, SpinningBorderButtonProps>(
  function SpinningBorderButton({ children = 'Request Demo', className, type = 'button', ...props }, ref) {
    return <button ref={ref} type={type} className={`spinning-border-button ${className ?? ''}`} {...props}>
      <span>{children}</span><ArrowRight size={14} aria-hidden="true" />
    </button>;
  },
);

export default SpinningBorderButton;
