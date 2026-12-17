export type BookCandidate = {
  title: string;
  author: string;
  publisher: string;
  reason: string;
  /** Cover thumbnail (https), or null when none was found. */
  coverUrl?: string | null;
  /** Chapters counted from a table of contents found on the web; null when not found. */
  chapterCount?: number | null;
};

export type ComprehensionCheck = {
  result: "pass" | "retry";
  /** Shown to the child: encouragement, plus what to add on a retry. */
  feedback: string;
  /** Shown to parents: what the child appears to have understood. */
  summary: string;
};

/** `sample`: no ANTHROPIC_API_KEY in development, so a canned answer was used. */
export type AiMode = "claude" | "sample";
