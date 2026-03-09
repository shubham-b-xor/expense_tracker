export default function Input({ value, onChange, placeholder, ...props }) {
  return (
    <input
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="input"
      {...props}
    />
  );
}