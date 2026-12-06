"use client";

import { useAgent } from "agents/react";
import { useAgentChat } from "@cloudflare/ai-chat/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { UIMessage } from "ai";
import { useChatShell } from "@/app/_components/chat-shell-context";
import type {
  AgentChatControllerStatus,
  AgentChatSessionProps,
  DraftHandlers,
} from "./agent-chat";
import {
  ChatConversation,
  ChatConversationContent,
  ChatScrollButton,
} from "@/components/chat/conversation";
import { Markdown } from "@/components/chat/markdown";
import { Button } from "@/components/ui/button";
import { getChatMessageLengthError } from "@/lib/chat/limits";
import {
  checkClientSendLimit,
  clearClientChatPendingMessage,
  createClientChat,
  markClientChatPendingMessage,
} from "@/lib/chat/persistence-client";

type QueuedMessage = {
  readonly chatId: string;
  readonly draftHandlers: DraftHandlers;
  readonly text: string;
};

const IDLE_STATUS: AgentChatControllerStatus = {
  isBusy: false,
  isDisabled: false,
  isEmpty: true,
};

function normalizeWorkerHost(value?: string) {\n  if (!value?.trim()) return undefined;\n  try {\n    const normalized = value.trim().includes("://") ? value.trim() : `https://${value.trim()}`;\n    return new URL(normalized).host;\n  } catch {\n    return undefined;\n  }\n}\n\nfunction encodeUserId(userId: string) {
  let binary = "";
  for (const byte of new TextEncoder().encode(userId)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=/g, "");
}

function getMessageText(message: UIMessage) {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("\n")
    .trim();
}

