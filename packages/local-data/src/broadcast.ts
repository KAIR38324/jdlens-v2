/**
 * Multi-tab synchronization via BroadcastChannel (TRD §5.4,
 * M0-Frontend-Contract-Review §5.4).
 *
 * The gateway broadcasts entity revision changes and data-cleared events so
 * other tabs can offer "view diff / keep my copy / reload" instead of silently
 * overwriting. Where BroadcastChannel is unavailable (older browsers, some
 * workers, Node without the global), the broadcaster degrades to a no-op:
 * publishing and subscribing never throw.
 */
import type { EntityCollectionKey } from "./types.js";

export type LocalDataBroadcastMessage =
  | {
      kind: "entity-revision";
      collection: EntityCollectionKey;
      entityId: string;
      revision: number;
      updatedAt: string;
    }
  | {
      kind: "entity-removed";
      collection: EntityCollectionKey;
      entityId: string;
    }
  | {
      kind: "data-cleared";
      scope: "business" | "secrets";
    };

export type BroadcastHandler = (message: LocalDataBroadcastMessage) => void;

export interface RevisionBroadcaster {
  /** Broadcasts a message; no-op when BroadcastChannel is unavailable. */
  publish(message: LocalDataBroadcastMessage): void;
  /** Subscribes; returns an unsubscribe function. No-op when unsupported. */
  subscribe(handler: BroadcastHandler): () => void;
  close(): void;
}

/** Default channel shared by all tabs of the app. */
export const LOCAL_DATA_CHANNEL = "jdlens-local-data-v2";

const NOOP_UNSUBSCRIBE = () => undefined;

class NoopBroadcaster implements RevisionBroadcaster {
  publish(): void {
    // BroadcastChannel unsupported — degrade silently (TRD §5.4 fallback).
  }
  subscribe(): () => void {
    return NOOP_UNSUBSCRIBE;
  }
  close(): void {
    // nothing to close
  }
}

class ChannelBroadcaster implements RevisionBroadcaster {
  private readonly channel: BroadcastChannel;

  constructor(channelName: string) {
    this.channel = new BroadcastChannel(channelName);
  }

  publish(message: LocalDataBroadcastMessage): void {
    this.channel.postMessage(message);
  }

  subscribe(handler: BroadcastHandler): () => void {
    const listener = (event: MessageEvent) => {
      handler(event.data as LocalDataBroadcastMessage);
    };
    this.channel.addEventListener("message", listener);
    return () => this.channel.removeEventListener("message", listener);
  }

  close(): void {
    this.channel.close();
  }
}

/**
 * Creates a broadcaster, or a no-op stand-in when BroadcastChannel is not
 * available in the current environment.
 */
export function createRevisionBroadcaster(
  channelName: string = LOCAL_DATA_CHANNEL,
): RevisionBroadcaster {
  if (typeof BroadcastChannel === "undefined") {
    return new NoopBroadcaster();
  }
  return new ChannelBroadcaster(channelName);
}
