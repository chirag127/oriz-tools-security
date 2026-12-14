import { useState } from 'react';
import { Button } from '@chirag127/oriz-shell/ui/button';
import { Input } from '@chirag127/oriz-shell/ui/input';
import { Label } from '@chirag127/oriz-shell/ui/label';
import { Textarea } from '@chirag127/oriz-shell/ui/textarea';
import { decryptBytes, decryptText, encryptBytes, encryptText } from '~/lib/encrypt';
import CopyButton from './CopyButton';

function download(bytes: Uint8Array, name: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart]));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function EncryptTool() {
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [out, setOut] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(mode: 'encrypt' | 'decrypt') {
    setBusy(true);
    setError('');
    setOut('');
    try {
      if (file) {
        const data = new Uint8Array(await file.arrayBuffer());
        if (mode === 'encrypt') {
          download(await encryptBytes(data, password), `${file.name}.orz`);
        } else {
          download(await decryptBytes(data, password), file.name.replace(/\.orz$/i, '') || 'decrypted');
        }
        setOut(mode === 'encrypt' ? 'File encrypted. The download started.' : 'File decrypted. The download started.');
      } else {
        setOut(mode === 'encrypt' ? await encryptText(text, password) : await decryptText(text.trim(), password));
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="enc-text">Text (plain text to lock, or an encrypted string to unlock)</Label>
        <Textarea
          id="enc-text"
          rows={5}
          value={text}
          disabled={Boolean(file)}
          onChange={e => setText(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="enc-file">Or a file</Label>
        <Input id="enc-file" type="file" onChange={e => setFile(e.target.files?.[0] ?? null)} />
        {file && (
          <button type="button" className="text-sm underline" onClick={() => setFile(null)}>
            Clear file ({file.name})
          </button>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="enc-pass">Password</Label>
        <Input
          id="enc-pass"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={busy || !password || (!text && !file)} onClick={() => run('encrypt')}>
          Encrypt
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={busy || !password || (!text && !file)}
          onClick={() => run('decrypt')}
        >
          Decrypt
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {out && (
        <div className="space-y-2">
          <Label htmlFor="enc-out">Result</Label>
          <Textarea id="enc-out" readOnly rows={5} value={out} data-testid="encrypt-output" />
          <CopyButton text={out} />
        </div>
      )}
    </div>
  );
}
