import { Plus, Search, Trash2 } from "lucide-react";

export default function ChatSidebar({
  conversations,
  activeId,
  query,
  onQuery,
  onSelect,
  onNew,
  onDelete,
  className = "",
}) {
  const filtered = conversations.filter((conversation) => {
    const haystack = `${conversation.title} ${conversation.messages.map((message) => message.content).join(" ")}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  return (
    <aside className={`flex h-full w-full flex-col border-line bg-midnight/95 ${className}`}>
      <div className="border-b border-line p-4">
        <button
          type="button"
          onClick={onNew}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-violet px-3 text-sm font-semibold text-[#0A0D18] transition duration-150 hover:bg-violet-mist"
        >
          <Plus size={16} />
          New Chat
        </button>
        <label className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 focus-within:border-violet focus-within:ring-2 focus-within:ring-violet/20">
          <Search size={14} className="shrink-0 text-muted" />
          <input
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="Search conversations"
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-3">
        <p className="px-2 pb-2 text-xs font-medium text-muted">Recent chats</p>
        {filtered.length === 0 && (
          <p className="px-2 py-6 text-sm text-muted">No conversations found.</p>
        )}
        <div className="space-y-1">
          {filtered.map((conversation) => {
            const active = conversation.id === activeId;
            const preview = conversation.messages[0]?.content || "Start a new conversation";
            return (
              <div
                key={conversation.id}
                className={`group flex items-center gap-1 rounded-xl px-2 py-2 transition duration-150 ${
                  active ? "bg-violet/15 ring-1 ring-inset ring-violet/30" : "hover:bg-surface"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(conversation.id)}
                  className="min-w-0 flex-1 px-1 text-left"
                >
                  <span className={`block truncate text-sm font-semibold ${active ? "text-ink" : "text-body"}`}>
                    {conversation.title}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted">{preview}</span>
                </button>
                {onDelete && conversations.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDelete(conversation.id)}
                    aria-label={`Delete conversation ${conversation.title}`}
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted opacity-0 transition hover:bg-elevated hover:text-[#FCA5A5] focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
