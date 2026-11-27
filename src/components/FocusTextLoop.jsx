import React from 'react';
import TextLoop from './TextLoop.jsx';

export default function FocusTextLoop({ className = '' }) {
  return (
    <div className={className} aria-hidden="true">
      <TextLoop
        text="✦"
        shape="line"
        speed={0}
        direction="forward"
        separator=""
        curviness={90}
        tilt={0}
        fontSize={24}
        fontWeight={800}
        letterSpacing={1}
        uppercase={false}
        ribbon
        ribbonColor="#ff7321"
        ribbonWidth={40}
        edgeFade={0}
        cross={false}
        crossAngle={14}
        draggable={false}
        scrollBoost={0}
        outline={false}
        pauseOnHover={false}
        color="#120f17"
      />
    </div>
  );
}
