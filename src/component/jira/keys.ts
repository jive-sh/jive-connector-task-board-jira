import { Option } from "effect";

/**
 * Jira's own rules for its keys, checked before one reaches an address or a query. The gate parses an id into its parts;
 * a part is written as the caller wrote it, and Jira's keys are uppercase.
 */

const PROJECT_KEY = /^[A-Z][A-Z0-9_]{1,99}$/;
const ISSUE_KEY = /^([A-Z][A-Z0-9_]{1,99})-[1-9][0-9]{0,17}$/;

export type Parts = Readonly<Record<string, string>>;

export const projectKeyOf = (board: string | undefined): Option.Option<string> => {
  const key = (board ?? "").toUpperCase();
  return PROJECT_KEY.test(key) ? Option.some(key) : Option.none();
};

export interface TaskKey {
  readonly project: string;
  readonly issue: string;
}

/**
 * The issue a task id names. The grant and the connection's reach are decided by the id's board, so an issue of another
 * project under that board is no task.
 */
export const taskKeyOf = ({ board, key }: Parts): Option.Option<TaskKey> => {
  const project = (board ?? "").toUpperCase();
  const issue = (key ?? "").toUpperCase();
  return ISSUE_KEY.exec(issue)?.[1] === project ? Option.some({ project, issue }) : Option.none();
};

export const boardId = (projectKey: string): string => projectKey.toLowerCase();
export const taskId = ({ project, issue }: TaskKey): string => `${project}/${issue}`.toLowerCase();
