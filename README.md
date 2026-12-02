# jive-connector-task-board-jira

Lets an organization's workflows and pipelines read Jira Cloud through [Jive](https://jive.sh) without ever holding a
Jira credential, and without any way to change Jira. It is a
[Convex component](https://docs.convex.dev/components): the component keeps one person's Atlassian sign-in sealed, and
every use of it is one function call, checked against a grant before Jira is asked anything.

A workflow that reads Jira usually holds an API token, which can do everything the person who made it can do, writes
included. Here it holds nothing. It asks for one task or one board, the component reads it, and a workflow without a
grant on that task or board is refused.

```ts
// An installing app's function: one task, for a workflow allowed to read it.
const task = await ctx.runAction(components.taskBoardJira.tasks.get, {
  connection,                                             // from connection.connect
  caller: { holder: "workflow:acme/triage", organization: "acme" }, // who asks, as the app verified it
  id: "abc/abc-12",
});
// { status: "found", resource: { id: "abc/abc-12", key: "ABC-12", board: "abc", title, description, status, assignee, url, updatedAt } }
// { status: "missing" }
// { status: "refused", reason: "workflow:acme/triage has no grant of \"read\" on the task \"abc/abc-12\"" }
```

It implements the task-board provider of
[jive-abstract-connector-task-board](https://github.com/jive-sh/jive-abstract-connector-task-board), where the
functions' arguments and answers are declared. What checks grants and seals the sign-in is
[jive-abstract-connector](https://github.com/jive-sh/jive-abstract-connector).

## Install it

```ts
// convex/convex.config.ts
import { defineApp } from "convex/server";
import { v } from "convex/values";
import taskBoardJira from "jive-connector-task-board-jira/convex.config.js";

const app = defineApp({ env: { CONNECTION_KEY: v.optional(v.string()) } });
app.use(taskBoardJira, { env: { CONNECTION_KEY: app.env.CONNECTION_KEY } });
export default app;
```

`CONNECTION_KEY` is `<version>:<base64 of 32 random bytes>`. Without a usable one nothing connects.

An app can set the component environment variable `REQUIRE_ACCOUNT_ACTIVATION` to `"true"` to stage a migration
from one account per organization. A same-account reconnect keeps its connection ID. Before enabling additional
accounts with `connection.activateAdditionalAccounts`, pin existing bindings to their connection IDs. Use
`connection.forOrganization` to list connections and pass a selected connection ID to resource calls.

## What it reads

A **board** is a Jira project and a **task** is an issue. A board's id is the project's key, and a task's is
`<board>/<issue key>`, both lowercase: `abc`, `abc/abc-12`.

| | What it does at Jira | Permission |
| --- | --- | --- |
| `boards.get` | Reads one project's key and name | `read` on it |
| `boards.list` | Reads every project the account can see | `read` on every board |
| `tasks.get` | Reads one issue's summary, description, status, assignee and last update | `read` on it |
| `tasks.list` | Reads those of every issue of one board | `read` on every task |
| `create`, `update`, `remove` of both | Nothing: answers `refused` | none can be granted |
| `connection.issue` | Nothing: answers `refused`. No job gets a Jira credential | |

- **A description is its text.** Jira keeps it as a formatted document; the component answers with what a person reads.
- **A listing is whole or refused.** More than 8,000 items, or 12 MiB of tasks, is refused, and so is a listing Jira cut
  short. A board the account can't see is refused too: Jira itself answers a search of it with no issues.
- **A listing has 30 seconds.** A board too long to read in that time is refused.
- **A grant may pin Jira's own id** of the issue or project (`immutableId`). Any matching pinned grant can authorize it;
  whatever else later has the key is missing, unless another matching grant has no pin.
- **A moved issue and a renamed project are missing under their old keys,** although Jira would answer with the new one:
  a grant names the old board.

## Read only

Each of these alone keeps Jira unchanged:

1. **The sign-in** asks Atlassian for `read:jira-work` and `read:jira-user`. A sign-in that comes back with any other
   permission, at the start or at a renewal, is ended instead of kept.
2. **The grants.** `read` is the only permission the connector has, so `connection.allow` can't give `write`, which every
   write needs.
3. **The code.** Every write answers `the Jira connector is read only` without asking Jira.
4. **The HTTP client** can send Jira nothing but a `GET`. Its two `POST`s go to Atlassian's sign-in: one for a token, one
   to end one.

Nothing read from Jira is stored, and an error never repeats what Jira wrote.

## Connecting an account

`src/connect` runs in the Jive extension. It opens Atlassian's consent page, where the person picks a site and accepts.
It brings back Atlassian's one-time code and never a token: the component exchanges the code, so the token first exists
sealed inside the component. The code is useless without the PKCE verifier sent with it.

Atlassian gives an app a client id only when somebody registers it, so the sign-in uses the app of
[Atlassian's own VS Code extension](https://github.com/atlassian/atlascode/blob/main/src/atlclients/strategyData.ts),
a public client with no secret. So **Atlassian's page names that extension, not Jive**, and:

- The site's administrators see that extension among the connected apps, not Jive. Connect with it only a site whose
  owner knows it is Jive reading, and allows it.
- Atlassian says [a new grant's permissions replace the earlier one's](https://developer.atlassian.com/cloud/jira/platform/oauth-2-3lo-apps/),
  so a person who uses the VS Code extension may have to sign in to it again, and when they do, the connection refuses to
  renew and has to be connected again.
- A connection is for one Jira site. A sign-in that reaches several is ended: the consent page doesn't say which was meant.

The access token lasts about an hour. The component renews it with a refresh token that works once and ends after 90 days
without use.

## Open questions

Nobody has connected a real account yet, so these are not known:

- What the consent page shows, and whether Atlassian accepts that app's read scopes without its write ones. Its token
  endpoint does accept the app without a secret.
- Whether ending one refresh token also ends the person's sign-in to the VS Code extension, or, when an account is
  connected again, the sign-in just made. Atlassian lists the revocation endpoint and doesn't document what it ends.
- The access token of an ended sign-in may work until its hour is over.
- A renewal cut off after Atlassian answered it and before the component stored it leaves a refresh token that was already
  used. The connection then has to be connected again.

## Work on it

- `bun run codegen` regenerates `src/component/_generated` against a local Convex backend. Commit the result.
- `bun run jive:cicd:build` builds the package and checks it implements the contract; `bun run jive:cicd:audit` pushes
  `example/convex` to a local backend and runs the tests, which use a fake Jira and no account.
- A push to `main` publishes the version in `package.json`.
