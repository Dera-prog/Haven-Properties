import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyPaystackSignature(raw: Buffer | undefined, header: string | undefined, secret: string): boolean {
  if (!raw || !header) return false;
  const expected = createHmac("sha512", secret).update(raw).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(header, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export type PaystackVerifyPayload = {
  status?: boolean;
  data?: {
    status?: string;
    amount?: number;
    channel?: string;
    reference?: string;
  };
};

export async function paystackInitialize(input: {
  secret: string;
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl?: string;
  channels?: string[];
  metadata: Record<string, unknown>;
}): Promise<{ authorizationUrl: string } | { error: string }> {
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: { Authorization: `Bearer ${input.secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo,
      reference: input.reference,
      channels: input.channels ?? ["bank_transfer"],
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
  });
  const payload = (await response.json()) as {
    status?: boolean;
    data?: { authorization_url?: string };
    message?: string;
  };
  if (!response.ok || !payload.status || !payload.data?.authorization_url) {
    return { error: payload.message ?? "Could not start Paystack checkout" };
  }
  return { authorizationUrl: payload.data.authorization_url };
}

export async function paystackVerify(secret: string, reference: string): Promise<PaystackVerifyPayload | null> {
  const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!response.ok) return null;
  return (await response.json()) as PaystackVerifyPayload;
}
