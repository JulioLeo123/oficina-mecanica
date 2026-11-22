import { useMemo, useState } from 'react';

export interface SearchOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  id: string;
  label: string;
  value: string;
  options: SearchOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
}

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}

export default function SearchableSelect({
  id,
  label,
  value,
  options,
  onChange,
  placeholder = 'Digite para pesquisar',
  disabled = false,
  required = false,
}: SearchableSelectProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);
  const filtered = useMemo(() => {
    const search = normalize(query.trim());
    if (!search) return options.slice(0, 100);
    return options.filter((option) => normalize(option.label).includes(search)).slice(0, 100);
  }, [options, query]);

  return (
    <div className="searchable-select form-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={`${id}-options`}
        autoComplete="off"
        value={open ? query : selected?.label ?? ''}
        placeholder={placeholder}
        disabled={disabled}
        required={required && !value}
        onFocus={() => {
          setQuery('');
          setOpen(true);
        }}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          if (value) onChange('');
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false);
        }}
      />
      {open && !disabled && (
        <div id={`${id}-options`} className="searchable-options" role="listbox">
          {filtered.length === 0 ? (
            <div className="searchable-empty">Nenhum resultado encontrado.</div>
          ) : (
            filtered.map((option) => (
              <button
                type="button"
                key={option.value}
                role="option"
                aria-selected={value === option.value}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(option.value);
                  setQuery(option.label);
                  setOpen(false);
                }}
              >
                {option.label}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
