import { Mark, mergeAttributes } from "@tiptap/core";

export const CitationMark = Mark.create({
  name: "citation",
  inclusive: false,
  parseHTML() {
    return [{ tag: "span[data-citation]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "data-citation": "true",
        class: "cite",
      }),
      0,
    ];
  },
});
