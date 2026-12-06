// Banderas simplificadas en SVG. No se usan emojis porque Windows no los muestra como banderas.

import type { ReactElement } from 'react';

type Shape = ReactElement;

const H = (colors: string[]): Shape => (
  <>
    {colors.map((c, i) => (
      <rect key={i} x="0" y={(20 / colors.length) * i} width="30" height={20 / colors.length + 0.2} fill={c} />
    ))}
  </>
);

const V = (colors: string[]): Shape => (
  <>
    {colors.map((c, i) => (
      <rect key={i} x={(30 / colors.length) * i} y="0" width={30 / colors.length + 0.2} height="20" fill={c} />
    ))}
  </>
);

const FLAGS: Record<string, Shape> = {
  PE: V(['#d91023', '#ffffff', '#d91023']),
  AR: (
    <>
      {H(['#74acdf', '#ffffff', '#74acdf'])}
      <circle cx="15" cy="10" r="2.3" fill="#f6b40e" />
    </>
  ),
  BO: H(['#d52b1e', '#f9e300', '#007934']),
  BR: (
    <>
      <rect width="30" height="20" fill="#009c3b" />
      <path d="M15 2.5 27 10 15 17.5 3 10z" fill="#ffdf00" />
      <circle cx="15" cy="10" r="4" fill="#002776" />
    </>
  ),
  CL: (
    <>
      <rect width="30" height="10" fill="#ffffff" />
      <rect y="10" width="30" height="10" fill="#d52b1e" />
      <rect width="10" height="10" fill="#0039a6" />
      <path d="M5 2.6 5.9 5.3H8.7L6.4 7 7.3 9.6 5 8 2.7 9.6 3.6 7 1.3 5.3H4.1z" fill="#ffffff" transform="translate(0 -0.6)" />
    </>
  ),
  CO: (
    <>
      <rect width="30" height="10" fill="#fcd116" />
      <rect y="10" width="30" height="5" fill="#003893" />
      <rect y="15" width="30" height="5" fill="#ce1126" />
    </>
  ),
  EC: (
    <>
      <rect width="30" height="10" fill="#ffdd00" />
      <rect y="10" width="30" height="5" fill="#034ea2" />
      <rect y="15" width="30" height="5" fill="#ed1c24" />
      <ellipse cx="15" cy="10" rx="2.6" ry="3.2" fill="#7a5a2b" />
    </>
  ),
  ES: (
    <>
      <rect width="30" height="20" fill="#aa151b" />
      <rect y="5" width="30" height="10" fill="#f1bf00" />
    </>
  ),
  US: (
    <>
      {H(['#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234'])}
      <rect width="13" height="10.8" fill="#3c3b6e" />
    </>
  ),
  MX: (
    <>
      {V(['#006847', '#ffffff', '#ce1126'])}
      <circle cx="15" cy="10" r="2.2" fill="#8c6a2f" />
    </>
  ),
  PY: (
    <>
      {H(['#d52b1e', '#ffffff', '#0038a8'])}
      <circle cx="15" cy="10" r="2" fill="none" stroke="#2d6a3e" strokeWidth="0.8" />
    </>
  ),
  UY: (
    <>
      {H(['#fff', '#0038a8', '#fff', '#0038a8', '#fff', '#0038a8', '#fff', '#0038a8', '#fff'])}
      <rect width="12" height="11.1" fill="#ffffff" />
      <circle cx="6" cy="5.5" r="2.8" fill="#fcd116" />
    </>
  ),
  VE: (
    <>
      {H(['#ffcc00', '#00247d', '#cf142b'])}
      {[-4, -2.4, -0.8, 0.8, 2.4, 4].map((x) => (
        <circle key={x} cx={15 + x} cy={10 + Math.abs(x) * 0.35 - 0.6} r="0.6" fill="#ffffff" />
      ))}
    </>
  ),
};

export default function Flag({ iso, size = 20 }: { iso: string; size?: number }) {
  const shape = FLAGS[iso];
  return (
    <svg className="flag" width={size} height={(size * 2) / 3} viewBox="0 0 30 20" aria-hidden focusable="false">
      {shape ?? <rect width="30" height="20" fill="var(--line-2)" />}
    </svg>
  );
}
