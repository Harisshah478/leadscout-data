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
import { data } from "@/lib/sample-data";
import type { Order } from "@/lib/types";
import { useAdmin } from "@/stores/admin";

/** Payments table shared by Admin > Overview and Admin > Payments. */
export function OrdersTable({ rows, compact = false }: { rows: Order[]; compact?: boolean }) {
  const toast = useToast();
  const record = useAdmin((s) => s.record);
  const [refundId, setRefundId] = useState<string | null>(null);
  const [reason, setReason] = useState("Customer request");
  const refund = refundId ? (data.orders.find((o) => o.id === refundId) ?? null) : null;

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
      render: (o) =>
        compact ? null : (
          <Menu
            label={`Actions for ${o.id}`}
            items={[
              {
                text: "Download invoice",
                icon: "file",
                run: () => toast("Invoice PDF generated"),
              },
              o.status === "Pending"
                ? {
                    text: "Mark bank transfer received",
                    icon: "check",
                    run: () => {
                      o.status = "Paid";
                      record(`reconciled ${o.id} (${rs(o.amount)})`, "check");
                      toast("Payment marked as received");
                    },
                  }
                : {
                    text: "Resend receipt",
                    icon: "mail",
                    run: () => toast("Receipt resent"),
                  },
              "-",
              o.status === "Paid"
                ? {
                    text: "Refund…",
                    icon: "refresh",
                    danger: true,
                    run: () => {
                      setReason("Customer request");
                      setRefundId(o.id);
                    },
                  }
                : { label: "No refund available" },
            ]}
          >
            <button
              className="btn btn--ghost btn--icon btn--sm"
              type="button"
              aria-label={`Actions for ${o.id}`}
            >
              <Icon name="dots" />
            </button>
          </Menu>
        ),
    },
  ];

  return (
    <>
      <DataTable rows={rows} cols={cols} compact={compact} />
      <Modal
        open={refund !== null}
        onOpenChange={(v) => !v && setRefundId(null)}
        title={refund ? `Refund ${refund.id}?` : "Refund"}
        desc={
          refund
            ? `${rs(refund.amount)} to ${refund.org} via ${refund.method}. Credits from this payment are removed.`
            : undefined
        }
        ok={refund ? `Refund ${rs(refund.amount)}` : "Refund"}
        danger
        onOk={() => {
          if (!refund) return;
          const target = data.orders.find((o) => o.id === refund.id);
          if (!target) return;
          target.status = "Refunded";
          record(`refunded ${target.id} ${rs(target.amount)} (${reason})`, "refresh");
          setRefundId(null);
          toast("Refund sent to provider");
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
