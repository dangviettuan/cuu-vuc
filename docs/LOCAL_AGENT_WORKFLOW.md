# Local workers on Windows + WSL2

Goal: keep Codex signed in with ChatGPT as the lead, and use Ollama models as independent local coding workers. This is not a Claude subscription replacement for all tasks: heavy reasoning and acceptance remain with Codex.

## Setup
1. Install current Ollama for Windows and current Codex CLI inside WSL. Update Intel Arc graphics driver. On Windows, quit Ollama from the tray before running a new server.
2. In PowerShell:
```powershell
$env:OLLAMA_VULKAN = "1"
$env:OLLAMA_IGPU_ENABLE = "1"
$env:OLLAMA_NUM_PARALLEL = "1"
$env:OLLAMA_CONTEXT_LENGTH = "16384"
ollama serve
```
Open another PowerShell and pull `gpt-oss:20b` and/or `mimo-v2.6`. Later try `qwen3-coder:30b` or `qwen3.8:27b` when memory allows. Use `ollama ps` to verify where inference runs and the loaded context. Set context conservatively and increase only after measuring. Do not expose unauthenticated Ollama to the internet.
3. In WSL: `curl -fsS http://127.0.0.1:11434/api/tags`. If loopback fails, use WSL mirrored networking (supported Windows 11/WSL versions) or run both clients natively on Windows; do not disable security protections just to connect. After changing WSL configuration, restart WSL when safe. Never use a cloud-tag model.
4. Use an isolated Codex home. Keep it free of lead MCP, skills, and hosted credentials. A folder named `codex-local-worker/` or `.codex-local-worker/` in the repo is Git-ignored. Alternatively use `~/.codex-local-worker`; to reuse a home from another worktree, export `LOCAL_WORKER_CODEX_HOME` with its absolute path before starting the lead. From a clean project worktree, smoke test in WSL:
```bash
LOCAL_WORKER_SANDBOX=read-only bash tools/local-worker.sh gpt-oss:20b "Read README.md and tell me the game engine. Do not edit."
```
If this fails, check Codex/Ollama CLI versions, local model availability, endpoint access and model API/tool compatibility. The runner points explicitly to the local Ollama Responses API, uses 16K context, low reasoning and disabled web search. Set LOCAL_WORKER_CONTEXT only if Ollama is configured with sufficient context. If the request unexpectedly contains many tokens, check that the isolated home does not inherit lead MCP or skills. The OSS flag is supported, but each model's tool behavior must be validated on the installed versions. An alternative worker harness is OpenCode with a discovered Ollama model (e.g. `opencode run --model ollama/mimo-v2.6 "Read README.md and report the game engine"`); before using it for edits, isolate the workspace and configure tool permissions, avoiding blanket auto-approval.

## Lead workflow
Start ordinary `codex` in the repository (without --oss) and ask it to follow AGENTS.md. It calls the script via its shell. Local loopback or nested execution may require an ordinary approval in the parent sandbox; never use --yolo to bypass this. If the lead is hosted-only, it cannot see the laptop's localhost; use the local CLI.

Use an isolated clean worktree with dependencies installed, or a clean dedicated task branch. One task at a time. Example:
```bash
LOCAL_WORKER_SANDBOX=read-only bash tools/local-worker.sh gpt-oss:20b 'Goal: identify the existing playtest entrypoints and propose one bounded test task. Allowed changes: none. Read README.md and game/playtest only. Return observations and exact paths.'
```
For a pure read-only worker use `LOCAL_WORKER_SANDBOX=read-only` before invoking the script. For an edit task specify the permitted files, acceptance checks, and no unrelated changes. The runner times out after 25m by default and prohibits concurrent local runs through a lock. It does not commit or merge, nor verify that the model followed its instructions; the lead must inspect the actual diff and test results.

Suggested route:
- gpt-oss:20b: initial Codex OSS compatibility smoke test; debugging, bounded reasoning.
- mimo-v2.6: lightweight routine code, tests, repo exploration; validate tool calling.
- qwen3-coder:30b: heavier implementation, only with adequate memory and proven compatibility.
- qwen3.8:27b: slower deeper local review, when needed.
- Codex hosted model: decisions, canon, visual/product direction, complex integration and final acceptance.

## Sources of truth
Read docs/PROJECT_STATUS.md and current branch history before assigning tasks. Main at this bootstrap has v0.9; other branches may have newer art work. Do not revert or discard it. Candidate work after sync: reproduce reported playtest regressions, add a narrowly scoped automated combat test, validate atlas frame names, or inventory missing production art against accepted references. No new chapter without checking the current roadmap.

Official documentation:
- https://learn.chatgpt.com/docs/cli/reference
- https://learn.chatgpt.com/docs/non-interactive-mode
- https://learn.chatgpt.com/docs/agent-configuration/subagents
- https://docs.ollama.com/gpu
- https://docs.ollama.com/context-length

## Quota-aware mode
The hosted lead still consumes subscription quota for planning, tool results, reasoning and review. Use GPT-6 Luna (low/medium, standard speed) for routine dispatch; escalate to Sol for targeted reviews. Run one scoped milestone per session. Worker stdout is capped at 6,000 bytes by default (LOCAL_WORKER_REPORT_BYTES); full report and stderr trace are in the ignored isolated Codex home. The wrapper preserves the worker exit code and prints a short error tail on failure. Do not automatically read full transcripts, screenshots, or large diffs into hosted context. For offline work without the hosted lead, invoke the runner directly from a clean dedicated task branch, then review after reset.
