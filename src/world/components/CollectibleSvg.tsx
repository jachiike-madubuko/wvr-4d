"use client";

import { getCollectibleTile } from "../inventory";

interface CollectibleSvgProps {
  itemId: string;
  variant?: string;
  size?: number;
  locked?: boolean;
}

/**
 * 2D vector collectible illustrations synced 1:1 with the 3D procedural avatar gear
 * in `src/world/scene/avatar.ts` (zero emojis, exact Weavr color tokens).
 */
export function CollectibleSvg({
  itemId,
  variant = "",
  size = 44,
  locked = false,
}: CollectibleSvgProps) {
  const tile = getCollectibleTile(itemId, variant);
  const primary = tile?.primaryHex ?? "#38bdf8";
  const trim = tile?.trimHex ?? "#fde047";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 transition-opacity ${locked ? "grayscale opacity-50" : ""}`}
    >
      {itemId === "helmet_01" && (
        <>
          <path
            d="M12 38C12 22 20 13 32 13C44 13 52 22 52 38V44H12V38Z"
            fill="#1d4ed8"
            stroke="#93c5fd"
            strokeWidth="2"
          />
          <rect x="29" y="8" width="6" height="9" rx="3" fill="#38bdf8" />
          <path
            d="M10 40C16 46 48 46 54 40"
            stroke="#38bdf8"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="32" cy="27" r="10" fill="#1e3a8a" stroke="#38bdf8" strokeWidth="2" />
          <text
            x="32"
            y="31"
            textAnchor="middle"
            fill="#fde047"
            fontSize="11"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
          >
            10
          </text>
        </>
      )}

      {itemId === "visor_comeback" && (
        <>
          <path
            d="M10 27C10 21 18 18 32 18C46 18 54 21 54 27V39C54 44 46 47 32 47C18 47 10 44 10 39V27Z"
            fill="#38bdf8"
            fillOpacity="0.82"
            stroke="#fbbf24"
            strokeWidth="3.5"
          />
          <path
            d="M18 27L28 24"
            stroke="#e0f2fe"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="10" cy="33" r="4.5" fill="#fbbf24" />
          <circle cx="54" cy="33" r="4.5" fill="#fbbf24" />
        </>
      )}

      {itemId === "cape_social" && (
        <>
          <path
            d="M20 13H44L53 53H11L20 13Z"
            fill={primary}
            stroke={trim}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="17" y="10" width="30" height="6" rx="3" fill={trim} />
          <path d="M12.5 47H51.5" stroke={trim} strokeWidth="4" strokeLinecap="round" />
        </>
      )}

      {itemId === "badge_science" && (
        <>
          <circle cx="32" cy="32" r="22" fill="#0f172a" stroke="#334155" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="12" fill="#38bdf8" />
          <ellipse
            cx="32"
            cy="32"
            rx="21"
            ry="6.5"
            transform="rotate(-22 32 32)"
            stroke="#fde047"
            strokeWidth="3.5"
          />
        </>
      )}

      {itemId === "star_traveler" && (
        <path
          d="M32 9L38.4 23.2L53.8 24.8L42.2 35.1L45.4 50.2L32 42.4L18.6 50.2L21.8 35.1L10.2 24.8L25.6 23.2L32 9Z"
          fill="#fbbf24"
          stroke="#fef08a"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}

      {itemId === "boots_streak" && (
        <>
          <g>
            <rect x="12" y="16" width="15" height="24" rx="4" fill="#f97316" />
            <rect x="10" y="36" width="21" height="11" rx="4" fill="#f97316" />
            <rect x="11" y="15" width="17" height="5" rx="2.5" fill="#fde047" />
            <rect x="10" y="44" width="21" height="3.5" rx="1.5" fill="#fde047" />
          </g>
          <g>
            <rect x="37" y="18" width="15" height="24" rx="4" fill="#f97316" />
            <rect x="35" y="38" width="21" height="11" rx="4" fill="#f97316" />
            <rect x="36" y="17" width="17" height="5" rx="2.5" fill="#fde047" />
            <rect x="35" y="46" width="21" height="3.5" rx="1.5" fill="#fde047" />
          </g>
        </>
      )}

      {itemId === "gloves_ela" && (
        <>
          <g>
            <rect x="11" y="21" width="17" height="23" rx="8.5" fill="#8b5cf6" />
            <rect x="24" y="29" width="7" height="10" rx="3.5" fill="#8b5cf6" />
            <rect x="11" y="41" width="17" height="6" rx="3" fill="#ddd6fe" />
          </g>
          <g>
            <rect x="36" y="21" width="17" height="23" rx="8.5" fill="#8b5cf6" />
            <rect x="33" y="29" width="7" height="10" rx="3.5" fill="#8b5cf6" />
            <rect x="36" y="41" width="17" height="6" rx="3" fill="#ddd6fe" />
          </g>
        </>
      )}

      {itemId === "brush_art" && (
        <g transform="rotate(32 32 32)">
          <rect x="28.5" y="27" width="7" height="28" rx="3.5" fill="#f59e0b" />
          <rect x="27" y="21" width="10" height="7" rx="1.5" fill="#e2e8f0" />
          <path
            d="M32 7C36.5 11 38 16 37 21H27C26 16 27.5 11 32 7Z"
            fill="#ec4899"
          />
        </g>
      )}
    </svg>
  );
}
