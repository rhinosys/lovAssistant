import Link from "next/link";
import { Settings } from "lucide-react";

export function AdminLink() {
  return (
    <Link href="/admin/framateam" className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-slate-400 hover:bg-slate-800 hover:text-slate-200" title="Administration">
      <Settings className="h-3.5 w-3.5" />Admin
    </Link>
  );
}
