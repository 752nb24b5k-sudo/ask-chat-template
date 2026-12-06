"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type { SessionChatPage } from "./session-chat-page";

type SessionChatPageProps = ComponentProps<typeof SessionChatPage>;

const SessionChatPageClient = dynamic<SessionChatPageProps>(
  () => import("./session-chat-page").then((module) => module.SessionChatPage),
  {
    ssr: false,
    loading: () => <div aria-busy="true" className="min-h-0 flex-1" />,
  },
);

export function SessionChatPageLoader(props: SessionChatPageProps) {
  return <SessionChatPageClient {...props} />;
}
