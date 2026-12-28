import { createFileRoute } from "@tanstack/react-router";

import { SobrouQuanto } from "@/components/chat/sobrou-quanto";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sobrou Quanto — Dinheiro do ateliê" },
      {
        name: "description",
        content: "Consulte saldos, transações e a sobra do ateliê com dados fictícios e cálculos locais.",
      },
      { property: "og:title", content: "Sobrou Quanto — Dinheiro do ateliê" },
      {
        property: "og:description",
        content: "Um chat em português para entender o dinheiro do ateliê, sem ligação bancária.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return <SobrouQuanto />;
}
