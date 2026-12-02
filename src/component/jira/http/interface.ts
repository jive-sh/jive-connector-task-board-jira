import { Context, type Effect } from "effect";
import type { JiraFailure } from "../failure";

export interface JiraToken {
  readonly accessToken: string;
  readonly refreshToken: string;
  /** The one Jira site the sign-in is for: its id in Atlassian's API, and its address as people open it. */
  readonly cloudId: string;
  readonly siteUrl: string;
  readonly serverOAuth?: true;
}

/** A path as segments, each escaped on its own, so no value in one can reach another part of Atlassian's API. */
export interface ApiRequest {
  readonly accessToken: string;
  readonly path: ReadonlyArray<string>;
  readonly query?: Readonly<Record<string, string>>;
}

export interface JiraAnswer {
  readonly status: number;
  readonly retryAfter: string | null;
  readonly text: string;
}

/**
 * Atlassian over HTTPS. Jira itself is only ever read: the interface has no way to send it anything but a GET. No
 * redirect is followed, so a token reaches only the host a request names.
 */
export interface IJiraHttp {
  read(request: ApiRequest): Effect.fn.Return<JiraAnswer, JiraFailure>;
  /** Atlassian's OAuth token endpoint, as a public client. */
  oauthToken(form: Readonly<Record<string, string>>): Effect.fn.Return<JiraAnswer, JiraFailure>;
  /** Atlassian's OAuth revocation endpoint, for one refresh token. */
  revoke(refreshToken: string, client?: Readonly<Record<string, string>>): Effect.fn.Return<JiraAnswer, JiraFailure>;
}

export class JiraHttp extends Context.Service<JiraHttp, IJiraHttp>()("JiraHttp") {}
