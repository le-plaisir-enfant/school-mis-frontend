"use client";

import { createContext, useContext } from "react";

export interface Me {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: { key: string; name: string; scope: string | null };
  permissions: string[];
}

export const AuthContext = createContext<Me | null>(null);

export function useMe() {
  const me = useContext(AuthContext);
  if (!me) throw new Error("useMe must be used inside the MIS layout");
  return { me, can: (...perms: string[]) => perms.some((p) => me.permissions.includes(p)) };
}
