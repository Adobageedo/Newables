import { chatRepo } from "@/lib/chat/repo";
import { isAllowedRequestContext } from "../request-context";

export async function GET() {
  return Response.json(await chatRepo.listThreads());
}

export async function POST(req: Request) {
  if (!isAllowedRequestContext(req)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const thread = await chatRepo.createThread();
  return Response.json({ id: thread.id }, { status: 201 });
}
