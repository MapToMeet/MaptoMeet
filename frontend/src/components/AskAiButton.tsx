// AskAiButton — floating button on the map that opens the AI recommendations panel.
// UPGRADED: added a subtle animated ping ring to draw attention, refined glow.
// All existing functionality (onClick, aria-label) is unchanged.

import { Sparkles } from "lucide-react";

type AskAiButtonProps = {
  onClick: () => void; // called when user clicks the button → opens AI panel
};

function AskAiButton({ onClick }: AskAiButtonProps) {
  return (
    <div className="relative">
      {/* Animated ping ring — pulses softly to draw attention */}
      <span
        className="absolute inset-0 rounded-full bg-violet-500/30 animate-ping"
        style={{ animationDuration: "2.5s" }}
        aria-hidden
      />

      <button
        type="button"
        id="ask-ai-btn"
        onClick={onClick}
        aria-label="Open Ask AI panel"
        className="
          group relative flex items-center gap-2
          rounded-full border border-white/15
          bg-gradient-to-br from-violet-600 to-indigo-600
          px-4 py-2.5
          text-sm font-semibold text-white
          shadow-[0_0_20px_rgba(124,58,237,0.6),0_2px_8px_rgba(0,0,0,0.4)]
          transition-all duration-200
          hover:scale-[1.05] hover:shadow-[0_0_28px_rgba(124,58,237,0.8),0_4px_12px_rgba(0,0,0,0.4)]
          active:scale-[0.97]
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-black/60
        "
      >
        {/* Sparkles icon — rotates on hover */}
        <Sparkles
          className="h-4 w-4 transition-transform duration-300 group-hover:rotate-12"
          aria-hidden
        />
        Ask AI
      </button>
    </div>
  );
}

export default AskAiButton;
