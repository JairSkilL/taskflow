export default function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 28 28" width="26" height="26" aria-hidden>
        <rect x="1" y="1" width="26" height="26" rx="8" fill="currentColor" />
        <path
          d="M8 14.5l4 4 8-9"
          fill="none"
          stroke="var(--bg)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      TaskFlow
    </span>
  );
}
