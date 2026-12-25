import { Fragment, type ReactNode } from "react";

/** Replaces {name} tokens in a text with nodes (links); unknown tokens stay as text. */
export function withTokens(text: string, tokens: Record<string, ReactNode>): ReactNode {
  return text.split(/(\{[a-z]+\})/g).map((part, index) => {
    const name = /^\{([a-z]+)\}$/.exec(part)?.[1];
    return <Fragment key={index}>{name && name in tokens ? tokens[name] : part}</Fragment>;
  });
}
