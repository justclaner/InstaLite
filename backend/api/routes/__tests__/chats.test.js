import { io } from "../../index";

import {
  sendMessage,
  addUserToChatSession,
  removeUserFromChatSession,
  createChatSession
} from "../../models/queries/chat.js";

import { getUserById } from "../../models/queries/users.js";
import { get_db_connection } from "../../models/rdbms.js";

jest.mock("../../models/queries/chat.js");
jest.mock("../../models/queries/users.js");
jest.mock("../../models/rdbms.js", () => ({
  get_db_connection: jest.fn(() => ({
    connect: jest.fn(),
    close: jest.fn(),
  })),
}));
jest.mock("../../index", () => ({
  io: {
    emit: jest.fn(),
    to: jest.fn(() => ({
      emit: jest.fn(),
    })),
  },
}));
import { socketOperations } from "../../socket";

let fakeSocket;

beforeEach(() => {
  fakeSocket = {
    on: jest.fn(),
    join: jest.fn(),
    emit: jest.fn(),
    broadcast: { emit: jest.fn() },
    to: jest.fn(() => ({ emit: jest.fn() })),
  };
});
describe("socketOperations", () => {
  test("chat:joinSession should join correct room", () => {
    socketOperations(fakeSocket);
    const handler = fakeSocket.on.mock.calls.find(([event]) => event === "chat:joinSession")[1];
    handler({ session_id: 123 });
    expect(fakeSocket.join).toHaveBeenCalledWith("123");
  });

  test("chat:message should send and emit message", async () => {
    const connect = jest.fn();
    const close = jest.fn();
    get_db_connection.mockReturnValueOnce({ connect, close });
    sendMessage.mockResolvedValueOnce(true);

    socketOperations(fakeSocket);
    const handler = fakeSocket.on.mock.calls.find(([event]) => event === "chat:message")[1];
    await handler({ session_id: 1, user_id: 42, messageText: "Test message" });

    expect(connect).toHaveBeenCalled();
    expect(sendMessage).toHaveBeenCalledWith(1, 42, "Test message");
    expect(io.emit).toHaveBeenCalledWith("chat:message", {
      session_id: 1,
      user_id: 42,
      messageText: "Test message",
    });
    expect(close).toHaveBeenCalled();
  });

  test("groupchat:join should add user and emit notifications", async () => {
    const connect = jest.fn();
    const close = jest.fn();
    get_db_connection.mockReturnValueOnce({ connect, close });
    addUserToChatSession.mockResolvedValueOnce(true);
    getUserById.mockResolvedValueOnce({ username: "alice" });
    sendMessage.mockResolvedValueOnce(true);

    socketOperations(fakeSocket);
    const handler = fakeSocket.on.mock.calls.find(([event]) => event === "groupchat:join")[1];
    await handler({ session_id: 7, userId: 5 });

    expect(addUserToChatSession).toHaveBeenCalledWith(7, 5);
    expect(getUserById).toHaveBeenCalledWith(5);

    expect(io.emit).toHaveBeenCalledWith("groupchat:joined", {
      session_id: 7,
      userId: 5,
      username: "alice",
    });

    expect(io.emit).toHaveBeenCalledWith("chat:message", {
      session_id: 7,
      user_id: 5,
      messageText: "joined the group chat!",
    });

    expect(close).toHaveBeenCalled();
  });
});