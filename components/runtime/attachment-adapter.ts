"use client";

import type { AttachmentAdapter } from "@assistant-ui/react";
import {
  isSupportedAttachment,
  SUPPORTED_ATTACHMENT_TYPES,
  UNSUPPORTED_ATTACHMENT_MESSAGE,
} from "@/lib/chat/attachments";

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Same behaviour as the AI SDK runtime's default adapter (file sent as a data
 * URL), restricted to what the model can read: images and PDF. The file picker
 * only offers those; a dropped file of another type is refused. The server
 * checks again (/api/chat answers 415).
 */
export const attachmentAdapter: AttachmentAdapter = {
  accept: SUPPORTED_ATTACHMENT_TYPES.join(","),
  async add({ file }) {
    if (!isSupportedAttachment(file.type)) {
      throw new Error(UNSUPPORTED_ATTACHMENT_MESSAGE);
    }
    return {
      id: crypto.randomUUID(),
      type: file.type.startsWith("image/") ? "image" : "document",
      name: file.name,
      file,
      contentType: file.type,
      content: [],
      status: { type: "requires-action", reason: "composer-send" },
    };
  },
  async send(attachment) {
    return {
      ...attachment,
      status: { type: "complete" },
      content: [
        {
          type: "file",
          mimeType: attachment.contentType ?? "",
          filename: attachment.name,
          data: await readAsDataURL(attachment.file),
        },
      ],
    };
  },
  async remove() {},
};
