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
  "Ce type de fichier n'est pas pris en charge. Joignez une image (JPEG, PNG, GIF, WebP) ou un PDF.";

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

/**
 * The message as it is stored: each attached file becomes a short text note.
 * A file is a base64 data URL, often several MB: it is sent to the model
 * once, with the message, but never written to the database, so it is not
 * reloaded with the thread nor sent again on every later turn.
 */
export function withoutFiles(message: UIMessage): UIMessage {
  return {
    ...message,
    parts: message.parts.map((part) =>
      part.type === "file"
        ? {
            type: "text",
            text: `[Pièce jointe non conservée : ${part.filename ?? part.mediaType}]`,
          }
        : part,
    ),
  };
}
