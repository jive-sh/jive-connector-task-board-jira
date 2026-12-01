/**
 * The Jira app of Atlassian's own VS Code extension, as atlassian/atlascode (Apache-2.0) publishes it: a public client
 * that signs in with PKCE and has no secret. The consent page names that extension.
 * https://github.com/atlassian/atlascode/blob/main/src/atlclients/strategyData.ts
 */
export const OAUTH_CLIENT_ID = "bJChVgBQd0aNUPuFZ8YzYBVZz3X4QTe2";

/** The only address the app is registered to answer on. Nothing of ours listens there: the extension reads the address. */
export const REDIRECT_URI = "http://127.0.0.1:31415/jiracloud";

/** Everything a connection may do at Jira, all of it reading. A sign-in with any other scope is ended instead of kept. */
export const SCOPES: ReadonlyArray<string> = ["read:jira-work", "read:jira-user"];

/** Asks for a refresh token. It isn't something the token may do, so it isn't compared with `SCOPES`. */
export const REFRESH_SCOPE = "offline_access";
