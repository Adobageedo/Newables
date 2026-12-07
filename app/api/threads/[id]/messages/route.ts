import { notFound, requireRepo } from "@/lib/chat/session";

// Read-only: messages are written by /api/chat only (JOURNAL D14).
// Rows are returned in the shape assistant-ui's withFormat decodes.
export async function GET(
  _req: Request,
  { params }: RouteContext<"/api/threads/[id]/messages">,
) {
  const repo = await requireRepo();
  if (repo instanceof Response) return repo;
  const { id } = await params;
  if (!(await repo.getThread(id))) return notFound();
  const rows = await repo.listMessages(id);
  return Response.json(
    rows.map((row) => ({
      id: row.id,
      parent_id: row.parentId,
      format: row.format,
      content: row.content,
    })),
  );
}
