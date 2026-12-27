import { Mic, Send } from "lucide-react";

export default function Composer({ value, onChange, onSend, disabled, listening, onToggleMic }) {
  return (
    <form
      className="border-t border-line bg-midnight/90 px-4 py-3.5 backdrop-blur-sm sm:px-6"
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
    >
      <div className="mx-auto max-w-3xl">
        <div className="flex items-end gap-2 rounded-2xl border border-line-strong/80 bg-surface px-2.5 py-2 transition focus-within:border-violet focus-within:ring-2 focus-within:ring-violet/20">
          <textarea
            rows={1}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                onSend();
              }
            }}
            placeholder={
              listening
                ? "Listening..."
                : "Ask EDITH anything about parking..."
            }
            className="max-h-28 min-h-[40px] flex-1 resize-none bg-transparent py-2 text-sm text-ink outline-none placeholder:text-muted"
          />
          <button
            type="button"
            onClick={onToggleMic}
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition ${
              listening ? "bg-violet/20 text-violet-mist" : "text-muted hover:bg-elevated hover:text-ink"
            }`}
            aria-label="Voice input"
            aria-pressed={listening}
          >
            <Mic size={18} />
          </button>
          <button
            type="submit"
            disabled={disabled || !value.trim()}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet text-[#0A0D18] transition duration-150 hover:bg-violet-mist disabled:opacity-40"
            aria-label="Send message"
          >
            <Send size={16} />
          </button>
        </div>
        {listening && (
          <p className="px-2 pt-2 text-xs text-muted">
            Speak now, then check the text and press send.
          </p>
        )}
      </div>
    </form>
  );
}
