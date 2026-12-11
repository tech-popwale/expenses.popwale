import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { broadcastRoleChange, subscribeToRoleChanges } from "@/lib/role-realtime";

type Handler = (arg: unknown) => void;
const listeners: { type: string; handler: Handler }[] = [];
const sendMock = vi.fn().mockResolvedValue("ok");
const subscribeMock = vi.fn();
const removeChannelMock = vi.fn();

const mockChannel = {
  on(type: string, _filter: unknown, handler: Handler) {
    listeners.push({ type, handler });
    return mockChannel;
  },
  subscribe() {
    subscribeMock();
    return mockChannel;
  },
  send: sendMock,
};

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    channel: () => mockChannel,
    removeChannel: (...args: unknown[]) => removeChannelMock(...args),
  },
}));

describe("Realtime role updates", () => {
  const originalOnLine = Object.getOwnPropertyDescriptor(Navigator.prototype, "onLine");

  beforeEach(() => {
    listeners.length = 0;
    sendMock.mockClear();
    subscribeMock.mockClear();
    removeChannelMock.mockClear();
    Object.defineProperty(window.navigator, "onLine", { configurable: true, value: true });
  });

  afterEach(() => {
    if (originalOnLine) {
      Object.defineProperty(Navigator.prototype, "onLine", originalOnLine);
    }
  });

  it("subscribes to postgres_changes and broadcast events and forwards changed userId", () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeToRoleChanges(onChange);

    expect(subscribeMock).toHaveBeenCalledTimes(1);
    expect(listeners.map((l) => l.type)).toEqual(["postgres_changes", "broadcast"]);

    listeners[0]?.handler({ new: { user_id: "user-123" } });
    expect(onChange).toHaveBeenCalledWith("user-123");

    listeners[1]?.handler({ payload: { userId: "user-456" } });
    expect(onChange).toHaveBeenCalledWith("user-456");

    unsubscribe();
    expect(removeChannelMock).toHaveBeenCalledWith(mockChannel);
  });

  it("pauses realtime subscriptions and broadcasts while offline and reconnects online", async () => {
    Object.defineProperty(window.navigator, "onLine", { configurable: true, value: false });
    const onChange = vi.fn();
    const unsubscribe = subscribeToRoleChanges(onChange);

    expect(subscribeMock).not.toHaveBeenCalled();
    await broadcastRoleChange("user-offline");
    expect(sendMock).not.toHaveBeenCalled();

    Object.defineProperty(window.navigator, "onLine", { configurable: true, value: true });
    window.dispatchEvent(new Event("online"));

    expect(subscribeMock).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new Event("offline"));
    expect(removeChannelMock).toHaveBeenCalledWith(mockChannel);
    unsubscribe();
  });

  it("broadcasts role changes on the shared channel", async () => {
    await broadcastRoleChange("user-789");
    expect(sendMock).toHaveBeenCalledWith({
      type: "broadcast",
      event: "role-changed",
      payload: { userId: "user-789" },
    });
  });
});