export function CloudflareAgentChatSession({
  activeChat,
  chatId,
  emptyComposer,
  onActiveChatUpdated,
  onPendingUserMessageSettled,
  onControllerChange,
  pendingUserMessage,
}: AgentChatSessionProps) {
  const {
    activeChatId: shellActiveChatId,
    requestSignIn,
    setActiveChatId: setShellActiveChatId,
    setupStatus,
    touchChat,
    viewer,
  } = useChatShell();
  const router = useRouter();
  const [activeChatId, setActiveChatId] = useState(activeChat?.id ?? chatId ?? null);
  const activeChatIdRef = useRef(activeChat?.id ?? chatId ?? null);
  const [connected, setConnected] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [localPendingMessage, setLocalPendingMessage] = useState<string | null>(null);
  const [queuedMessage, setQueuedMessage] = useState<QueuedMessage | null>(null);
  const sendInFlightRef = useRef(false);
  const storageMode = setupStatus.storageMode;
  const workerHost = normalizeWorkerHost(process.env.NEXT_PUBLIC_CLOUDFLARE_AGENT_HOST);

  const agentName = useMemo(() => {
    const prefix = viewer ? `u_${encodeUserId(viewer.id)}_` : "unauthenticated_";
    return `${prefix}${activeChatId ?? "draft"}`;
  }, [activeChatId, viewer]);

  const getToken = useCallback(async () => {
    const response = await fetch("/api/agent-token", { cache: "no-store" });
    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new Error(data?.error ?? "Could not authenticate with the Cloudflare Agent.");
    }
    const data = (await response.json()) as { token: string };
    return { token: data.token };
  }, []);

  const handleOpen = useCallback(() => setConnected(true), []);
  const handleClose = useCallback(() => setConnected(false), []);
  const handleAgentError = useCallback(() => {
    setConnected(false);
    setClientError("Cloudflare Agent connection failed. Check the Preview host and authentication settings.");
  }, []);

  const agent = useAgent({
    agent: "Assistant",
    name: agentName,
    host: workerHost,
    path: "/api/agents",
    query: getToken,
    queryDeps: [viewer?.id],
    cacheTtl: 60_000,
    onOpen: handleOpen,
    onClose: handleClose,
    onError: handleAgentError,
  });

  const {
    messages,
    sendMessage: sendAgentMessage,
    status,
    isStreaming,
    isRecovering,
    stop: stopAgent,
  } = useAgentChat({ agent });

  useEffect(() => {
    setConnected(false);
  }, [agentName]);

  useEffect(() => {
    const nextChatId = activeChat?.id ?? chatId ?? null;
    activeChatIdRef.current = nextChatId;
    setActiveChatId(nextChatId);
  }, [activeChat?.id, chatId]);

  const isBusy =
    isStreaming ||
    isRecovering ||
    status === "submitted" ||
    status === "streaming" ||
    Boolean(queuedMessage);
  const displayPendingMessage =
    localPendingMessage ?? pendingUserMessage ?? activeChat?.pendingUserMessage ?? null;
  const latestUserMessage = [...messages].reverse().find((message) => message.role === "user");
  const latestUserText = latestUserMessage ? getMessageText(latestUserMessage) : null;
  const pendingIsAlreadyInHistory =
    Boolean(displayPendingMessage) && latestUserText === displayPendingMessage?.trim();
  const isEmpty = messages.length === 0 && !displayPendingMessage && !isBusy;
  const isChatRoute = Boolean(shellActiveChatId || chatId || activeChatId);
  const disabledReason = !workerHost
    ? "Set NEXT_PUBLIC_CLOUDFLARE_AGENT_HOST to the staging Worker hostname."
    : !viewer
      ? "Sign in to continue."
      : !setupStatus.appReady
        ? "Finish setup before chatting."
        : !connected
          ? "Connecting to Cloudflare Agent…"
          : undefined;

  useEffect(() => {
    if (!queuedMessage || !connected || queuedMessage.chatId !== activeChatId) return;

    const queued = queuedMessage;
    setQueuedMessage(null);
    void sendAgentMessage({ text: queued.text }).catch(async (error: unknown) => {
      setLocalPendingMessage(null);
      await clearClientChatPendingMessage(storageMode, queued.chatId).catch(() => {});
      queued.draftHandlers.restoreDraft(queued.text);
      setClientError(error instanceof Error ? error.message : "Failed to send message.");
    });
  }, [activeChatId, connected, queuedMessage, sendAgentMessage, storageMode]);

  useEffect(() => {
    if (!displayPendingMessage || !pendingIsAlreadyInHistory || !activeChatId) return;

    setLocalPendingMessage(null);
    void clearClientChatPendingMessage(storageMode, activeChatId).catch((error: unknown) => {
      setClientError(error instanceof Error ? error.message : "Failed to update chat history.");
    });
    touchChat({
      id: activeChatId,
      title: activeChat?.title ?? "New chat",
      updatedAt: new Date().toISOString(),
    });
    onActiveChatUpdated?.({
      events: [],
      id: activeChatId,
      pendingUserMessage: null,
      session: undefined,
      title: activeChat?.title ?? "New chat",
    });
    onPendingUserMessageSettled?.();
  }, [
    activeChat?.title,
    activeChatId,
    displayPendingMessage,
    onActiveChatUpdated,
    onPendingUserMessageSettled,
    pendingIsAlreadyInHistory,
    storageMode,
    touchChat,
  ]);

  const resetSession = useCallback(() => {
    setActiveChatId(null);
    activeChatIdRef.current = null;
    setShellActiveChatId(null);
    setLocalPendingMessage(null);
    setQueuedMessage(null);
    setClientError(null);
    router.replace("/", { scroll: false });
  }, [router, setShellActiveChatId]);

  const sendMessage = useCallback(
    async (rawText: string, draftHandlers: DraftHandlers) => {
      const text = rawText.trim();
      if (!text || isBusy || sendInFlightRef.current) return;

      const lengthError = getChatMessageLengthError(text);
      if (lengthError) {
        setClientError(lengthError);
        return;
      }

      if (!setupStatus.appReady) {
        setClientError("Finish setup before chatting.");
        return;
      }

      if (!viewer) {
        requestSignIn(text);
        return;
      }

      sendInFlightRef.current = true;
      setClientError(null);

      try {
        const limit = await checkClientSendLimit(storageMode, { message: text });
        if (!limit.allowed) {
          setClientError(`${limit.message} Retry in ${limit.retryAfter}s.`);
          return;
        }

        let targetChatId = activeChatIdRef.current;
        if (!targetChatId) {
          const created = await createClientChat(storageMode, { pendingUserMessage: text });
          targetChatId = created.id;
          activeChatIdRef.current = created.id;
          setActiveChatId(created.id);
          setShellActiveChatId(created.id);
          touchChat(created);
          router.replace(`/chat/${created.id}`, { scroll: false });
        } else {
          const updated = await markClientChatPendingMessage(storageMode, {
            chatId: targetChatId,
            message: text,
          });
          touchChat(updated);
        }

        setLocalPendingMessage(text);
        onPendingUserMessageSettled?.(text);
        draftHandlers.clearDraft();
        setQueuedMessage({ chatId: targetChatId, draftHandlers, text });
      } catch (error) {
        draftHandlers.restoreDraft(text);
        setLocalPendingMessage(null);
        setClientError(error instanceof Error ? error.message : "Failed to prepare chat.");
      } finally {
        sendInFlightRef.current = false;
      }
    },
    [
      isBusy,
      onPendingUserMessageSettled,
      requestSignIn,
      router,
      setShellActiveChatId,
      setupStatus.appReady,
      storageMode,
      touchChat,
      viewer,
    ],
  );

  const stop = useCallback(() => {
    stopAgent();
  }, [stopAgent]);

  useEffect(() => {
    onControllerChange(
      { reset: resetSession, sendMessage, stop },
      {
        disabledReason,
        isBusy,
        isDisabled: !setupStatus.appReady || !viewer || !workerHost || !connected,
        isEmpty,
      },
    );
  }, [
    connected,
    disabledReason,
    isBusy,
    isEmpty,
    onControllerChange,
    resetSession,
    sendMessage,
    setupStatus.appReady,
    stop,
    viewer,
    workerHost,
  ]);

  useEffect(() => {
    return () => onControllerChange(null, IDLE_STATUS);
  }, [onControllerChange]);

  return (
    <>
      {clientError ? (
        <div
          aria-live="assertive"
          className="fixed top-3 right-3 z-50 max-w-sm rounded-md border border-destructive/30 bg-background/95 p-3 text-sm shadow-lg"
          role="alert"
        >
          <p className="font-medium">Request failed</p>
          <p className="mt-1 text-muted-foreground">{clientError}</p>
          <Button className="mt-2" onClick={() => setClientError(null)} size="xs" type="button" variant="outline">
            Dismiss
          </Button>
        </div>
      ) : null}

      {isEmpty && !activeChatId && !isChatRoute && emptyComposer ? (
        <div className="flex min-h-0 flex-1 flex-col pt-14 md:pt-8">
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <div className="w-full max-w-2xl">{emptyComposer}</div>
          </div>
        </div>
      ) : isEmpty ? (
        <div className="min-h-0 flex-1" />
      ) : (
        <>
          {isChatRoute ? <div className="h-12 shrink-0" /> : null}
          <ChatConversation>
            <ChatConversationContent>
              {messages.map((message) => (
                <CloudflareMessage key={message.id} message={message} />
              ))}
              {displayPendingMessage && !pendingIsAlreadyInHistory ? (
                <CloudflarePendingMessage text={displayPendingMessage} />
              ) : null}
              {isBusy ? (
                <div className="px-3 py-2 text-sm text-muted-foreground" role="status">
                  <span className="shimmer-text">Thinking...</span>
                </div>
              ) : null}
            </ChatConversationContent>
            <ChatScrollButton />
          </ChatConversation>
        </>
      )}
    </>
  );
}

