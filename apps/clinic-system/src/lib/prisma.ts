import { prisma, setRlsReader } from "@iraq-clinic/database";

setRlsReader(async () => {
  try {
    const { cookies } = await import("next/headers");
    const { decodeSessionToken, SESSION_COOKIE_NAME } = await import("./auth");
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE_NAME())?.value;
    if (!token) return { userId: "", role: "public" };
    const session = decodeSessionToken(token);
    if (!session?.userId || !session.role) return { userId: "", role: "public" };
    return { userId: session.userId, role: session.role };
  } catch {
    return null;
  }
});

export { prisma };
