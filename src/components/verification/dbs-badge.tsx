import { StatusBadge } from "@/components/profile/cards";
import { Badge } from "@/components/ui/badge";
import type { DbsStatus } from "@/lib/profile/dbs";

export function DbsBadge({ status }: { status: DbsStatus }) {
  if (status === "verified") {
    return (
      <Badge className="bg-brand-teal-soft text-brand-teal-dark hover:bg-brand-teal-soft">
        Verified
      </Badge>
    );
  }
  if (status === "expired") {
    return (
      <Badge className="bg-muted text-brand-slate hover:bg-muted">
        Expired
      </Badge>
    );
  }
  return <StatusBadge status={status} />;
}
