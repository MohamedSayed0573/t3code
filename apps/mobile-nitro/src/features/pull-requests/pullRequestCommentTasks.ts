import { runAtomCommand } from "@t3tools/client-runtime/state/runtime";
import type { PullRequestComment } from "@t3tools/contracts/pullRequest";
import { setMarkdownTaskChecked } from "@t3tools/shared/markdownTaskEdits";
import { msg } from "gt-i18n";

import { m } from "../../i18n/messages.ts";
import { commandError, pullRequests } from "../../state/forge.ts";
import { appAtomRegistry } from "../../state/registry.ts";
import { alert } from "../../ui/uikit.ts";
import type { TaskListChange } from "../markdown/Markdown.tsx";
import { pullRequestTarget, type PullRequestParams } from "./pullRequestDiff.ts";
import type { PullRequestPermissions } from "./pullRequestPermissions.ts";

/** The checkbox handler for a comment's markdown, or undefined where the comment is read-only. */
export function pullRequestCommentTaskHandler(
  params: PullRequestParams,
  permissions: PullRequestPermissions,
  comment: Pick<PullRequestComment, "id" | "kind" | "body" | "author" | "canEdit">,
  onSaved?: (body: string) => void,
): TaskListChange | undefined {
  const { kind } = comment;
  if (kind === "review" || !permissions.canEditComment(comment)) return undefined;
  return async ({ markerOffset, checked }) => {
    const body = setMarkdownTaskChecked(comment.body, markerOffset, checked);
    if (body === comment.body) return false;
    const target = pullRequestTarget(params);
    const failure = commandError(
      await runAtomCommand(
        appAtomRegistry,
        pullRequests.updateComment,
        { ...target, input: { ...target.input, commentId: comment.id, kind, body } },
        { reportFailure: false },
      ),
    );
    if (failure !== null) {
      alert(m(msg("Could not save the comment")), failure);
      return false;
    }
    onSaved?.(body);
    return true;
  };
}
