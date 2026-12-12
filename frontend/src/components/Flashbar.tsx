import { useFlash } from "@/lib/flash";
import Icon from "./Icon";

/** The stack of success / error notifications at the top of the page content. */
export default function Flashbar() {
  const { items, dismiss } = useFlash();
  if (items.length === 0) return null;

  return (
    <div className="flashbar" role="region" aria-label="Notifications">
      {items.map((item) => (
        <div
          key={item.id}
          className={`flash ${item.type}`}
          role={item.type === "error" ? "alert" : "status"}
        >
          <Icon name={item.type} />
          <div className="body">
            {item.header && <b>{item.header}</b>}
            {item.message}
          </div>
          <button onClick={() => dismiss(item.id)} aria-label="Dismiss">
            <Icon name="close" />
          </button>
        </div>
      ))}
    </div>
  );
}
