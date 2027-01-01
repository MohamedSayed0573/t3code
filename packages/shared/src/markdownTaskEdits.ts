// Callers pass the start of an item remark-gfm parsed as a task, so this only locates the marker:
// after the bullet, or on the next line (past any blockquote prefix) when the bullet stands alone.
const taskMarker =
  /[ \t]*(?:[-+*]|\d+[.)])(?:[ \t]+|[ \t]*(?:\r\n?|\n)(?:[ \t]*>)*[ \t]*)\[[ xX]\]/y;

/** Offset of the `[ ]` marker of the task list item starting at `listItemStart`. */
export function taskListMarkerOffset(markdown: string, listItemStart: number): number | null {
  taskMarker.lastIndex = listItemStart;
  return taskMarker.exec(markdown) ? taskMarker.lastIndex - 3 : null;
}

/**
 * The offset in `source` of the same column, `lineDelta` lines below where `offset` is in `text`.
 * For a renderer whose text differs from its source within lines but keeps each one's start.
 */
export function offsetOnSourceLine(
  text: string,
  offset: number,
  source: string,
  lineDelta = 0,
): number {
  const before = text.slice(0, offset);
  let lineStart = 0;
  for (let line = before.split("\n").length - 1 + lineDelta; line > 0; line -= 1) {
    const end = source.indexOf("\n", lineStart);
    if (end < 0) return -1;
    lineStart = end + 1;
  }
  return lineStart + offset - (before.lastIndexOf("\n") + 1);
}

export function setMarkdownTaskChecked(
  markdown: string,
  markerOffset: number,
  checked: boolean,
): string {
  if (
    markerOffset < 0 ||
    markdown[markerOffset] !== "[" ||
    !/[ xX]/.test(markdown[markerOffset + 1] ?? "") ||
    markdown[markerOffset + 2] !== "]"
  ) {
    return markdown;
  }

  return `${markdown.slice(0, markerOffset + 1)}${checked ? "x" : " "}${markdown.slice(markerOffset + 2)}`;
}
