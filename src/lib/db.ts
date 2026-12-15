import { PrismaClient } from "@prisma/client";
const context = globalThis as unknown as { client?: PrismaClient };
export const db = (context.client ??= new PrismaClient());
