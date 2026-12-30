# @sentinel/section-sdr

The **SDR** section of Sentinel — listening to a radio: spectrum and waterfall, audio, tuning, saved frequencies,
scanning, searching and recordings. It provides the `listening` capability other sections use to tune and to save
frequencies. The radios and their decoders come from the platform's `@sentinel/radio`, as the `receivers` capability.

It registers itself with the shell in `src/section.ts` (routes, nav, sidebar,
settings, notifications, capabilities) and imports only `@sentinel/ui`,
`@sentinel/shell-api` and its own files — never another section or the shell.
The app's build makes it a Module Federation remote, which the shell loads at runtime.

```bash
npm run lint -w @sentinel/section-sdr
npm run typecheck -w @sentinel/section-sdr
npm run test:coverage -w @sentinel/section-sdr   # 100% coverage gate
```