function CloudflareMessage({ message }: { readonly message: UIMessage }) {
  const isUser = message.role === "user";
  const textParts = message.parts.filter((part) => part.type === "text");
  const otherParts = message.parts.filter((part) => part.type !== "text");

  return (
    <article className={`group flex w-full min-w-0 ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={
          isUser
            ? "min-w-0 max-w-[85%] rounded-[18px] border border-border/40 bg-muted/70 px-3 py-1.5 text-[15px] leading-6 text-foreground shadow-sm"
            : "w-full max-w-none text-sm leading-relaxed text-foreground"
        }
      >
        {textParts.map((part, index) =>
          part.type === "text" ? (
            isUser ? (
              <div className="whitespace-pre-wrap break-words" key={index}>{part.text}</div>
            ) : (
              <Markdown key={index}>{part.text}</Markdown>
            )
          ) : null,
        )}
        {otherParts.length ? (
          <div className="mt-2 text-xs text-muted-foreground">
            {otherParts.map((part, index) => (
              <span key={index}>{part.type.replace(/^tool-/, "Tool: ")}</span>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}

function CloudflarePendingMessage({ text }: { readonly text: string }) {
  return (
    <article className="flex w-full justify-end">
      <div className="max-w-[85%] rounded-[18px] border border-border/40 bg-muted/70 px-3 py-1.5 text-[15px] leading-6 text-foreground shadow-sm opacity-90">
        <div className="whitespace-pre-wrap break-words">{text}</div>
      </div>
    </article>
  );
}
