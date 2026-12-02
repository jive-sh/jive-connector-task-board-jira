import { defineComponent } from "convex/server";
import { v } from "convex/values";

export default defineComponent("taskBoardJira", {
  env: {
    // Seals each connection's credential. Unset, nothing connects and nothing is opened.
    CONNECTION_KEY: v.optional(v.string()),
    JIRA_OAUTH_CLIENT_ID: v.optional(v.string()),
    JIRA_OAUTH_CLIENT_SECRET: v.optional(v.string()),
    JIRA_OAUTH_REDIRECT_URI: v.optional(v.string()),
    REQUIRE_ACCOUNT_ACTIVATION: v.optional(v.literal("true")),
    // Unset, Atlassian itself. Tests name a fake on this machine; any other address must be HTTPS.
    JIRA_API_URL: v.optional(v.string()),
    JIRA_AUTH_URL: v.optional(v.string()),
  },
});
