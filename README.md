# Agent Review Supervisor

Praktický projekt demonstrující orchestraci kódovacích agentů přes SDK. CLI spustí nezávislý review přes Codex a Claude, lokální supervisor sloučí duplicitní nálezy a podle prahu závažnosti může podmíněně spustit opravný loop.

## Co projekt ukazuje

- Multi-agent supervisor: Codex a Claude pracují jako nezávislí revieweři, supervisor slučuje výsledky.
- Paralelní workflow: review běží přes `Promise.all` současně.
- Conditional workflow: oprava se spustí jen při nálezech nad zvoleným prahem.
- Loop workflow: po opravě se review opakuje až do vyčerpání `--max-fix-iterations` nebo do odstranění nálezů nad prahem.
- Praktické použití: audit/review libovolného lokálního repozitáře s Markdown reportem.

## Použité SDK

- `@openai/codex-sdk`: `Codex -> startThread() -> thread.run(prompt)`
- `@anthropic-ai/claude-agent-sdk`: `query({ prompt, options })`

SDK adaptéry jsou v `src/agents/codexAgent.ts` a `src/agents/claudeAgent.ts`. Orchestrace je v `src/orchestrator.ts`.

## Instalace

```bash
npm install
```

Pro reálné spuštění nastav přístup k oběma agentům podle jejich dokumentace. Typicky:

```bash
set OPENAI_API_KEY=sk-...
set ANTHROPIC_API_KEY=sk-ant-...
```

Na PowerShellu lze použít:

```powershell
$env:OPENAI_API_KEY="sk-..."
$env:ANTHROPIC_API_KEY="sk-ant-..."
```

## Rychlá ukázka bez API

Mock režim ověří orchestrace bez externích volání:

```bash
npm run dev -- -- --mock --target . --out reports/mock-review.md
```

## Reálné review

```bash
npm run dev -- -- --target C:\path\to\repo --out reports/review.md
```

S podmíněným opravným loopem:

```bash
npm run dev -- -- --target C:\path\to\repo --fix --fix-agent codex --threshold high --max-fix-iterations 1
```

## CLI volby

```text
--target <path>              Repozitář k review
--out <file>                 Cesta k Markdown reportu
--focus <text>               Zaměření review
--fix                        Zapne podmíněný fix loop
--fix-agent <codex|claude>   Agent použitý na opravy
--threshold <severity>       critical, high, medium, low, info
--max-fix-iterations <n>     Maximální počet oprav
--mock                       Spustí lokální mock agenty
```

## Výstup

Report obsahuje:

- přehled iterací,
- počet nálezů od každého agenta,
- sloučené nálezy se zdrojovými agenty,
- případný souhrn opravného kroku.

## Vývoj

```bash
npm test
npm run build
```

## Bezpečnostní poznámka

Bez `--fix` agenti dostávají read-only review prompt. U Claude adaptéru jsou pro review povolené jen čtecí nástroje. Režim `--fix` povolí editační nástroje a může měnit cílový repozitář.
