import Icon from "./Icon";

interface AlertProps {
  type?: "error" | "info";
  children: React.ReactNode;
}

export default function Alert({ type = "error", children }: AlertProps) {
  return (
    <div className={`alert ${type === "info" ? "info" : ""}`} role="alert">
      <Icon name={type} />
      <div>{children}</div>
    </div>
  );
}
