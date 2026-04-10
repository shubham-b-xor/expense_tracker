import Badge from "./ui/Badge";

export default function StatusBadge({ status }) {
  const map = {
    Pending: "yellow",
    Approved: "green",
    Accepted: "green",
    Rejected: "red",
    Completed: "blue",
  };

  return (
    <Badge variant={map[status] || "default"}>
      {status}
    </Badge>
  );
}