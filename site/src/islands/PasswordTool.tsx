import { useCallback, useEffect, useState } from 'react';
import { Button } from '@chirag127/oriz-shell/ui/button';
import { Input } from '@chirag127/oriz-shell/ui/input';
import { Label } from '@chirag127/oriz-shell/ui/label';
import { entropyBits, generatePassword, poolSize, type PasswordOpts } from '~/lib/password';
import CopyButton from './CopyButton';

const FIELDS: { key: 'lower' | 'upper' | 'digits' | 'symbols' | 'noAmbiguous'; label: string }[] = [
  { key: 'lower', label: 'Lowercase a-z' },
  { key: 'upper', label: 'Uppercase A-Z' },
  { key: 'digits', label: 'Digits 0-9' },
  { key: 'symbols', label: 'Symbols !#$%' },
  { key: 'noAmbiguous', label: 'Avoid look-alike characters' },
];

export default function PasswordTool() {
  const [opts, setOpts] = useState<PasswordOpts>({
    length: 20,
    lower: true,
    upper: true,
    digits: true,
    symbols: true,
    noAmbiguous: false,
  });
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');

  const make = useCallback(() => {
    try {
      setPw(generatePassword(opts));
      setError('');
    } catch (e) {
      setPw('');
      setError((e as Error).message);
    }
  }, [opts]);

  useEffect(() => {
    make();
  }, [make]);

  const bits = entropyBits(poolSize(opts), opts.length);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <output
          aria-live="polite"
          className="min-h-10 min-w-0 flex-1 break-all rounded-md border bg-muted px-3 py-2 font-mono text-lg"
          data-testid="password-output"
        >
          {pw || error}
        </output>
        <CopyButton text={pw} />
        <Button type="button" onClick={make}>
          Generate
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="space-y-2">
        <Label htmlFor="pw-length">Length: {opts.length}</Label>
        <Input
          id="pw-length"
          type="range"
          min={4}
          max={128}
          value={opts.length}
          onChange={e => setOpts({ ...opts, length: Number(e.target.value) })}
        />
      </div>
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="mb-1 text-sm font-medium">Characters</legend>
        {FIELDS.map(f => (
          <label key={f.key} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4"
              checked={Boolean(opts[f.key])}
              onChange={e => setOpts({ ...opts, [f.key]: e.target.checked })}
            />
            {f.label}
          </label>
        ))}
      </fieldset>
      <p className="text-sm text-muted-foreground">Entropy: about {bits} bits.</p>
    </div>
  );
}
