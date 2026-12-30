/**
 * Manual payment settings used by the Billing checkout flow.
 * Fill in the wallet / bank account details below to show them to customers
 * right after they place an order. While empty, customers are asked to email
 * us for the account details and to send their payment proof.
 */
export const PAYMENT_EMAIL = "leadscoutdata@gmail.com";

/** Account details shown after an order is created, keyed by method name. */
export const PAYMENT_ACCOUNTS: Record<string, string> = {
  JazzCash: "",
  Easypaisa: "",
  "Bank transfer": "",
};

export interface PlacedOrder {
  id: string;
  kind: string;
  item: string;
  amount: number;
  list_price?: number;
  discount?: number;
  coupon?: string;
  credits: number;
  method: string;
  plan?: string;
  plan_name?: string;
  annual?: boolean;
  months?: number;
}

export function paymentAccount(method: string): string {
  return (PAYMENT_ACCOUNTS[method] ?? "").trim();
}

export function paymentMailto(order: PlacedOrder, email?: string | null): string {
  const subject = `Payment for order ${order.id}`;
  const lines = [
    `Order ID: ${order.id}`,
    `Item: ${order.kind}${order.credits ? ` (${order.credits.toLocaleString("en-US")} credits)` : ""}`,
    `Amount: Rs ${Math.round(order.amount).toLocaleString("en-US")}`,
    `Method: ${order.method}`,
  ];
  if (email) lines.push(`Account email: ${email}`);
  lines.push(
    "",
    paymentAccount(order.method)
      ? "Here is my payment screenshot / transaction ID for this order."
      : "Please share the account details so I can send this payment.",
  );
  return `mailto:${PAYMENT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}
