import { asRecord, asString, fileKind, isSafeUrl, isSiteRelativeUrl, type AttachmentData } from "@alien6-studio/elea-content";
import { safeLocation } from "../safeUrl.js";
import type { AttachmentIconProps, AttachmentIconRenderer, BlockRendererProps } from "../context.js";

export function AttachmentIcon({ render, ...icon }: AttachmentIconProps & { render: AttachmentIconRenderer | undefined }) {
  const custom = render?.(icon);
  if (custom != null) {
    return <span className="elea-attachment__custom-icon" aria-hidden="true">{custom}</span>;
  }
  return <span className={`elea-attachment__icon elea-attachment__icon--${icon.kind}`} aria-hidden="true" data-kind={icon.kind} />;
}

/** A linkable location for an attachment: its URL when safe, else the resolved file, else nothing. */
export function attachmentHref(data: AttachmentData, resolve: BlockRendererProps["context"]["resolveAssetUrl"]): string | null {
  if (data.url && (isSafeUrl(data.url) || isSiteRelativeUrl(data.url))) return data.url;
  if (data.file && (data.file.url || data.file.id)) return safeLocation(resolve(data.file));
  return null;
}

export function AttachmentBlock({ block, context }: Readonly<BlockRendererProps>) {
  const data = block.data as AttachmentData;
  if (!data.resourceId || !data.title) return null;
  const href = attachmentHref(data, context.resolveAssetUrl);
  const { onAttachmentClick } = context;
  const kind = fileKind(data.type, data.title, data.file?.url, data.url);
  const body = (
    <>
      <AttachmentIcon type={data.type} kind={kind} blockType="attachment" render={context.renderAttachmentIcon} />
      <span className="elea-attachment__body">
        <span className="elea-attachment__title">{data.title}</span>
        {data.description && <span className="elea-attachment__description">{data.description}</span>}
        {data.type && <span className="elea-attachment__type">{data.type}</span>}
      </span>
    </>
  );
  return (
    <div className="elea-attachment" data-elea-resource-id={data.resourceId}>
      {href ? (
        <a
          href={href} target="_blank" rel="noopener noreferrer" className="elea-attachment__link"
          onClick={onAttachmentClick ? () => onAttachmentClick({ blockType: "attachment", href, resourceId: data.resourceId }) : undefined}
        >
          {body}
        </a>
      ) : (
        <span className="elea-attachment__link elea-attachment__link--static">{body}</span>
      )}
    </div>
  );
}

/** EditorJS `attaches` (file attachment tool): a download card. */
export function AttachesBlock({ block, context }: Readonly<BlockRendererProps>) {
  const file = asRecord(block.data.file);
  if (Object.keys(file).length === 0) return null;
  const fileName = asString(file.name);
  const title = asString(block.data.title) || asString(file.title) || fileName;
  const id = asString(file.fileId) || asString(file.id);
  const url = asString(file.url);
  const href = id || url ? context.resolveAssetUrl({ url, id }) : "";
  const extension = asString(file.extension);
  const kind = fileKind(extension || asString(file.type), fileName, title, url);
  const { onAttachmentClick } = context;
  const safeHref = href && (isSafeUrl(href) || isSiteRelativeUrl(href)) ? href : null;
  const body = <>
    <AttachmentIcon type={extension} kind={kind} blockType="attaches" render={context.renderAttachmentIcon} />
    <span className="elea-attachment__body">
      <span className="elea-attachment__title">{title}</span>
      {safeHref && extension && <span className="elea-attachment__type">{extension.toUpperCase()}</span>}
    </span>
  </>;
  return (
    <figure className="elea-attachment elea-attachment--legacy">
      {safeHref ? (
        <a
          href={safeHref} target="_blank" rel="noopener noreferrer" download={fileName || undefined} className="elea-attachment__link"
          onClick={onAttachmentClick ? () => onAttachmentClick({ blockType: "attaches", href: safeHref, fileName: fileName || undefined }) : undefined}
        >
          {body}
        </a>
      ) : (
        <span className="elea-attachment__link elea-attachment__link--static">{body}</span>
      )}
    </figure>
  );
}
