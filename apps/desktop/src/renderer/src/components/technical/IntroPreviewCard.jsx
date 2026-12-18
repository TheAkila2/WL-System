// Small corner widget on the Scoreboard display showing a live miniature of
// the Intro screen (current-lifter broadcast) - same-origin iframe onto the
// app's own /venue-display/intro route in ?compact=1 mode, so it always
// reflects exactly what the real Intro window is currently showing, with no
// separate data-fetching/state of its own.
export default function IntroPreviewCard() {
  return (
    <div className="w-[192px] h-[108px] bg-black rounded-lg shadow-md ring-1 ring-white/10 overflow-hidden shrink-0">
      <iframe
        src="/venue-display/intro?compact=1"
        title="Intro preview"
        className="w-full h-full border-0 pointer-events-none"
        tabIndex={-1}
      />
    </div>
  );
}
