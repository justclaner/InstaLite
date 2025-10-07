import { createContext } from "react";

export const ChatContext = createContext({
  currentUserId: null,
  chatInvites: [],
  setChatInvites: () => {},
  chatSessions: [],
  setChatSessions: () => {},
});