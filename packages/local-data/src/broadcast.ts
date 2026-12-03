/**
 * Multi-tab synchronization via BroadcastChannel (TRD §5.4,
 * M0-Frontend-Contract-Review §5.4).
 *
 * The gateway broadcasts entity revision changes and data-cleared events so
 * other tabs can offer "view diff / keep my copy / reload" instead of silently
 * overwriting. Fallback chain (TRD §5.4): BroadcastChannel -> storage events
 * (localStorage) -> no-op. No path ever throws.
 */
import type { EntityCollectionKey } from "./types.js";
import type { ResumeVersionOwner } from "./resume-versions.js";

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
      kind: "taskstate-revision";
      taskKind: string;
      taskId: string;
      updatedAt: string;
    }
  | {
      kind: "data-cleared";
      scope: "business" | "secrets";
    }
  | { kind: "history-enabled" }
  | { kind: "resume-versions"; owner: ResumeVersionOwner };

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
 * Storage-event fallback for browsers without BroadcastChannel (TRD §5.4:
 * "不支持时使用 storage event 退化"). Publish writes a keyed JSON envelope
 * into localStorage; other tabs receive it via the `storage` event (which
 * never fires in the publishing tab, so no self-echo handling is needed).
 * Delivery is deduplicated by nonce.
 */
export interface StorageLike {
  setItem(key: string, value: string): void;
}

export interface StorageEventTargetLike {
  addEventListener(type: "storage", listener: (event: StorageEventLike) => void): void;
  removeEventListener(type: "storage", listener: (event: StorageEventLike) => void): void;
}

export interface StorageEventLike {
  key: string | null;
  newValue: string | null;
}

interface StorageEnvelope {
  nonce: string;
  message: LocalDataBroadcastMessage;
}

export class StorageFallbackBroadcaster implements RevisionBroadcaster {
  private readonly seen = new Set<string>();
  private readonly listeners = new Set<(event: StorageEventLike) => void>();

  constructor(
    private readonly storage: StorageLike,
    private readonly target: StorageEventTargetLike,
    private readonly channelName: string,
  ) {}

  private storageKey(): string {
    return `${this.channelName}:storage-fallback`;
  }

  publish(message: LocalDataBroadcastMessage): void {
    const envelope: StorageEnvelope = { nonce: crypto.randomUUID(), message };
    this.storage.setItem(this.storageKey(), JSON.stringify(envelope));
  }

  subscribe(handler: BroadcastHandler): () => void {
    const listener = (event: StorageEventLike) => {
      if (event.key !== this.storageKey() || !event.newValue) return;
      let envelope: StorageEnvelope;
      try {
        envelope = JSON.parse(event.newValue) as StorageEnvelope;
      } catch {
        return; // ignore malformed payloads from other apps
      }
      if (this.seen.has(envelope.nonce)) return;
      this.seen.add(envelope.nonce);
      // Bound the dedupe set; nonces are only compared within a session.
      if (this.seen.size > 500) this.seen.clear();
      handler(envelope.message);
    };
    this.listeners.add(listener);
    this.target.addEventListener("storage", listener);
    return () => {
      this.listeners.delete(listener);
      this.target.removeEventListener("storage", listener);
    };
  }

  close(): void {
    for (const listener of this.listeners) {
      this.target.removeEventListener("storage", listener);
    }
    this.listeners.clear();
  }
}

/**
 * Creates a broadcaster with the TRD §5.4 fallback chain:
 * BroadcastChannel -> storage events -> no-op (never throws).
 */
export function createRevisionBroadcaster(
  channelName: string = LOCAL_DATA_CHANNEL,
): RevisionBroadcaster {
  if (typeof BroadcastChannel !== "undefined") {
    return new ChannelBroadcaster(channelName);
  }
  const storage = typeof localStorage !== "undefined" ? localStorage : undefined;
  const target = typeof window !== "undefined" ? window : undefined;
  if (storage && target && typeof target.addEventListener === "function") {
    return new StorageFallbackBroadcaster(storage, target, channelName);
  }
  return new NoopBroadcaster();
}
