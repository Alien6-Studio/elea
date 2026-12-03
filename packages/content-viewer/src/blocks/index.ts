import type { BlockRendererMap } from "../context.js";
import { CodeBlock, DelimiterBlock, EmbedBlock, RawBlock, TableBlock } from "./legacy.js";
import { AttachesBlock, AttachmentBlock } from "./attachments.js";
import { ImageBlock, VideoBlock } from "./media.js";
import { HeaderBlock, ListBlock, ParagraphBlock, QuoteBlock } from "./text.js";

export { CodeBlock, DelimiterBlock, EmbedBlock, RawBlock, TableBlock, UnknownBlock } from "./legacy.js";
export { AttachesBlock, AttachmentBlock, attachmentHref } from "./attachments.js";
export { ImageBlock, VideoBlock } from "./media.js";
export { HeaderBlock, ListBlock, ParagraphBlock, QuoteBlock } from "./text.js";

/** Renderers of the seven Elea blocks and of the legacy EditorJS types. */
export const builtinRenderers: BlockRendererMap = {
  paragraph: ParagraphBlock,
  header: HeaderBlock,
  list: ListBlock,
  nestedlist: ListBlock,
  quote: QuoteBlock,
  image: ImageBlock,
  video: VideoBlock,
  attachment: AttachmentBlock,
  delimiter: DelimiterBlock,
  code: CodeBlock,
  raw: RawBlock,
  embed: EmbedBlock,
  attaches: AttachesBlock,
  table: TableBlock,
};
