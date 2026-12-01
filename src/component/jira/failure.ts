import { Data } from "effect";

/** Jira couldn't be reached, or refused. The message is what a caller reads: it carries no credential and nothing Jira wrote. */
export class JiraFailure extends Data.TaggedError("SystemFailure")<{ readonly message: string; readonly code?: string }> {}
