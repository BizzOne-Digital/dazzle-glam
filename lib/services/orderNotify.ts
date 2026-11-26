import { connectDB } from "@/lib/db/connect";
import { sendNewOrderAdminEmail } from "@/lib/email";
import { Order } from "@/models/Commerce";

type AdminOrderPayload = Parameters<typeof sendNewOrderAdminEmail>[0];

export function getAdminNotificationRecipient() {
  return process.env.ADMIN_EMAIL || process.env.SMTP_USER || "";
}

/**
 * Sends the "new order" email to the store owner and records the result on the
 * order, so a failed notification is visible in the admin panel instead of
 * only in server logs.
 */
export async function notifyAdminOfNewOrder(
  orderId: unknown,
  payload: Omit<AdminOrderPayload, "to">
): Promise<{ ok: boolean; error?: string }> {
  const to = getAdminNotificationRecipient();
  let error: string | undefined;

  if (!to) {
    error = "No ADMIN_EMAIL or SMTP_USER configured";
  } else {
    try {
      await sendNewOrderAdminEmail({ to, ...payload });
    } catch (err) {
      error = err instanceof Error ? err.message : "Unknown email error";
      console.error("Failed to send admin order notification:", err);
    }
  }

  try {
    await connectDB();
    await Order.updateOne(
      { _id: orderId },
      error
        ? { $set: { adminNotifyError: error }, $unset: { adminNotifiedAt: 1 } }
        : { $set: { adminNotifiedAt: new Date() }, $unset: { adminNotifyError: 1 } }
    );
  } catch (err) {
    console.error("Could not record admin notification status:", err);
  }

  return error ? { ok: false, error } : { ok: true };
}
