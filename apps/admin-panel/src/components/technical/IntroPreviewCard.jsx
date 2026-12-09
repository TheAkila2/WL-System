// Live miniature of the actual Intro Screen (/venue-display/intro), embedded
// via iframe + CSS scale so it's a pixel-exact preview, not a re-implementation.
const SOURCE_WIDTH = 1920;
const SOURCE_HEIGHT = 1080;
const CARD_WIDTH = 192;
const CARD_HEIGHT = Math.round(CARD_WIDTH * (SOURCE_HEIGHT / SOURCE_WIDTH));
const SCALE = CARD_WIDTH / SOURCE_WIDTH;

export default function IntroPreviewCard() {
  return (
    <div
      className="hidden md:block z-10 shrink-0 bg-black rounded-lg shadow-md overflow-hidden ring-1 ring-white/10"
      style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
    >
      <iframe
        src="/venue-display/intro?compact=1"
        title="Intro Screen preview"
        tabIndex={-1}
        style={{
          width: SOURCE_WIDTH,
          height: SOURCE_HEIGHT,
          border: 'none',
          transform: `scale(${SCALE})`,
          transformOrigin: 'top left',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}
