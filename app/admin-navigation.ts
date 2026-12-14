import type { TeamMember } from "./demo-data";

// Navigation only. Existing page guards and action permissions remain authoritative.
export function isFloorRole(member: TeamMember) {
  return member.role === "Receiver" || member.role === "Picker/Packer";
}

export function canListAdminPage(member: TeamMember, href: string) {
  if (member.role === "Owner") return true;
  if (member.status !== "Active") return false;
  if (member.role === "Warehouse Manager") return true;
  const view = (area: string) => member.permissions[area]?.includes("View") || member.permissions.All?.includes("View");
  if (isFloorRole(member)) {
    if (href === "/admin/work-queue") return !!view("Operations");
    if (href === "/admin/receiving") return member.role === "Receiver" && !!view("Receiving");
    if (href === "/admin/fulfillment") return member.role === "Picker/Packer" && !!view("Fulfillment");
    return false;
  }
  if (href === "/admin" || href === "/admin/command" || href.startsWith("/admin/monitors/")) return member.role === "Inventory Controller" || !!view("Reports");
  if (href.startsWith("/admin/management/")) return false;
  const inventory = ["inventory", "license-plates", "buckets", "locations", "transfers", "trailers", "inventory-control", "counts", "labels", "material-audit"];
  const page = href.split("/").pop()!;
  if (inventory.includes(page)) return !!view("Inventory");
  if (["work-queue", "replenishment-orders", "exceptions"].includes(page)) return !!view("Operations");
  if (["purchasing", "replenishment", "suppliers"].includes(page)) return !!view("Purchasing");
  if (["reports", "audit"].includes(page)) return !!view("Reports");
  return false;
}
