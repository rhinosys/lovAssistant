"use client";
import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/api-url";

// True only when the server grants the admin role (YunoHost `admin` permission).
// Display only: every admin route checks the role itself.
export function useIsAdmin(): boolean {
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    fetch(apiUrl("/api/admin/me"), { cache: "no-store", redirect: "error" })
      .then((response) => setIsAdmin(response.ok))
      .catch(() => setIsAdmin(false));
  }, []);
  return isAdmin;
}
