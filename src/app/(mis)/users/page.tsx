"use client";

import { useState } from "react";
import { type ApiError, api, fmtDateTime } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { Resource, type Row } from "@/components/resource";
import { Badge, Button, Modal, type Source, useFeedback } from "@/components/ui";

const roles: Source = { url: "/roles", label: (r) => r.name };

export default function UsersPage() {
  const { me, can } = useMe();
  const { toast, confirm } = useFeedback();
  const [invite, setInvite] = useState<Row | null>(null);

  async function setStatus(row: Row, status: string, reload: () => void) {
    if (
      status === "INACTIVE" &&
      !(await confirm({ title: `Deactivate ${row.fullName}?`, text: "They will be signed out immediately and cannot sign in until reactivated.", action: "Deactivate", danger: true }))
    )
      return;
    try {
      await api(`/users/${row.id}`, { method: "PATCH", body: { status } });
      toast(status === "INACTIVE" ? "Account deactivated" : "Account reactivated");
      reload();
    } catch (e) {
      toast((e as ApiError).message, true);
    }
  }

  async function resend(row: Row) {
    try {
      setInvite(await api(`/users/${row.id}/resend-invite`, { method: "POST" }));
    } catch (e) {
      toast((e as ApiError).message, true);
    }
  }

  return (
    <>
      <Resource
        title="User Management"
        subtitle="Staff accounts, roles and access. New users receive an invitation to set their own password."
        endpoint="/users"
        noun="user"
        write={["users.manage"]}
        canDelete={false}
        afterSave={(result, editing) => !editing && setInvite(result)}
        filters={[
          { name: "roleId", label: "Roles", source: roles },
          { name: "status", label: "Statuses", options: ["ACTIVE", "INVITED", "INACTIVE"] },
        ]}
        columns={[
          { key: "fullName", label: "Full Name", sortable: true, render: (r) => <span className="font-semibold">{r.fullName}</span> },
          { key: "username", label: "Username", sortable: true },
          { key: "email", label: "Email", sortable: true },
          { key: "role", label: "Role", render: (r) => r.role?.name },
          { key: "department", label: "Department", render: (r) => r.department || "—" },
          { key: "status", label: "Status", render: (r) => <Badge value={r.status} /> },
          { key: "lastLoginAt", label: "Last Login", sortable: true, render: (r) => fmtDateTime(r.lastLoginAt) },
        ]}
        fields={[
          { name: "fullName", label: "Full Name", required: true },
          { name: "username", label: "Username", required: true, createOnly: true, hint: "3–30 letters, numbers, dots or dashes" },
          { name: "email", label: "Email Address", type: "email", required: true },
          { name: "phone", label: "Phone" },
          { name: "roleId", label: "Role", type: "select", source: roles, required: true, from: (r) => r.role?.id },
          { name: "department", label: "Department" },
        ]}
        rowActions={(row, reload) =>
          can("users.manage") && row.id !== me.id ? (
            <>
              {row.status === "INVITED" && (
                <Button small variant="outline" onClick={() => resend(row)}>
                  Resend invite
                </Button>
              )}
              {row.status === "INACTIVE" ? (
                <Button small variant="outline" onClick={() => setStatus(row, "ACTIVE", reload)}>
                  Reactivate
                </Button>
              ) : (
                <Button small variant="outline" className="border-danger/40 text-danger" onClick={() => setStatus(row, "INACTIVE", reload)}>
                  Deactivate
                </Button>
              )}
            </>
          ) : null
        }
      />
      {invite && (
        <Modal title="Invitation created" onClose={() => setInvite(null)}>
          {invite.emailSent ? (
            <p>An invitation email with a link to set a password was sent to the user. The link is valid for 72 hours.</p>
          ) : (
            <>
              <p className="mb-3">
                Email is not configured on the server, so the invitation was not sent. Give this link to the user privately; it lets them set their password and is valid for 72 hours.
              </p>
              <textarea readOnly aria-label="Invitation link" className="h-24 w-full rounded-md border border-black/15 bg-tint/50 p-2 font-mono text-xs" value={invite.inviteLink} onFocus={(e) => e.target.select()} />
              <Button className="mt-3" variant="secondary" onClick={() => navigator.clipboard.writeText(invite.inviteLink).then(() => toast("Link copied"))}>
                Copy link
              </Button>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
