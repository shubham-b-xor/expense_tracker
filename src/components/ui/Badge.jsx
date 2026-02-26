import clsx from "clsx";

export default function Badge({ children, variant = "default" }) {
  const variants = {
    default: "bg-gray-100 text-gray-600",
    blue: "bg-blue-100 text-blue-600",
    green: "bg-green-100 text-green-600",
    yellow: "bg-yellow-100 text-yellow-600",
    red: "bg-red-100 text-red-600",
  };

  return (
    <span
      className={clsx(
        "text-xs px-3 py-1 rounded-full font-medium",
        variants[variant]
      )}
    >
      {children}
    </span>
  );
}