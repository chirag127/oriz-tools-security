import { useEffect, useState } from 'react';
import { Input } from '@chirag127/oriz-shell/ui/input';
import { Label } from '@chirag127/oriz-shell/ui/label';
import { NativeSelect, NativeSelectOption } from '@chirag127/oriz-shell/ui/native-select';
import { Textarea } from '@chirag127/oriz-shell/ui/textarea';
import {
  digestsMatch,
  HASH_ALGOS,
  hashFile,
  hashText,
  hmac,
  type Encoding,
  type HashAlgo,
  type HmacAlgo,
} from '~/lib/hash';
import CopyButton from './CopyButton';

export default function HashTool() {
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [algo, setAlgo] = useState<HashAlgo>('SHA-256');
  const [enc, setEnc] = useState<Encoding>('hex');
  const [useHmac, setUseHmac] = useState(false);
  const [key, setKey] = useState('');
  const [out, setOut] = useState('');
  const [error, setError] = useState('');
  const [expected, setExpected] = useState('');

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        let r: string;
        if (useHmac) {
          if (algo === 'MD5') throw new Error('HMAC supports SHA-1, SHA-256, SHA-384 and SHA-512');
          r = await hmac(text, key, algo as HmacAlgo, enc);
        } else if (file) {
          r = await hashFile(file, algo, enc);
        } else {
          r = await hashText(text, algo, enc);
        }
        if (live) {
          setOut(r);
          setError('');
        }
      } catch (e) {
        if (live) {
          setOut('');
          setError((e as Error).message);
        }
      }
    })();
    return () => {
      live = false;
    };
  }, [text, file, algo, enc, useHmac, key]);

  const matchState = expected.trim() ? (digestsMatch(out, expected, enc) ? 'match' : 'differ') : 'none';

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="hash-text">Text</Label>
        <Textarea
          id="hash-text"
          rows={4}
          value={text}
          disabled={Boolean(file) && !useHmac}
          onChange={e => setText(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="hash-file">Or a file (not used with HMAC)</Label>
        <Input id="hash-file" type="file" onChange={e => setFile(e.target.files?.[0] ?? null)} />
        {file && (
          <button type="button" className="max-w-full rounded-md text-left text-sm underline underline-offset-4 [overflow-wrap:anywhere] hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" onClick={() => setFile(null)}>
            Clear file ({file.name})
          </button>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="hash-algo">Algorithm</Label>
          <NativeSelect id="hash-algo" value={algo} onChange={e => setAlgo(e.target.value as HashAlgo)}>
            {HASH_ALGOS.map(a => (
              <NativeSelectOption key={a.id} value={a.id}>
                {a.id}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1">
          <Label htmlFor="hash-enc">Output</Label>
          <NativeSelect id="hash-enc" value={enc} onChange={e => setEnc(e.target.value as Encoding)}>
            <NativeSelectOption value="hex">Hex</NativeSelectOption>
            <NativeSelectOption value="base64">Base64</NativeSelectOption>
          </NativeSelect>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4" checked={useHmac} onChange={e => setUseHmac(e.target.checked)} />
        Use HMAC with a secret key
      </label>
      {useHmac && (
        <div className="space-y-1">
          <Label htmlFor="hash-key">Secret key</Label>
          <Input id="hash-key" value={key} autoComplete="off" onChange={e => setKey(e.target.value)} />
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="hash-out">{useHmac ? 'HMAC' : algo} digest</Label>
        <div className="flex items-start gap-2">
          <output
            id="hash-out"
            aria-live="polite"
            className="min-h-10 min-w-0 flex-1 break-all rounded-md border bg-muted px-3 py-2 font-mono text-sm"
            data-testid="hash-output"
          >
            {out}
          </output>
          <CopyButton text={out} />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <p className="text-xs text-muted-foreground">{HASH_ALGOS.find(a => a.id === algo)?.note}</p>
      </div>
      <div className="space-y-1">
        <Label htmlFor="hash-expected">Compare with a checksum</Label>
        <Input
          id="hash-expected"
          value={expected}
          onChange={e => setExpected(e.target.value)}
          placeholder="Paste the expected hash"
        />
        {matchState !== 'none' && (
          <p
            role="status"
            className={matchState === 'match' ? 'text-sm font-medium' : 'text-sm font-medium text-destructive'}
          >
            {matchState === 'match' ? 'Match: the hashes are the same.' : 'No match: the hashes differ.'}
          </p>
        )}
      </div>
    </div>
  );
}
