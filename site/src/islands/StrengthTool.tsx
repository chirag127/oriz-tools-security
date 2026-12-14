import { useMemo, useState } from 'react';
import { Input } from '@chirag127/oriz-shell/ui/input';
import { Label } from '@chirag127/oriz-shell/ui/label';
import { Progress } from '@chirag127/oriz-shell/ui/progress';
import { estimateStrength } from '~/lib/password';

export default function StrengthTool() {
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const s = useMemo(() => estimateStrength(pw), [pw]);
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="pw-check">Password to test</Label>
        <Input
          id="pw-check"
          type={show ? 'text' : 'password'}
          autoComplete="off"
          spellCheck={false}
          value={pw}
          onChange={e => setPw(e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" checked={show} onChange={e => setShow(e.target.checked)} />
          Show password
        </label>
      </div>
      <div aria-live="polite" className="space-y-2">
        <Progress value={(s.score + (pw ? 1 : 0)) * 20} aria-label="Strength" />
        <p className="text-lg font-semibold" data-testid="strength-label">
          {pw ? s.label : 'Type a password'}
        </p>
        {pw && (
          <ul className="text-sm text-muted-foreground">
            <li>Entropy: about {s.bits} bits</li>
            <li>Average time to crack: {s.crackTime}</li>
          </ul>
        )}
        {s.warnings.length > 0 && (
          <ul className="list-disc pl-5 text-sm">
            {s.warnings.map(w => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
