// The index sends every row twice: once as HTML and once in the data React reads. This keeps both small.
import { renderToStaticMarkup } from "react-dom/server";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import Link from "next/link";
import { expect, it } from "vitest";
import { AtlasRows, NoteCards } from "@/components/analytics/entities/AtlasRows";
import { EntityFilter } from "@/components/analytics/EntityFilter";
import { Receipt } from "@/components/analytics/Receipt";
import EntitiesIndexPage from "./page";

const CLIENT = new Set<unknown>([AtlasRows, NoteCards, EntityFilter, Receipt, Link]);

/** About what the server sends for React: server components resolved, client components as their props. */
function sent(node: ReactNode): unknown {
  if (Array.isArray(node)) return node.map(sent);
  if (!isValidElement(node)) return node;
  const { type, props, key } = node as ReactElement<Record<string, unknown>>;
  if (typeof type === "function" && !CLIENT.has(type)) return sent((type as (p: unknown) => ReactNode)(props));
  const plain = Object.fromEntries(Object.entries(props).map(([name, value]) => [name, name === "children" ? sent(value as ReactNode) : value]));
  return ["$", typeof type === "string" ? type : "$L1", key, plain];
}

it("keeps the page under 900 kB with every row and card in the HTML", () => {
  const html = renderToStaticMarkup(<EntitiesIndexPage />), data = JSON.stringify(JSON.stringify(sent(<EntitiesIndexPage />)));
  if (process.env.SHOW) console.log("html", html.length, "data", data.length);
  expect(html.match(/<tr data-name/g)).toHaveLength(1549);
  expect(html.match(/class="pl-card"/g)).toHaveLength(182);
  expect(html.length + data.length).toBeLessThan(900_000);
});

it("puts a measure of the profile itself on every card, with its sample and date", () => {
  const cards = [...renderToStaticMarkup(<EntitiesIndexPage />).matchAll(/class="pl-card".*?<\/a>/g)].map(([card]) => card.replace(/<[^>]+>/g, " "));
  if (process.env.SHOW) for (const start of [0, 10, 70, 100, 135, 145, 160, 170, 180]) console.log(cards[start].slice(0, 400));
  for (const card of cards) expect(card).toMatch(/\d.*\. (Games up to|Calculated) \d{4}-\d{2}-\d{2}\./);
  expect(cards.join()).not.toMatch(/n entries|undefined|NaN/);
});
