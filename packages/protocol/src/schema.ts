import { z } from "zod";

export const connectParamsSchema = z.object({
  role: z.enum(["client", "node"]).default("client"),
  auth: z
    .object({
      token: z.string().min(1)
    })
    .optional()
});

export const connectFrameSchema = z.object({
  type: z.literal("connect"),
  params: connectParamsSchema
});

export const requestFrameSchema = z.object({
  type: z.literal("req"),
  id: z.string().min(1),
  method: z.string().min(1),
  params: z.unknown().optional()
});

export const responseFrameSchema = z.object({
  type: z.literal("res"),
  id: z.string().min(1),
  ok: z.boolean(),
  payload: z.unknown().optional(),
  error: z
    .object({
      code: z.string(),
      message: z.string()
    })
    .optional()
});

export const eventFrameSchema = z.object({
  type: z.literal("event"),
  event: z.string().min(1),
  payload: z.unknown().optional(),
  seq: z.number().int().nonnegative().optional()
});

export const inboundFrameSchema = z.union([connectFrameSchema, requestFrameSchema]);
export const outboundFrameSchema = z.union([responseFrameSchema, eventFrameSchema]);

export type ConnectFrame = z.infer<typeof connectFrameSchema>;
export type RequestFrame = z.infer<typeof requestFrameSchema>;
export type ResponseFrame = z.infer<typeof responseFrameSchema>;
export type EventFrame = z.infer<typeof eventFrameSchema>;
export type InboundFrame = z.infer<typeof inboundFrameSchema>;
export type OutboundFrame = z.infer<typeof outboundFrameSchema>;

export function parseInboundFrame(input: unknown): InboundFrame {
  return inboundFrameSchema.parse(input);
}
