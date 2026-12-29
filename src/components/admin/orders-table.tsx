"use client";

import { useState } from "react";
import { Menu } from "@/components/overlays/menu";
import { Modal } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Select } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { DataTable, type Col } from "@/components/ui/table";
import { date, rs } from "@/lib/format";
import type { Order } from "@/lib/types";
import { useAdmin } from "@/stores/admin";

/** Payments table shared by Admin > Overview and Admin > Payments. */
export function OrdersTable({ rows, compact = false }: { rows: Order[]; compact?: boolean }) {
  const toast = useToast();
  const allOrders = useAdmin((s) => s.orders);
  const updateOrder = useAdmin((s) => s.updateOrder);
  const [refundId, setRefundId] = useState<string | null>(null);
  const [reason, setReason] = useState("Customer request");
  const refund = refundId ? (allOrders.find((o) => o.id === refundId) ?? null) : null;

  const cols: Col<Order>[] = [
    { key: "id", label: "Invoice", render: (o) => <span className="mono">{o.id}</span> },
    { key: "org", label: "Customer", render: (o) => o.org },
    { key: "kind", label: "Type", cls: "hide-sm", render: (o) => o.kind },
    { key: "method", label: "Method", cls: "hide-sm", render: (o) => o.method },
    {
      key: "amount",
      label: "Amount",
      cls: "c-num",
      render: (o) => <span className="num">{rs(o.amount)}</span>,
    },
    { key: "ts", label: "Date", cls: "hide-sm hide-md", render: (o) => date(o.ts) },
    { key: "status", label: "Status", render: (o) => <StatusBadge status={o.status} /> },
    {
      key: "x",
      label: "",
      sortable: false,
      cls: "c-num",
      render: (o) => {
        if (compact) return null;
        const items =
          o.status === "Pending"
            ? [
                {
                  text: "Mark payment received",
                  icon: "check" as const,
                  run: () => {
                    void updateOrder(o.id, "Paid").then((res) => {
                      if (!res.ok) {
                        toast(res.error ?? "Couldn't update order", { bad: true });
                        return;
                      }
                      toast("Payment marked as received");
                    });
                  },
                },
              ]
            : o.status === "Paid"
              ? [
                  {
                    text: "Mark refunded…",
                    icon: "refresh" as const,
                    danger: true,
                    run: () => {
                      setReason("Customer request");
                      setRefundId(o.id);
                    },
                  },
                ]
              : [];
        return (
          <Menu
            label={`Actions for ${o.id}`}
            items={
              items.length
                ? items
                : [{ label: "No actions available" }]
            }
          >
            <button
              className="btn btn--ghost btn--icon btn--sm"
              type="button"
              aria-label={`Actions for ${o.id}`}
            >
              <Icon name="dots" />
            </button>
          </Menu>
        );
      },
    },
  ];

  return (
    <>
      <DataTable rows={rows} cols={cols} compact={compact} />
      <Modal
        open={refund !== null}
        onOpenChange={(v) => !v && setRefundId(null)}
        title={refund ? `Mark ${refund.id} refunded?` : "Refund"}
        desc={
          refund
            ? `${rs(refund.amount)} to ${refund.org} via ${refund.method}. No payment provider is connected, so this only records the status change.`
            : undefined
        }
        ok="Mark refunded"
        danger
        onOk={async () => {
          if (!refund) return;
          const res = await updateOrder(refund.id, "Refunded", reason);
          if (!res.ok) {
            toast(res.error ?? "Couldn't update order", { bad: true });
            return;
          }
          setRefundId(null);
          toast("Order marked refunded. Arrange the actual refund with your provider.");
        }}
      >
        <Select aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>
          <option>Customer request</option>
          <option>Duplicate charge</option>
          <option>Data quality complaint</option>
        </Select>
      </Modal>
    </>
  );
}
