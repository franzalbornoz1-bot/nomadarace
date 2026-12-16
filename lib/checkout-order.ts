export const testOrderId = /^ORDTST[A-Z0-9]{10,60}$/;
export const applicationId = "5674313281786777";

export function verifiedOrder(order: Record<string, unknown>, id: string, seller: string) {
  const integration = order.integration_data as { application_id?: string } | undefined;
  if (!testOrderId.test(id) || order.id !== id || order.live_mode === true ||
      order.currency !== "CLP" || String(order.user_id) !== seller ||
      String(integration?.application_id) !== applicationId || order.type !== "online" ||
      typeof order.total_amount !== "string" || !/^[1-9]\d{0,7}(?:\.00?)?$/.test(order.total_amount)) return null;
  const amount = Number(order.total_amount);
  if (order.status === "refunded" && order.status_detail === "refunded") return { state: "refunded", amount, approved_at: null };
  if (order.status !== "processed" || order.status_detail !== "accredited" ||
      Number(order.total_paid_amount) !== amount || typeof order.last_updated_date !== "string" ||
      !Number.isFinite(Date.parse(order.last_updated_date))) return null;
  return { state: "paid", amount, approved_at: order.last_updated_date };
}
