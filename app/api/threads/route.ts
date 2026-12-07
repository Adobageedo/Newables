import { requireRepo } from "@/lib/chat/session";

export async function GET() {
  const repo = await requireRepo();
  if (repo instanceof Response) return repo;
  return Response.json(await repo.listThreads());
}

export async function POST(req: Request) {
  const repo = await requireRepo(req);
  if (repo instanceof Response) return repo;
  const thread = await repo.createThread();
  return Response.json({ id: thread.id }, { status: 201 });
}
