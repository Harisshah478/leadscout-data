"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useActions } from "@/components/app/actions";
import { ConfirmDialog, Modal } from "@/components/overlays/modal";
import { Menu } from "@/components/overlays/menu";
import { useToast } from "@/components/overlays/toast";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { date, n } from "@/lib/format";
import { fetchPeopleByIds } from "@/lib/supabase/queries";
import { useContactDetails } from "@/lib/supabase/use-contact-details";
import type { Person } from "@/lib/types";
import { useWorkspace, type List } from "@/stores/workspace";

export function ListsView() {
  const router = useRouter();
  const toast = useToast();
  const { exportRows } = useActions();
  const lists = useWorkspace((s) => s.lists);
  const unlocked = useWorkspace((s) => s.unlocked);
  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newErr, setNewErr] = useState(false);
  const [del, setDel] = useState<List | null>(null);

  const cols: Col<List>[] = [
    {
      key: "name",
      label: "List",
      render: (l) => (
        <div className="person">
          <span
            className="avatar avatar--sq"
            style={{ background: "var(--brand-tint)", color: "var(--brand)" }}
          >
            <Icon name="list" size="sm" />
          </span>
          <b>{l.name}</b>
        </div>
      ),
    },
    {
      key: "size",
      label: "Contacts",
      cls: "c-num",
      sortVal: (l) => l.ids.length,
      render: (l) => <span className="num">{n(l.ids.length)}</span>,
    },
    {
      key: "unl",
      label: "Unlocked",
      cls: "c-num hide-sm",
      sortable: false,
      render: (l) => <span className="num">{n(l.ids.filter((id) => unlocked[id]).length)}</span>,
    },
    { key: "created", label: "Created", cls: "hide-sm", render: (l) => date(l.created) },
    {
      key: "act",
      label: "",
      sortable: false,
      cls: "c-num",
      render: (l) => (
        <Menu
          label={`Actions for ${l.name}`}
          items={[
            { text: "Open", icon: "arrowR", run: () => router.push(`/app/lists/${l.id}`) },
            { text: "Export", icon: "download", run: () => exportRows(l.name, l.ids) },
            "-",
            {
              text: "Delete list",
              icon: "trash",
              danger: true,
              run: () => setDel(l),
            },
          ]}
        >
          <button
            className="btn btn--ghost btn--icon btn--sm"
            type="button"
            aria-label={`More actions for ${l.name}`}
          >
            <Icon name="dots" />
          </button>
        </Menu>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Lists"
        desc="Group contacts for campaigns. Saving and exporting unlocked contacts is free."
        actions={
          <button className="btn btn--primary" type="button" onClick={() => setNewOpen(true)}>
            <Icon name="plus" />
            New list
          </button>
        }
      />
      <section className="card">
        <DataTable
          rows={lists}
          cols={cols}
          onRow={(id) => router.push(`/app/lists/${id}`)}
          empty={
            <EmptyState
              icon="list"
              title="No lists yet"
              desc="Select people in search and choose “Save to list”."
              action={
                <Link className="btn btn--primary" href="/app/search">
                  Find people
                </Link>
              }
            />
          }
        />
      </section>

      <Modal
        open={newOpen}
        onOpenChange={setNewOpen}
        title="New list"
        ok="Create"
        onOk={async () => {
          const v = newName.trim();
          if (!v) {
            setNewErr(true);
            return;
          }
          const id = await useWorkspace.getState().addList(v.slice(0, 80), []);
          if (!id) {
            toast("Couldn't create that list. Try again.", { bad: true });
            return;
          }
          setNewOpen(false);
          setNewName("");
          setNewErr(false);
          toast("List created");
        }}
      >
        <div className="field">
          <label htmlFor="nn">List name</label>
          <Input
            id="nn"
            maxLength={80}
            placeholder="e.g. Q1 textile buyers"
            aria-label="List name"
            aria-invalid={newErr || undefined}
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              setNewErr(false);
            }}
          />
          {newErr && <span className="hint">Give the list a name.</span>}
        </div>
      </Modal>

      <ConfirmDialog
        open={!!del}
        onOpenChange={(o) => {
          if (!o) setDel(null);
        }}
        title={del ? `Delete “${del.name}”?` : ""}
        desc="The list is removed. Contacts stay unlocked and can be found again in search."
        ok="Delete list"
        danger
        onOk={async () => {
          if (!del) return;
          const removed = await useWorkspace.getState().removeList(del.id);
          if (!removed) {
            toast("Couldn't delete that list. Try again.", { bad: true });
            return;
          }
          setDel(null);
          toast("List deleted", {
            undo: () => {
              void useWorkspace.getState().restoreList(removed);
            },
          });
        }}
      />
    </>
  );
}

export function ListDetailRoute() {
  const { id } = useParams<{ id: string }>();
  return <ListDetailView listId={id ?? ""} />;
}

