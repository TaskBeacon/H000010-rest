# H000010 REST

Browser implementation of the resting-state task (EC + EO).
The full session alternates EC and EO twice. Each 12 s voice prompt precedes a 180 s passive interval. The four bundled recordings are decoded before registration. Press space on the introduction after 12 s and at goodbye after 6 s. All four rest segments advance automatically. The instruction_incidental_space flag indicates an accidental space press during a timed prompt. No response is required or scored. The automatic prompt timeout is expected.

Only four trial rows appear in the reduced export. The browser records onset codes 10 and 20. The rest_offset_trigger field identifies the scheduled end code (11 or 21) as metadata. No hardware event is emitted.

## Layout

- `main.ts`: task orchestration
- `config/config.yaml`: declarative config
- `src/run_trial.ts`: trial logic
- `src/utils.ts`: sequential condition generator

## Run

From the shared psyflow-web runner directory:\xhmhc\TaskBeacon\psyflow-web`:

```powershell
npm install
npm run dev
```

Open:

```text
http://127.0.0.1:4173/?task=H000010-rest
```
