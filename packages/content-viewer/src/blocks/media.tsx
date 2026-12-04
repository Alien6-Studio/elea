import { isVideoUrl, type ImageData, type VideoData } from "@alien6-studio/elea-content";
import { safeImageSource, safeLocation } from "../safeUrl.js";
import { VideoEmbed } from "../components/VideoEmbed.js";
import type { BlockRendererProps } from "../context.js";

function Caption({ text }: { text: string }) {
  return text ? <figcaption className="elea-caption">{text}</figcaption> : null;
}

export function ImageBlock({ block, context }: Readonly<BlockRendererProps>) {
  const data = block.data as ImageData;
  // The resolver is host code; its result is checked like any stored URL
  const source = data.file?.url || data.file?.id ? safeImageSource(context.resolveAssetUrl(data.file)) : null;
  if (!source) return null;
  const image = { src: source, alt: data.alt ?? data.caption ?? context.messages.viewer.imageAlt, className: "elea-image", loading: "lazy" as const };
  return (
    <figure className="elea-figure elea-figure--image">
      {context.renderImage?.({ ...image, file: data.file }) ?? <img {...image} alt={image.alt} />}
      <Caption text={data.caption} />
    </figure>
  );
}

export function VideoBlock({ block, context }: Readonly<BlockRendererProps>) {
  const data = block.data as VideoData;
  if (!data.url || !isVideoUrl(data.url) || !safeLocation(data.url)) return null;
  return (
    <figure className="elea-figure elea-figure--video">
      <VideoEmbed url={data.url} title={data.caption || undefined} messages={context.messages} />
      <Caption text={data.caption} />
    </figure>
  );
}
