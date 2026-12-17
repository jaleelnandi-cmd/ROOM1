"use client";

import React from "react";
import { Building2, Plus, UserPlus, Users } from "lucide-react";
import type { Account, Property } from "@/lib/store";

interface AdminWorkspaceViewProps {
  adminName: string;
  properties: Property[];
  clientAccounts: Account[];
  staffAccounts: Account[];
  onAddClient: () => void;
  onAddUser: () => void;
  onOpenClientsTab: () => void;
  onOpenUsersTab: () => void;
}

export function AdminWorkspaceView({
  adminName,
  properties,
  clientAccounts,
  staffAccounts,
  onAddClient,
  onAddUser,
  onOpenClientsTab,
  onOpenUsersTab,
}: AdminWorkspaceViewProps) {
  return (
    <div
      className="space-y-4 rounded-2xl p-4"
      style={{ backgroundColor: "#fff1f2", color: "#4c0519", border: "1px solid #fecdd3" }}
    >
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> ADMIN WORKSPACE
          </div>
          <h1>Admin · {adminName}</h1>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn-secondary" onClick={onAddUser}>
            <UserPlus size={18} /> Add User
          </button>
          <button type="button" className="btn-primary" onClick={onAddClient}>
            <Plus size={19} /> Add Client
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card" style={{ backgroundColor: "#fff1f2", borderColor: "#fecdd3" }}>
          <div className="stat-top">
            <span className="stat-icon stat-lilac">
              <Building2 size={20} />
            </span>
          </div>
          <div className="stat-value">{properties.length}</div>
          <div className="stat-label">Clients</div>
        </div>

        <div className="stat-card" style={{ backgroundColor: "#fff1f2", borderColor: "#fecdd3" }}>
          <div className="stat-top">
            <span className="stat-icon stat-green">
              <Users size={20} />
            </span>
          </div>
          <div className="stat-value">{staffAccounts.length}</div>
          <div className="stat-label">Users</div>
        </div>

        <div className="stat-card" style={{ backgroundColor: "#fff1f2", borderColor: "#fecdd3" }}>
          <div className="stat-label">Client Logins</div>
          <div className="stat-value">{clientAccounts.length}</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-secondary" onClick={onOpenClientsTab}>
          Manage Clients &amp; Passwords
        </button>
        <button type="button" className="btn-secondary" onClick={onOpenUsersTab}>
          Manage Users &amp; Passwords
        </button>
      </div>
    </div>
  );
}
