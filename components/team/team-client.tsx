"use client";

import React, { useState } from "react";
import { CrmShell } from "@/components/layout/crm-shell";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { UserPlus, Plus, Briefcase, Users, KeyRound } from "lucide-react";
import { usePermissions } from "@/hooks/use-permissions";
import { MembersTab } from "./members-tab";
import { RolesTab } from "./roles-tab";
import { DesignationsTab } from "./designations-tab";
import type { DesignationRecord, RoleRecord, TeamMember } from "./types";

export function TeamClient() {
  const { isAdmin } = usePermissions();
  const [activeTab, setActiveTab] = useState<
    "members" | "roles" | "designations"
  >("members");
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [showDesigModal, setShowDesigModal] = useState(false);

  const { data: members = [], isLoading: membersLoading } = useQuery<
    TeamMember[]
  >({
    queryKey: ["team"],
    queryFn: async () => {
      const res = await fetch("/api/team");
      if (!res.ok) throw new Error("Failed to load team");
      return (await res.json()).members;
    },
  });

  const { data: roles = [], isLoading: rolesLoading } = useQuery<RoleRecord[]>({
    queryKey: ["roles"],
    queryFn: async () => {
      const res = await fetch("/api/roles");
      if (!res.ok) throw new Error("Failed to load roles");
      return (await res.json()).roles;
    },
  });

  const { data: designations = [], isLoading: desigLoading } = useQuery<
    DesignationRecord[]
  >({
    queryKey: ["designations"],
    queryFn: async () => {
      const res = await fetch("/api/designations");
      if (!res.ok) throw new Error("Failed to load designations");
      return (await res.json()).designations;
    },
  });

  const headerAction = !isAdmin ? undefined : activeTab === "members" ? (
    <Button onClick={() => setShowMemberModal(true)}>
      <UserPlus className="h-3.5 w-3.5" />
      <span>Add Member</span>
    </Button>
  ) : activeTab === "roles" ? (
    <Button
      onClick={() => {
        setEditingRole(null);
        setShowRoleModal(true);
      }}
    >
      <Plus className="h-3.5 w-3.5" />
      <span>Create Role</span>
    </Button>
  ) : (
    <Button onClick={() => setShowDesigModal(true)}>
      <Plus className="h-3.5 w-3.5" />
      <span>Add Designation</span>
    </Button>
  );

  return (
    <CrmShell
      title="Team & Access"
      count={members.length}
      fullBleed
      headerActions={headerAction}
    >
      <div
        role="tablist"
        aria-label="Team management sections"
        className="crm-tablist px-4 sm:px-6 bg-white dark:bg-slate-950"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "members"}
          onClick={() => setActiveTab("members")}
          className="crm-tab inline-flex items-center gap-1.5"
        >
          <Users className="h-3.5 w-3.5" />
          <span>Team Members ({members.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "roles"}
          onClick={() => setActiveTab("roles")}
          className="crm-tab inline-flex items-center gap-1.5"
        >
          <KeyRound className="h-3.5 w-3.5" />
          <span>Roles & Permissions ({roles.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "designations"}
          onClick={() => setActiveTab("designations")}
          className="crm-tab inline-flex items-center gap-1.5"
        >
          <Briefcase className="h-3.5 w-3.5" />
          <span>Designations ({designations.length})</span>
        </button>
      </div>

      {activeTab === "members" && (
        <MembersTab
          members={members}
          roles={roles}
          designations={designations}
          isLoading={membersLoading}
          isAdmin={isAdmin}
          showModal={showMemberModal}
          onCloseModal={() => setShowMemberModal(false)}
        />
      )}

      {activeTab === "roles" && (
        <RolesTab
          roles={roles}
          isLoading={rolesLoading}
          isAdmin={isAdmin}
          showModal={showRoleModal}
          editingRole={editingRole}
          onEditRole={(role) => {
            setEditingRole(role);
            setShowRoleModal(true);
          }}
          onCloseModal={() => {
            setShowRoleModal(false);
            setEditingRole(null);
          }}
        />
      )}

      {activeTab === "designations" && (
        <DesignationsTab
          designations={designations}
          isLoading={desigLoading}
          isAdmin={isAdmin}
          showModal={showDesigModal}
          onCloseModal={() => setShowDesigModal(false)}
        />
      )}
    </CrmShell>
  );
}
