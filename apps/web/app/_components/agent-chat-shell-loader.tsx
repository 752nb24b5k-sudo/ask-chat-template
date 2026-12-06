"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type { AgentChatShell } from "./agent-chat-shell";

type AgentChatShellProps = ComponentProps<typeof AgentChatShell>;

const AgentChatShellClient = dynamic<AgentChatShellProps>(
  () => import("./agent-chat-shell").then((module) => module.AgentChatShell),
  {
    ssr: false,
    loading: () => (
      <div
        aria-busy="true"
        aria-label="Loading chat"
        className="flex h-dvh overflow-hidden bg-background text-foreground"
        role="status"
      >
        <aside className="hidden h-full w-64 shrink-0 border-r border-border bg-background md:block" />
        <main className="min-w-0 flex-1" />
      </div>
    ),
  },
);

export function AgentChatShellLoader(props: AgentChatShellProps) {
  return <AgentChatShellClient {...props} />;
}
