export interface ServerOAuthClient {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly redirectUri: string;
}

export function serverOAuthClient(): ServerOAuthClient | null {
  const clientId = process.env["JIRA_OAUTH_CLIENT_ID"];
  const clientSecret = process.env["JIRA_OAUTH_CLIENT_SECRET"];
  const redirectUri = process.env["JIRA_OAUTH_REDIRECT_URI"];
  if (!clientId || !clientSecret || !redirectUri || !URL.canParse(redirectUri)) return null;
  const url = new URL(redirectUri);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/connectors/oauth/callback") return null;
  return { clientId, clientSecret, redirectUri: url.href };
}

export function clientParameters(client: ServerOAuthClient | undefined): Record<string, string> {
  return client === undefined ? {} : { client_id: client.clientId, client_secret: client.clientSecret };
}
