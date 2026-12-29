/** Three seats in a row, then the name. */
export function Logo({ color = "#1B1730" }: { color?: string }) {
  return (
    <svg viewBox="0 0 212 32" width="172" height="26" role="img" aria-label="HRAVER" style={{ display: "block" }}>
      <path d="M0 30V13a11 11 0 0 1 22 0v17Z" fill="#2B3FF2" />
      <path d="M24 30V13a11 11 0 0 1 22 0v17Z" fill="#FF5A3D" />
      <path d="M48 30V13a11 11 0 0 1 22 0v17Z" fill="#FFC629" />
      <text x="80" y="25.5" fill={color} style={{ fontFamily: "'Unbounded Variable', sans-serif", fontWeight: 750, fontSize: "22px", letterSpacing: "-0.8px" }}>
        HRAVER
      </text>
    </svg>
  );
}
