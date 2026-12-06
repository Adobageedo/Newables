import type { UIMessage } from "ai";

/** File types the Anthropic provider accepts as message attachments. */
export const SUPPORTED_ATTACHMENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
] as const;

export const UNSUPPORTED_ATTACHMENT_MESSAGE =
  "This file type is not supported. Attach an image (JPEG, PNG, GIF, WebP) or a PDF.";

export function isSupportedAttachment(mediaType: string): boolean {
  return (SUPPORTED_ATTACHMENT_TYPES as readonly string[]).includes(mediaType);
}

/** Media types of the file parts the model cannot read. */
export function unsupportedAttachments(message: UIMessage): string[] {
  return message.parts
    .filter((part) => part.type === "file")
    .map((part) => part.mediaType)
    .filter((mediaType) => !isSupportedAttachment(mediaType));
}
