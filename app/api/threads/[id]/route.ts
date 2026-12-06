import { z } from "zod";
import { getUserRepo, unauthorized } from "@/lib/chat/session";
import { isAllowedRequestContext } from "../../request-context";

type Context = { params: Promise<{ id: string }> };

const patchSchema = z
  .object({
    title: z.string().trim().min(1).max(100).optional(),
    status: z.enum(["regular", "archived"]).optional(),
  })
  .strict();

export async function GET(_req: Request, { params }: Context) {
  const repo = await getUserRepo();
  if (!repo) return unauthorized();
  const thread = await repo.getThread((await params).id);
  if (!thread) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(thread);
}

export async function PATCH(req: Request, { params }: Context) {
  if (!isAllowedRequestContext(req)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const repo = await getUserRepo();
  if (!repo) return unauthorized();
  const patch = patchSchema.safeParse(await req.json().catch(() => null));
  if (!patch.success) {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }
  const thread = await repo.updateThread((await params).id, patch.data);
  if (!thread) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(thread);
}

export async function DELETE(req: Request, { params }: Context) {
  if (!isAllowedRequestContext(req)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const repo = await getUserRepo();
  if (!repo) return unauthorized();
  const deleted = await repo.deleteThread((await params).id);
  if (!deleted) return Response.json({ error: "Not found" }, { status: 404 });
  return new Response(null, { status: 204 });
}
