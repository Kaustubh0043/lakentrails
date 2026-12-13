// Some replies wrap the entire answer as Markdown source. Only unwrap a
// complete Markdown fence; leave examples inside normal prose untouched.
export function normalizeReply(text: string): string {
  let reply = text.trim();
  if (!reply.includes("\n") && reply.includes("\\n")) {
    const decoded = reply.replace(/\\r\\n|\\n/g, "\n");
    // Require a recognizable table header + delimiter before interpreting
    // literal newlines. Preserve ordinary backslashes and non-table text.
    if (/^\|[^\n]+\|[ \t]*\n\|(?:[ \t]*:?-+:?[ \t]*\|){2,}[ \t]*$/m.test(decoded)) {
      reply = decoded;
    }
  }

  const fenced = /^```(?:markdown|md)[ \t]*\r?\n([\s\S]+)\r?\n```$/i.exec(reply);
  if (fenced && !fenced[1].includes("```")) return fenced[1];
  return reply;
}
