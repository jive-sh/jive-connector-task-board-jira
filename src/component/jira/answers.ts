import { Option, Schema, type Effect } from "effect";
import { JiraFailure } from "./failure";
import type { JiraAnswer } from "./http/interface";

export const succeeded = (answer: JiraAnswer): boolean => answer.status >= 200 && answer.status < 300;

/** Never there, or hidden from this account: Jira answers both the same way. */
export const isMissing = (answer: JiraAnswer): boolean => answer.status === 404;

/** Why Jira refused, in this connector's words: what Jira writes in an error can quote a board's own content. */
const reasonOf = ({ status, retryAfter }: JiraAnswer): string => {
  if (status === 401) return "Jira no longer accepts the sign-in; connect Jira again";
  if (status === 403) return "the connected account has no permission for it in Jira";
  if (status === 429) return retryAfter === null ? "Jira is limiting how often it is asked" : `Jira is limiting how often it is asked; it asks to wait ${Number.parseInt(retryAfter, 10) || "some"} seconds`;
  return "Jira refused";
};

export const unexpected = ({ answer, doing }: { readonly answer: JiraAnswer; readonly doing: string }): JiraFailure =>
  new JiraFailure({ message: `${doing}: ${reasonOf(answer)} (HTTP ${answer.status})` });

/** Reads a body Atlassian sent, or says it isn't the shape Atlassian documents. */
export function* decoded<S extends Schema.ConstraintDecoder<unknown>>({ schema, answer, doing }: {
  readonly schema: S;
  readonly answer: JiraAnswer;
  readonly doing: string;
}): Effect.fn.Return<S["Type"], JiraFailure> {
  const maybeBody = Schema.decodeUnknownOption(schema)(answer.text);
  if (Option.isNone(maybeBody)) return yield* new JiraFailure({ message: `${doing}: Atlassian's answer isn't in the shape its API documents` });
  return maybeBody.value;
}
