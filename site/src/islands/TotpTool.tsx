import { useEffect, useState } from 'react';
import { Button } from '@chirag127/oriz-shell/ui/button';
import { Input } from '@chirag127/oriz-shell/ui/input';
import { Label } from '@chirag127/oriz-shell/ui/label';
import { NativeSelect, NativeSelectOption } from '@chirag127/oriz-shell/ui/native-select';
import { generateSecret, parseOtpAuth, secondsRemaining, totp, type TotpAlgo } from '~/lib/totp';
import CopyButton from './CopyButton';

export default function TotpTool() {
  const [input, setInput] = useState('');
  const [period, setPeriod] = useState(30);
  const [digits, setDigits] = useState(6);
  const [algo, setAlgo] = useState<TotpAlgo>('SHA-1');
  const [code, setCode] = useState('');
  const [left, setLeft] = useState(30);
  const [error, setError] = useState('');

  function onInput(v: string) {
    setInput(v);
    const parsed = parseOtpAuth(v);
    if (parsed) {
      if (parsed.period) setPeriod(parsed.period);
      if (parsed.digits) setDigits(parsed.digits);
      if (parsed.algo) setAlgo(parsed.algo);
    }
  }

  useEffect(() => {
    let live = true;
    const secret = parseOtpAuth(input)?.secret ?? input;
    async function tick() {
      setLeft(secondsRemaining(Date.now(), period));
      if (!secret.trim()) {
        setCode('');
        setError('');
        return;
      }
      try {
        const c = await totp(secret, { period, digits, algo });
        if (live) {
          setCode(c);
          setError('');
        }
      } catch (e) {
        if (live) {
          setCode('');
          setError((e as Error).message);
        }
      }
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [input, period, digits, algo]);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="totp-secret">Base32 secret or otpauth link</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="totp-secret"
            className="min-w-0 flex-1"
            value={input}
            autoComplete="off"
            spellCheck={false}
            onChange={e => onInput(e.target.value)}
            placeholder="JBSWY3DPEHPK3PXP"
          />
          <Button type="button" variant="outline" onClick={() => onInput(generateSecret())}>
            New secret
          </Button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="totp-digits">Digits</Label>
          <NativeSelect id="totp-digits" value={digits} onChange={e => setDigits(Number(e.target.value))}>
            {[6, 7, 8].map(d => (
              <NativeSelectOption key={d} value={d}>
                {d}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1">
          <Label htmlFor="totp-period">Period (seconds)</Label>
          <NativeSelect id="totp-period" value={period} onChange={e => setPeriod(Number(e.target.value))}>
            {[15, 30, 60].map(d => (
              <NativeSelectOption key={d} value={d}>
                {d}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1">
          <Label htmlFor="totp-algo">Algorithm</Label>
          <NativeSelect id="totp-algo" value={algo} onChange={e => setAlgo(e.target.value as TotpAlgo)}>
            {(['SHA-1', 'SHA-256', 'SHA-512'] as const).map(a => (
              <NativeSelectOption key={a} value={a}>
                {a}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div aria-live="off" className="flex flex-wrap items-center gap-4">
        <output className="min-w-0 break-words font-mono text-3xl tabular-nums tracking-wider sm:text-4xl sm:tracking-widest" data-testid="totp-code">
          {code ? `${code.slice(0, Math.ceil(code.length / 2))} ${code.slice(Math.ceil(code.length / 2))}` : '------'}
        </output>
        <CopyButton text={code} />
        {code && <span className="text-sm text-muted-foreground">{left}s left</span>}
      </div>
    </div>
  );
}
