import { NadineProject } from '../data/nadineData';

interface ProjectCardVisualProps {
  visualType: NadineProject['visualType'];
  accentColor: string;
}

export function ProjectCardVisual({
  visualType,
  accentColor,
}: ProjectCardVisualProps) {
  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#0B0E14] select-none"
      style={{
        backgroundImage: `radial-gradient(circle at 75% 25%, ${accentColor}26 0%, transparent 55%), linear-gradient(155deg, #171C24 0%, #090C11 100%)`,
      }}
    >
      <svg
        viewBox="0 0 360 220"
        className="w-full h-full block"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={`mesh-${visualType}`}
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="rgba(255,255,255,0.045)"
              strokeWidth="0.75"
            />
          </pattern>
        </defs>
        <rect width="360" height="220" fill={`url(#mesh-${visualType})`} />

        {visualType === 'linkapp' && (
          <g>
            {/* Interactive catalog cards & cart wireframe */}
            <rect x="44" y="34" width="116" height="152" rx="14" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.22)" />
            <rect x="58" y="50" width="88" height="54" rx="8" fill={accentColor} fillOpacity="0.16" stroke={accentColor} strokeOpacity="0.6" />
            <rect x="58" y="116" width="66" height="8" rx="4" fill="rgba(255,255,255,0.45)" />
            <rect x="58" y="132" width="44" height="6" rx="3" fill="rgba(255,255,255,0.2)" />
            <rect x="58" y="152" width="88" height="20" rx="10" fill={accentColor} fillOpacity="0.82" />

            <rect x="182" y="48" width="134" height="58" rx="12" fill="rgba(0,224,238,0.12)" stroke="rgba(150,255,255,0.35)" />
            <polyline points="198,90 222,74 248,82 282,60 302,68" fill="none" stroke={accentColor} strokeWidth="2" />
            <rect x="182" y="120" width="134" height="52" rx="12" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.16)" />
            <circle cx="206" cy="146" r="10" fill="none" stroke={accentColor} strokeWidth="1.5" />
            <rect x="226" y="140" width="72" height="6" rx="3" fill="rgba(255,255,255,0.38)" />
            <rect x="226" y="152" width="46" height="5" rx="2.5" fill="rgba(255,255,255,0.18)" />
          </g>
        )}

        {visualType === 'routineflow' && (
          <g>
            {/* Habit rings & daily schedule timeline */}
            <circle cx="110" cy="110" r="56" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
            <circle
              cx="110"
              cy="110"
              r="56"
              fill="none"
              stroke={accentColor}
              strokeWidth="8"
              strokeDasharray="245 352"
              strokeLinecap="round"
              transform="rotate(-90 110 110)"
            />
            <circle cx="110" cy="110" r="36" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
            <circle
              cx="110"
              cy="110"
              r="36"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="6"
              strokeDasharray="165 226"
              strokeLinecap="round"
              transform="rotate(-90 110 110)"
            />
            {[0, 1, 2].map((i) => (
              <g key={i} transform={`translate(192, ${52 + i * 44})`}>
                <rect width="124" height="32" rx="10" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.18)" />
                <circle cx="16" cy="16" r="5" fill={i === 0 ? accentColor : 'rgba(255,255,255,0.35)'} />
                <rect x="30" y="13" width="70" height="6" rx="3" fill="rgba(255,255,255,0.35)" />
              </g>
            ))}
          </g>
        )}

        {visualType === 'lumiquest' && (
          <g>
            {/* Virtual piano keys + floating gamified orbit */}
            <g transform="translate(56, 122)">
              {[0, 1, 2, 3, 4, 5, 6].map((k) => (
                <rect
                  key={k}
                  x={k * 35}
                  y="0"
                  width="31"
                  height="64"
                  rx="6"
                  fill={k === 2 || k === 4 ? 'rgba(0,224,238,0.28)' : 'rgba(255,255,255,0.08)'}
                  stroke="rgba(255,255,255,0.25)"
                />
              ))}
              {[0, 1, 3, 4, 5].map((b) => (
                <rect
                  key={b}
                  x={b * 35 + 22}
                  y="0"
                  width="18"
                  height="38"
                  rx="4"
                  fill="#0B0E14"
                  stroke={accentColor}
                  strokeOpacity="0.6"
                />
              ))}
            </g>
            <circle cx="180" cy="68" r="28" fill="rgba(0,224,238,0.16)" stroke={accentColor} strokeWidth="1.5" />
            <polygon points="174,56 194,68 174,80" fill="#F2F5F8" />
            <ellipse cx="180" cy="68" rx="68" ry="18" transform="rotate(-14 180 68)" fill="none" stroke="rgba(255,255,255,0.28)" strokeDasharray="4 4" />
          </g>
        )}

        {visualType === 'y2kos' && (
          <g>
            {/* Layered retro-futuristic OS windows */}
            <rect x="46" y="34" width="190" height="122" rx="12" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.22)" />
            <line x1="46" y1="58" x2="236" y2="58" stroke="rgba(255,255,255,0.16)" />
            <circle cx="62" cy="46" r="3.5" fill={accentColor} />
            <circle cx="74" cy="46" r="3.5" fill="rgba(255,255,255,0.35)" />
            <rect x="128" y="72" width="186" height="114" rx="14" fill="rgba(0,224,238,0.16)" stroke="rgba(150,255,255,0.48)" />
            <line x1="128" y1="96" x2="314" y2="96" stroke="rgba(150,255,255,0.3)" />
            <rect x="148" y="114" width="60" height="52" rx="8" fill="rgba(255,255,255,0.08)" stroke={accentColor} />
            <rect x="220" y="118" width="74" height="8" rx="4" fill="rgba(255,255,255,0.5)" />
            <rect x="220" y="136" width="52" height="6" rx="3" fill="rgba(255,255,255,0.24)" />
          </g>
        )}

        {visualType === 'voxelworld' && (
          <g>
            {/* Isometric Voxel Terrain & Floating Glass Cube */}
            <g transform="translate(180, 124)">
              {[
                { x: 0, y: -38, c: 'rgba(0,224,238,0.38)' },
                { x: -34, y: -18, c: 'rgba(255,255,255,0.12)' },
                { x: 34, y: -18, c: 'rgba(255,255,255,0.18)' },
                { x: 0, y: 2, c: 'rgba(0,224,238,0.22)' },
                { x: -68, y: 2, c: 'rgba(255,255,255,0.08)' },
                { x: 68, y: 2, c: 'rgba(255,255,255,0.14)' },
              ].map((b, i) => (
                <g key={i} transform={`translate(${b.x}, ${b.y})`}>
                  <polygon points="0,-20 32,-2 0,16 -32,-2" fill={b.c} stroke="rgba(180,255,255,0.45)" strokeWidth="1" />
                  <polygon points="-32,-2 0,16 0,48 -32,30" fill="rgba(20,26,34,0.85)" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                  <polygon points="32,-2 0,16 0,48 32,30" fill="rgba(35,44,58,0.85)" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
                </g>
              ))}
              {/* Sun/Moon cycle arc */}
              <path d="M -110 -56 Q 0 -116 110 -56" fill="none" stroke="rgba(255,255,255,0.2)" strokeDasharray="4 4" />
              <circle cx="52" cy="-78" r="9" fill={accentColor} />
            </g>
          </g>
        )}

        {visualType === 'pacman' && (
          <g>
            {/* 3D Neon Maze Grid + Pac-Man + Ghost Silhouettes */}
            <rect x="44" y="34" width="272" height="152" rx="14" fill="rgba(0,0,0,0.35)" stroke="rgba(0,224,238,0.42)" strokeWidth="1.5" />
            <path d="M 80 70 H 150 M 210 70 H 280 M 80 150 H 150 M 210 150 H 280 M 180 54 V 96" stroke="rgba(0,224,238,0.55)" strokeWidth="4" strokeLinecap="round" />
            {/* Pellets */}
            {[105, 130, 155, 205, 230, 255].map((px) => (
              <circle key={px} cx={px} cy="112" r="3" fill="rgba(255,255,255,0.75)" />
            ))}
            {/* Chrome/Cyan Pac-Man */}
            <path d="M 105 112 L 122 99 A 20 20 0 1 0 122 125 Z" fill="#F2F5F8" stroke={accentColor} strokeWidth="1.5" />
            {/* Ghost silhouette */}
            <path d="M 244 128 V 104 A 14 14 0 0 1 272 104 V 128 L 265 122 L 258 128 L 251 122 Z" fill="rgba(0,242,255,0.35)" stroke="#00F2FF" strokeWidth="1.5" />
            <circle cx="253" cy="104" r="2.5" fill="#F2F5F8" />
            <circle cx="263" cy="104" r="2.5" fill="#F2F5F8" />
          </g>
        )}
      </svg>
    </div>
  );
}
