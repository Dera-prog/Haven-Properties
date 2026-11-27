import { createHmac, timingSafeEqual } from "node:crypto";

export type ReminderMessageInput = {
  tenantName: string;
  tenantPhone: string;
  propertyName: string;
  unitLabel: string;
  amountKobo: number;
  dueDate: string;
  virtualBank: string;
  virtualAccountNumber: string;
};

export function nairaText(kobo: number): string {
  return `₦${(kobo / 100).toLocaleString("en-NG")}`;
}

function dateText(iso: string): string {
  return new Date(iso.length === 10 ? iso + "T00:00:00Z" : iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function buildReminderBody(input: ReminderMessageInput): string {
  const firstName = input.tenantName.split(" ")[0];
  return `Hello ${firstName}, this is a friendly reminder from Haven. Rent for ${input.unitLabel}, ${input.propertyName} (${nairaText(input.amountKobo)}) was due on ${dateText(input.dueDate)}. Please send payment to ${input.virtualBank} ${input.virtualAccountNumber}. Thank you.`;
}

export function whatsappTo(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0")) return `234${digits.slice(1)}`;
  return digits;
}

export function waLink(phone: string, body: string): string {
  return `https://wa.me/${whatsappTo(phone)}?text=${encodeURIComponent(body)}`;
}

export function whatsappConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

// Business-initiated messages normally need a pre-approved template. When
// WHATSAPP_TEMPLATE_NAME is set we send that template with six body variables:
// first name, amount, "unit, property", due date, bank, account number.
export async function sendWhatsappReminder(
  input: ReminderMessageInput,
): Promise<{ messageId: string | null }> {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) throw new Error("WhatsApp is not configured");

  const template = process.env.WHATSAPP_TEMPLATE_NAME;
  const language = process.env.WHATSAPP_TEMPLATE_LANG ?? "en";
  const version = process.env.WHATSAPP_API_VERSION ?? "v21.0";
  const to = whatsappTo(input.tenantPhone);
  const body = buildReminderBody(input);

  const payload = template
    ? {
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: template,
          language: { code: language },
          components: [
            {
              type: "body",
              parameters: [
                input.tenantName.split(" ")[0],
                nairaText(input.amountKobo),
                `${input.unitLabel}, ${input.propertyName}`,
                dateText(input.dueDate),
                input.virtualBank,
                input.virtualAccountNumber,
              ].map((text) => ({ type: "text", text })),
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { preview_url: false, body },
      };

  const response = await fetch(`https://graph.facebook.com/${version}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await response.json().catch(() => null)) as
    | { messages?: { id?: string }[]; error?: { message?: string } }
    | null;
  if (!response.ok) {
    throw new Error(data?.error?.message ?? `WhatsApp API returned ${response.status}`);
  }
  return { messageId: data?.messages?.[0]?.id ?? null };
}

export function verifyWebhookSignature(raw: Buffer | undefined, header: string | undefined): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !raw || !header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  const given = header.slice("sha256=".length);
  if (given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given, "utf8"), Buffer.from(expected, "utf8"));
}
