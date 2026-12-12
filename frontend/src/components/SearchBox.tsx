import Icon from "./Icon";

interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  inputRef?: React.RefObject<HTMLInputElement>;
}

export default function SearchBox({ value, onChange, placeholder, inputRef }: SearchBoxProps) {
  return (
    <div className="search-box">
      <Icon name="search" />
      <input
        ref={inputRef}
        className="input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  );
}
