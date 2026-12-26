import { useRef, useState } from 'react';
import { Car, RotateCw, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface DrivingLicence3DCardProps {
  holderName?: string;
  rtoCode?: string;
  stateName?: string;
  vehicleClasses?: string[];
  bloodGroup?: string;
  referenceNumber?: string;
  statusLabel?: string;
  compact?: boolean;
  interactiveLabel?: boolean;
}

export function DrivingLicence3DCard({
  holderName = 'Aarav Sharma (Sample)',
  rtoCode = 'DL-03',
  stateName = 'Delhi (NCT)',
  vehicleClasses = ['MCWG', 'LMV'],
  bloodGroup = 'O+',
  referenceNumber = 'DE-DEMO-2026-4812',
  statusLabel = 'PREVIEW CARD',
  compact = false,
  interactiveLabel = true,
}: DrivingLicence3DCardProps) {
  const { simpleMode } = useApp();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rx: 4, ry: -7, glareX: 50, glareY: 30 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (simpleMode) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const el = wrapperRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 18,
      ry: (px - 0.5) * 22,
      glareX: Math.round(px * 100),
      glareY: Math.round(py * 100),
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 4, ry: -7, glareX: 50, glareY: 30 });
  };

  const outerClass = compact ? 'max-w-[330px] w-full' : 'max-w-[440px] w-full';
  const heightClass = compact ? 'aspect-[1.6/1]' : 'aspect-[1.586/1]';

  return (
    <div className={`${outerClass} mx-auto select-none`}>
      <div
        ref={wrapperRef}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        onClick={() => setFlipped((f) => !f)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setFlipped((f) => !f);
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={flipped ? 'Show front of sample driving licence card' : 'Flip sample driving licence card to view back'}
        className={`perspective-1200 cursor-pointer focus-visible:outline-coffee rounded-[22px] ${
          !simpleMode && !compact ? 'animate-card-levitate' : ''
        }`}
      >
        <div
          className={`relative ${heightClass} w-full preserve-3d transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]`}
          style={{
            transform: `rotateX(${flipped ? -tilt.rx : tilt.rx}deg) rotateY(${
              (flipped ? 180 : 0) + tilt.ry
            }deg)`,
          }}
        >
          {/* FRONT FACE */}
          <div
            className="absolute inset-0 backface-hidden rounded-[22px] border border-latte/75 overflow-hidden p-5 sm:p-6 flex flex-col justify-between text-espresso"
            style={{
              background:
                'linear-gradient(135deg, #fbf8f1 0%, #ede0c9 52%, #ddc3a0 100%)',
              boxShadow:
                '0 22px 48px -16px rgba(59, 42, 32, 0.28), 0 4px 14px -4px rgba(122, 79, 52, 0.18), inset 0 1px 0 rgba(255,255,255,0.85)',
            }}
          >
            {/* Dynamic cursor glare */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-200"
              style={{
                background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.52) 0%, transparent 56%)`,
              }}
            />
            {/* Delicate road-arc ornament */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -bottom-6 w-48 h-36 opacity-20"
              viewBox="0 0 200 140"
              fill="none"
            >
              <path d="M10 130C65 95 110 40 190 15" stroke="#7A4F34" strokeWidth="8" strokeLinecap="round" />
              <path d="M18 134C73 99 118 44 198 19" stroke="#3B2A20" strokeWidth="1.5" strokeDasharray="6 6" />
            </svg>

            {/* Top bar */}
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] tracking-[0.14em] uppercase font-semibold text-coffee">
                  DriveEase · {statusLabel}
                </p>
                <p className={`font-display font-semibold text-espresso mt-0.5 ${compact ? 'text-base' : 'text-lg sm:text-xl'}`}>
                  Driving Licence
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-medium text-espresso-muted">{stateName}</p>
                <p className="font-mono text-xs font-semibold text-coffee tabular-nums">{rtoCode}</p>
              </div>
            </div>

            {/* Middle chip + icon */}
            <div className="relative flex items-center justify-between gap-4 my-1">
              {/* Embossed metallic brass smart chip */}
              <div
                aria-hidden="true"
                className={`${compact ? 'h-8 w-11' : 'h-10 w-13'} rounded-lg border border-coffee/45 grid grid-cols-3 grid-rows-2 gap-[1px] p-[2px] shadow-inner`}
                style={{
                  background: 'linear-gradient(135deg, #d8b282 0%, #b4834e 52%, #e6c9a2 100%)',
                }}
              >
                <span className="border-r border-b border-espresso/25 rounded-tl-[2px]" />
                <span className="border-r border-b border-espresso/25" />
                <span className="border-b border-espresso/25 rounded-tr-[2px]" />
                <span className="border-r border-espresso/25 rounded-bl-[2px]" />
                <span className="border-r border-espresso/25" />
                <span className="rounded-br-[2px]" />
              </div>

              <div className="flex items-center gap-2 text-coffee/85">
                <Car className={compact ? 'h-6 w-6' : 'h-8 w-8'} aria-hidden="true" />
                <ShieldCheck className={compact ? 'h-5 w-5' : 'h-6 w-6'} aria-hidden="true" />
              </div>
            </div>

            {/* Bottom info */}
            <div className="relative flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-espresso-soft">Holder</p>
                <p className={`font-semibold text-espresso truncate ${compact ? 'text-sm' : 'text-base sm:text-[17px]'}`}>
                  {holderName || 'Your Name'}
                </p>
                <p className="font-mono text-[11px] text-espresso-muted tabular-nums mt-0.5 truncate">
                  {referenceNumber}
                </p>
              </div>

              <div className="text-right shrink-0">
                <p className="text-[10px] uppercase tracking-wider text-espresso-soft">Classes</p>
                <p className="font-mono text-xs font-semibold text-coffee mt-0.5">
                  {vehicleClasses.length > 0 ? vehicleClasses.join(' · ') : '—'}
                </p>
                <p className="text-[10px] text-espresso-soft mt-0.5">BG: {bloodGroup || '—'}</p>
              </div>
            </div>
          </div>

          {/* BACK FACE */}
          <div
            className="absolute inset-0 backface-hidden rotate-y-180 rounded-[22px] border border-coffee/40 overflow-hidden p-5 sm:p-6 flex flex-col justify-between text-cream-light"
            style={{
              background: 'linear-gradient(145deg, #4f3728 0%, #3b2a20 65%, #2e2018 100%)',
              boxShadow: '0 22px 48px -16px rgba(59, 42, 32, 0.42)',
            }}
          >
            {/* Magnetic stripe */}
            <div className="-mx-5 sm:-mx-6 -mt-1 h-8 bg-[#241812] border-y border-latte/20" />

            <div className="flex items-center justify-between gap-4 my-2">
              <div className="space-y-1.5 text-xs text-cream/90 max-w-[240px]">
                <p className="font-semibold text-cream-light text-sm">Vehicle Authorisation Summary</p>
                <p className="text-[11px] text-beige/80 leading-relaxed">
                  Authorised classes: {vehicleClasses.length ? vehicleClasses.join(', ') : 'Pending selection'}. Carry digital or physical copy while driving.
                </p>
                <p className="text-[10px] text-latte pt-1">
                  Interactive UX preview only — not a valid government driving licence.
                </p>
              </div>

              {/* Clean decorative QR-style grid */}
              <div
                aria-hidden="true"
                className="h-16 w-16 rounded-lg bg-cream-light p-1.5 grid grid-cols-5 grid-rows-5 gap-0.5 shrink-0"
              >
                {[1,1,1,0,1, 1,0,1,1,0, 1,1,0,1,1, 0,1,1,0,1, 1,0,1,1,1].map((bit, i) => (
                  <span
                    key={i}
                    className={bit ? 'rounded-[1px] bg-espresso' : 'bg-transparent'}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-beige/80 border-t border-latte/20 pt-2.5">
              <span>Issuing RTO: {rtoCode}</span>
              <span className="font-mono tabular-nums">Ref: {referenceNumber}</span>
            </div>
          </div>
        </div>
      </div>

      {interactiveLabel && (
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="mt-3.5 mx-auto flex items-center gap-1.5 text-xs font-medium text-espresso-muted hover:text-coffee transition-colors"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{flipped ? 'View front of card' : 'Move cursor to tilt · Click card to flip'}</span>
        </button>
      )}
    </div>
  );
}
