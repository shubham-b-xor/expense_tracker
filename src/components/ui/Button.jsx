export default function Button({
  children,
  variant = "primary",
  onClick,
  disabled,
}) {
  const base = "btn";

  const variants = {
    primary: "btn-primary",
    danger: "btn-danger",
    success: "btn-success",
    secondary: "btn-muted",
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${variants[variant]} ${
        disabled ? "opacity-50 cursor-not-allowed" : ""
      }`}
    >
      {children}
    </button>
  );
}