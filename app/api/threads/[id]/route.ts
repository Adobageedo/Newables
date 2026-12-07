import { z } from "zod";
import { invalidBody, notFound, requireRepo } from "@/lib/chat/session";

type Context = RouteContext<"/api/threads/[id]">;

const patchSchema = z
  .object({
    title: z.string().trim().min(1).max(100).optional(),
    status: z.enum(["regular", "archived"]).optional(),
  })
  .strict();

export async function GET(_req: Request, { params }: Context) {
  const repo = await requireRepo();
  if (repo instanceof Response) return repo;
  const thread = await repo.getThread((await params).id);
  return thread ? Response.json(thread) : notFound();
}

export async function PATCH(req: Request, { params }: Context) {
  const repo = await requireRepo(req);
  if (repo instanceof Response) return repo;
  const patch = patchSchema.safeParse(await req.json().catch(() => null));
  if (!patch.success) return invalidBody();
  const thread = await repo.updateThread((await params).id, patch.data);
  return thread ? Response.json(thread) : notFound();
}

export async function DELETE(req: Request, { params }: Context) {
  const repo = await requireRepo(req);
  if (repo instanceof Response) return repo;
  const deleted = await repo.deleteThread((await params).id);
  return deleted ? new Response(null, { status: 204 }) : notFound();
}
