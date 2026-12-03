import { useRef, useState } from 'react';
import { cn } from '../../lib/cn.js';

/**
 * React Bits "Spotlight Card" (copy-paste component, adapted): a soft radial light follows the
 * pointer. It also lights up (centred) while a control inside has keyboard focus, so keyboard users
 * get the same affordance. No effect on touch; all content and actions stay visible regardless.
 */
export default function SpotlightCard({ as: Tag = 'div', children, className, spotlightColor = 'rgba(242, 242, 242, 0.14)', ...props }) {
  const ref = useRef(null);
  const [opacity, setOpacity] = useState(0);
  const [pos, setPos] = useState(null);

  const onMove = (e) => {
    if (e.pointerType === 'touch') return;
    const r = ref.current.getBoundingClientRect();
    setPos({ x: e.clientX - r.left, y: e.clientY - r.top });
  };

  return (
    <Tag
      ref={ref}
      onPointerMove={onMove}
      onPointerEnter={(e) => e.pointerType !== 'touch' && setOpacity(1)}
      onPointerLeave={() => setOpacity(0)}
      onFocus={() => {
        setPos(null);
        setOpacity(1);
      }}
      onBlur={(e) => !ref.current.contains(e.relatedTarget) && setOpacity(0)}
      className={cn('relative overflow-hidden', className)}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 ease-in-out"
        style={{
          opacity,
          background: `radial-gradient(circle at ${pos ? `${pos.x}px ${pos.y}px` : '50% 35%'}, ${spotlightColor}, transparent 70%)`,
        }}
      />
      {children}
    </Tag>
  );
}
