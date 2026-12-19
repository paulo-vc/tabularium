import { useId, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';

/** Campo de um nome: Enter salva, Esc desiste, sair do campo salva o que foi escrito. */
export function NameInput({
  label,
  initial = '',
  maxLength,
  suggestions = [],
  keepOpen = false,
  onSave,
  onClose,
}: {
  label: string;
  initial?: string;
  maxLength: number;
  suggestions?: readonly string[];
  /** Depois do Enter, continua aberto para o próximo. */
  keepOpen?: boolean;
  onSave: (name: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const list = useId();
  const [name, setName] = useState(initial);
  const saving = useRef(false);
  const save = async (stay: boolean) => {
    // Enter e a saída do campo podem vir juntos: vale um só.
    if (saving.current) return;
    const value = name.trim();
    if (!value || value === initial) {
      onClose();
      return;
    }
    saving.current = true;
    const saved = await onSave(value);
    saving.current = false;
    if (!saved) return;
    if (stay) setName('');
    else onClose();
  };
  return (
    <>
      <Input
        autoFocus
        aria-label={label}
        placeholder={label}
        value={name}
        maxLength={maxLength}
        list={suggestions.length > 0 ? list : undefined}
        onChange={(event) => setName(event.target.value)}
        onBlur={() => void save(false)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') void save(keepOpen);
          if (event.key === 'Escape') onClose();
        }}
      />
      {suggestions.length > 0 && (
        <datalist id={list}>
          {suggestions.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      )}
    </>
  );
}
