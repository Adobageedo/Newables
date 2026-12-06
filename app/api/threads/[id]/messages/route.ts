import { chatRepo } from "@/lib/chat/repo";

type Context = { params: Promise<{ id: string }> };

// Read-only: messages are written by /api/chat only (JOURNAL D14).
// Rows are returned in the shape assistant-ui's withFormat decodes.
export async function GET(_req: Request, { params }: Context) {
  const { id } = await params;
  if (!(await chatRepo.getThread(id))) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  const rows = await chatRepo.listMessages(id);
  return Response.json(
    rows.map((row) => ({
      id: row.id,
      parent_id: row.parentId,
      format: row.format,
      content: row.content,
    })),
  );
}
