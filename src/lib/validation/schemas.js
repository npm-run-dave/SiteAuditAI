import { z } from "zod";

export const createWebsiteSchema = z.object({
  url: z.string().trim().min(3).max(2048),
  name: z.string().trim().max(120).optional(),
});

export const createAuditSchema = z.object({
  websiteId: z.string().uuid(),
  device: z.enum(["mobile", "desktop", "both"]).default("mobile"),
});
