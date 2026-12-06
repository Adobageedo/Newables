import { getUserRepo, unauthorized } from "@/lib/chat/session";
import { isAllowedRequestContext } from "../request-context";

export async function GET() {
  const repo = await getUserRepo();
  if (!repo) return unauthorized();
  return Response.json(await repo.listThreads());
}

export async function POST(req: Request) {
  if (!isAllowedRequestContext(req)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const repo = await getUserRepo();
  if (!repo) return unauthorized();
  const thread = await repo.createThread();
  return Response.json({ id: thread.id }, { status: 201 });
}
