export function WarmBackground() {
  return (
    <div
      id="warm-background-layer"
      aria-hidden="true"
      className="no-print fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-vanilla-animated"
    >
      {/* Large layered drifting Vanilla-to-Caramel blurred orbs */}
      <div
        className="animate-float-a absolute -top-24 -left-20 h-[540px] w-[540px] rounded-full opacity-75 blur-[82px]"
        style={{ background: 'radial-gradient(circle, #dfc6a3 0%, rgba(223,198,163,0.18) 52%, transparent 74%)' }}
      />
      <div
        className="animate-float-b absolute top-[18%] -right-28 h-[620px] w-[620px] rounded-full opacity-65 blur-[92px]"
        style={{ background: 'radial-gradient(circle, #cfa477 0%, rgba(207,164,119,0.15) 54%, transparent 76%)' }}
      />
      <div
        className="animate-float-c absolute -bottom-28 left-[18%] h-[500px] w-[500px] rounded-full opacity-60 blur-[88px]"
        style={{ background: 'radial-gradient(circle, #b88a5a 0%, rgba(184,138,90,0.12) 50%, transparent 75%)' }}
      />
      <div
        className="animate-float-a absolute bottom-[24%] left-[52%] h-[360px] w-[360px] rounded-full opacity-45 blur-[76px]"
        style={{ background: 'radial-gradient(circle, #fbf8f1 0%, transparent 70%)' }}
      />

      {/* Subtle diagonal soft light sheen drifting across canvas */}
      <div className="absolute inset-0 overflow-hidden opacity-[0.26]">
        <div
          className="animate-light-sweep h-full w-[42%]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,252,244,0.65) 50%, transparent 100%)',
          }}
        />
      </div>

      {/* Flowing curved highway-contour SVG ribbons with moving dashes */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.16]"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <path
          d="M-80 760C220 620 460 680 760 470C1060 260 1240 240 1520 120"
          stroke="#7A4F34"
          strokeWidth="1.6"
        />
        <path
          d="M-60 792C240 652 480 712 780 502C1080 292 1260 272 1540 152"
          stroke="#B88A5A"
          strokeWidth="1.4"
          strokeDasharray="10 14"
          className="animate-dash-flow"
        />
        <path
          d="M-100 180C180 260 420 120 740 240C1060 360 1220 560 1540 480"
          stroke="#7A4F34"
          strokeWidth="1"
          opacity="0.55"
        />
        <path
          d="M-100 206C180 286 420 146 740 266C1060 386 1220 586 1540 506"
          stroke="#7A4F34"
          strokeWidth="1"
          strokeDasharray="6 14"
          opacity="0.45"
          className="animate-dash-flow"
        />
      </svg>

      {/* Delicate floating geometric road-marker shapes */}
      <div className="animate-float-b absolute top-[14%] left-[12%] h-14 w-14 rounded-2xl border border-caramel/25 bg-cream-light/25 rotate-12" />
      <div className="animate-float-c absolute top-[62%] right-[8%] h-20 w-20 rounded-full border border-coffee/15 bg-latte/15" />
      <div className="animate-float-a absolute bottom-[12%] left-[42%] h-10 w-10 rounded-xl border border-caramel/20 bg-cream-light/20 -rotate-12" />
    </div>
  );
}
