import { errorDisplayMessage } from "@t3tools/client-runtime/errors";
import { squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";
import type { PullRequestComment } from "@t3tools/contracts/pullRequest";
import { setMarkdownTaskChecked } from "@t3tools/shared/markdownTaskEdits";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { useGT, useMessages } from "gt-react-native";
import * as Dialog from "../../components/ui/Dialog";
import { composerPullRequests } from "../../state/pull-requests";
import { useAtomCommand } from "../../state/use-atom-command";
import { pullRequestTarget, type PullRequestParams } from "./usePullRequestDiff";
import type { usePullRequestPermissions } from "./usePullRequestPermissions";

/** The checkbox handler for a comment's markdown, or undefined where the comment is read-only. */
export function usePullRequestCommentTasks(
  params: PullRequestParams,
  permissions: Pick<ReturnType<typeof usePullRequestPermissions>, "canEditComment">,
  onSaved?: (commentId: string, body: string) => void,
) {
  const target = pullRequestTarget(params);
  const gt = useGT();
  const messages = useMessages();
  const updateComment = useAtomCommand(composerPullRequests.updateComment, {
    reportFailure: false,
  });
  return (comment: Pick<PullRequestComment, "id" | "kind" | "body" | "author" | "canEdit">) => {
    const { kind } = comment;
    if (kind === "review" || !permissions.canEditComment(comment)) return undefined;
    return async ({ markerOffset, checked }: { markerOffset: number; checked: boolean }) => {
      const body = setMarkdownTaskChecked(comment.body, markerOffset, checked);
      if (body === comment.body) return false;
      const result = await updateComment({
        ...target,
        input: { ...target.input, commentId: comment.id, kind, body },
      });
      if (AsyncResult.isFailure(result)) {
        const cause = squashAtomCommandFailure(result);
        Dialog.alert(
          gt`Could not save the comment`,
          cause instanceof Error
            ? (errorDisplayMessage(cause, messages) ?? cause.message)
            : gt`Try again.`,
        );
        return false;
      }
      onSaved?.(comment.id, body);
      return true;
    };
  };
}
