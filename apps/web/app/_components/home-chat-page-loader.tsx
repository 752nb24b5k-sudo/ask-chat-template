"use client";

import dynamic from "next/dynamic";

const HomeChatPageClient = dynamic(
  () => import("./home-chat-page").then((module) => module.HomeChatPage),
  { ssr: false },
);

export function HomeChatPageLoader() {
  return <HomeChatPageClient />;
}
