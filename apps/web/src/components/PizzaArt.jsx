export default function PizzaArt({ kind = 'margherita' }) {
  const dots = [
    [47, 41],
    [75, 31],
    [98, 49],
    [43, 78],
    [74, 66],
    [101, 85],
    [68, 99],
  ];
  return (
    <svg
      viewBox="0 0 150 150"
      aria-hidden="true"
      className={`pizza-art art-${kind}`}
    >
      <ellipse cx="77" cy="83" rx="65" ry="61" fill="#422b16" opacity=".12" />
      <circle cx="75" cy="73" r="61" fill="#d58a39" />
      <circle cx="75" cy="72" r="56" fill="#edb55f" />
      <circle
        cx="75"
        cy="72"
        r="49"
        fill={kind === 'cheese' ? '#f4ce76' : '#b64027'}
      />
      <path
        d="M45 35Q68 26 91 35L114 59 113 89 91 113 57 115 32 87 31 56Z"
        fill="#f6d78a"
      />
      {dots.map(([x, y], i) => (
        <g key={i}>
          {kind === 'pepperoni' ? (
            <>
              <circle cx={x} cy={y} r="10" fill="#b63c2a" />
              <circle cx={x - 2} cy={y - 2} r="6" fill="#d35032" />
              <circle cx={x + 2} cy={y + 3} r="1.5" fill="#8e2e21" />
            </>
          ) : kind === 'seafood' ? (
            <path
              d={`M${x - 5} ${y + 5}q-8 -16 7 -15q12 4 2 14l-4 -4q7 -9 -1 -7q-4 2 0 8Z`}
              fill="#e68e67"
            />
          ) : kind === 'chicken' ? (
            <rect
              x={x - 6}
              y={y - 5}
              width="14"
              height="10"
              rx="4"
              fill="#b97a3c"
              transform={`rotate(${i * 25} ${x} ${y})`}
            />
          ) : kind === 'cheese' ? (
            <path
              d={`M${x - 5} ${y - 6}l14 4 -7 11 -8 -5Z`}
              fill={i % 2 ? '#f7eee0' : '#e8b74e'}
            />
          ) : (
            <>
              <ellipse
                cx={x}
                cy={y}
                rx="9"
                ry="7"
                fill={kind === 'garden' ? '#6e7540' : '#e35a37'}
              />
              <path
                d={`M${x + 5} ${y + 2}q15 -9 9 5q-8 8 -9 -5`}
                fill="#4b783b"
              />
            </>
          )}
        </g>
      ))}
      {[35, 83, 122, 195, 240, 299].map((angle) => (
        <ellipse
          key={angle}
          cx="75"
          cy="18"
          rx="4"
          ry="2"
          fill="#b47633"
          transform={`rotate(${angle} 75 72)`}
        />
      ))}
      <g fill="#53814a">
        <ellipse cx="55" cy="57" rx="3" ry="1.5" transform="rotate(35 55 57)" />
        <ellipse cx="87" cy="95" rx="3" ry="1.5" />
        <ellipse cx="93" cy="64" rx="1.5" ry="3" />
      </g>
    </svg>
  );
}
