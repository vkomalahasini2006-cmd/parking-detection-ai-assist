export function createBlankConversation() {
  return {
    id: `chat-${Math.random().toString(36).slice(2, 10)}`,
    title: "New conversation",
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

