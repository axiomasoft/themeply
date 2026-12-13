import { spawnSync } from 'node:child_process'

export function runCommand(
  cwd: string,
  command: string,
  args: string[],
  env: Record<string, string> = {},
  timeoutMs = 120_000,
): { ok: boolean; output: string } {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: timeoutMs,
  })
  const stdout = result.stdout ?? ''
  const stderr = result.stderr ?? ''
  const errNote = result.error
    ? `\n[process error (${command} ${args.join(' ')}): ${result.error.message}]`
    : ''
  const signalNote = result.signal
    ? `\n[terminated by signal ${result.signal} after ${timeoutMs}ms]`
    : ''
  const output = `${stdout}${stderr}${errNote}${signalNote}`
  return { ok: result.status === 0 && !result.error && !result.signal, output }
}
