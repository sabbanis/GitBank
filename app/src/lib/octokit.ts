import { Octokit } from "@octokit/rest";

export function getLedgerOctokit() {
  return new Octokit({ auth: process.env.GITBANK_GITHUB_TOKEN });
}

export const REPO_OWNER = process.env.GITBANK_REPO_OWNER!;
export const REPO_NAME = process.env.GITBANK_REPO_NAME!;
