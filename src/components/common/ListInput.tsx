import { useState, type KeyboardEvent } from 'react';
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface ListInputProps {
  id?: string;
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  maxItems?: number;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

/** Editable list of short strings (features, benefits, tags). */
export function ListInput({ id, value, onChange, placeholder = 'Add an item', maxItems = 20, ...aria }: ListInputProps) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const item = draft.trim();
    if (!item || value.includes(item) || value.length >= maxItems) return;
    onChange([...value, item]);
    setDraft('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      add();
    }
  };

  const move = (index: number, delta: number) => {
    const next = [...value];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item!);
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown} placeholder={placeholder} {...aria} />
        <Button type="button" variant="outline" onClick={add} disabled={!draft.trim() || value.length >= maxItems}>
          <Plus /> Add
        </Button>
      </div>
      {value.length > 0 && (
        <ul className="divide-y rounded-md border">
          {value.map((item, index) => (
            <li key={`${item}-${index}`} className="flex items-center gap-2 px-3 py-1.5 text-sm">
              <span className="flex-1">{item}</span>
              <Button type="button" variant="ghost" size="icon-sm" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move "${item}" up`}>
                <ArrowUp />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={index === value.length - 1}
                onClick={() => move(index, 1)}
                aria-label={`Move "${item}" down`}
              >
                <ArrowDown />
              </Button>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => onChange(value.filter((_, i) => i !== index))} aria-label={`Remove "${item}"`}>
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