export function ListDetailView({ listId }: { listId: string }) {
  const toast = useToast();
  const { unlock, exportRows, openPerson } = useActions();
  const list = useWorkspace((s) => s.lists.find((l) => l.id === listId));
  const unlocked = useWorkspace((s) => s.unlocked);
  const [sel, setSel] = useState<Record<string, boolean>>({});
  const [renOpen, setRenOpen] = useState(false);
  const [renName, setRenName] = useState("");
  const [peopleState, setPeopleState] = useState<{
    key: string;
    rows: Person[];
    error: string | null;
  }>({ key: "", rows: [], error: null });

  const listKey = list ? `${list.id}:${list.ids.join(",")}` : "";
  useEffect(() => {
    if (!list) return;
    let alive = true;
    const ids = list.ids;
    fetchPeopleByIds(ids).then((res) => {
      if (!alive) return;
      setPeopleState({ key: listKey, rows: res.rows, error: res.error });
    });
    return () => {
      alive = false;
    };
  }, [list, listKey]);

  const detailedRows = useContactDetails(peopleState.rows);

  if (!list) {
    return (
      <EmptyState
        icon="list"
        title="List not found"
        desc="It may have been deleted or the link is out of date."
        action={
          <Link className="btn btn--primary" href="/app/lists">
            All lists
          </Link>
        }
      />
    );
  }

  const loadingRows = peopleState.key !== listKey;
  const rows = loadingRows ? [] : detailedRows;
  const chosen = Object.keys(sel);

  const cols: Col<Person>[] = [
    {
      key: "name",
      label: "Name",
      render: (p) => (
        <div className="person">
          <Icon name="user" size="sm" />
          <div>
            <b>{p.name}</b>
            <span>{p.title}</span>
          </div>
        </div>
      ),
    },
    { key: "company", label: "Company", cls: "hide-sm", render: (p) => p.company },
    {
      key: "email",
      label: "Email",
      sortable: false,
      render: (p) =>
        unlocked[p.id] ? (
          <span className="mono" style={{ fontSize: 12.5 }}>
            {p.email}
          </span>
        ) : (
          <button
            className="btn btn--secondary btn--sm"
            type="button"
            onClick={() => unlock([p.id])}
          >
            Unlock · 1
          </button>
        ),
    },
    {
      key: "rm",
      label: "",
      sortable: false,
      cls: "c-num",
      render: (p) => (
        <button
          className="btn btn--ghost btn--icon btn--sm"
          type="button"
          aria-label={`Remove ${p.name} from list`}
          onClick={() => {
            const at = list.ids.indexOf(p.id);
            void (async () => {
              const removed = await useWorkspace.getState().removeListItem(list.id, p.id);
              if (!removed) {
                toast("Couldn't remove that contact. Try again.", { bad: true });
                return;
              }
              toast("Removed from list", {
                undo: () => {
                  void useWorkspace.getState().restoreListItem(list.id, p.id, at);
                },
              });
            })();
          }}
        >
          <Icon name="x" />
        </button>
      ),
    },
  ];

  return (
    <>
      <p style={{ marginBottom: 10 }}>
        <Link className="muted" href="/app/lists">
          ← All lists
        </Link>
      </p>
      <PageHeader
        title={list.name}
        desc={`${n(list.ids.length)} contacts · created ${date(list.created)}`}
        actions={
          <>
            <button
              className="btn btn--secondary"
              type="button"
              onClick={() => {
                setRenName(list.name);
                setRenOpen(true);
              }}
            >
              <Icon name="edit" />
              Rename
            </button>
            <button
              className="btn btn--primary"
              type="button"
              onClick={() => exportRows(list.name, chosen.length ? chosen : list.ids)}
            >
              <Icon name="download" />
              {chosen.length ? `Export ${chosen.length} selected` : "Export"}
            </button>
          </>
        }
      />
      <section className="card">
        <DataTable
          rows={rows}
          cols={cols}
          select
          selected={sel}
          onSelectedChange={setSel}
          onRow={openPerson}
          empty={
            loadingRows ? (
              <EmptyState
                icon="list"
                title="Loading contacts…"
                desc="Fetching the people saved in this list."
              />
            ) : peopleState.error && !rows.length ? (
              <EmptyState
                icon="help"
                title="Couldn't load this list"
                desc={peopleState.error}
              />
            ) : (
              <EmptyState
                icon="list"
                title="No contacts in this list"
                desc="Select people in search and choose “Save to list”."
                action={
                  <Link className="btn btn--primary" href="/app/search">
                    Find people
                  </Link>
                }
              />
            )
          }
        />
      </section>

      <Modal
        open={renOpen}
        onOpenChange={setRenOpen}
        title="Rename list"
        ok="Save"
        onOk={async () => {
          const v = renName.trim();
          if (!v) return;
          const ok = await useWorkspace.getState().renameList(list.id, v);
          if (!ok) {
            toast("Couldn't rename that list. Try again.", { bad: true });
            return;
          }
          setRenOpen(false);
        }}
      >
        <div className="field">
          <label htmlFor="rn">List name</label>
          <Input
            id="rn"
            maxLength={80}
            aria-label="List name"
            value={renName}
            onChange={(e) => setRenName(e.target.value)}
          />
        </div>
      </Modal>
    </>
  );
}
