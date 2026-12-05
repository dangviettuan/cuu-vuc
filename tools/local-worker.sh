#!/usr/bin/env bash
# Run a bounded local Codex worker from a clean task worktree. WSL/Linux.
set -euo pipefail
if [[ "$#" -ne 2 ]]; then
  echo "Usage: bash tools/local-worker.sh MODEL 'TASK'" >&2
  exit 64
fi
model="$1"
task="$2"
case "$model" in
  gpt-oss:20b|mimo-v2.6|mimo-v2.6:9b|qwen3-coder:30b|qwen3.8:27b|devstral-small-2:24b) ;;
  *) echo "Model not in local allowlist: $model" >&2; exit 64 ;;
esac
if [[ "${CUU_VUC_LOCAL_WORKER:-0}" == 1 ]]; then
  echo "Recursive delegation is disabled" >&2
  exit 64
fi
sandbox="${LOCAL_WORKER_SANDBOX:-workspace-write}"
case "$sandbox" in
  read-only|workspace-write) ;;
  *) echo "Only read-only or workspace-write is allowed" >&2; exit 64 ;;
esac
command -v codex >/dev/null
command -v flock >/dev/null
command -v timeout >/dev/null
cd "$(git rev-parse --show-toplevel)"
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Refusing to run on a dirty worktree. Review changes or use an isolated clean worktree." >&2
  exit 65
fi
if [[ "$sandbox" == workspace-write && "$(git branch --show-current)" == main ]]; then
  echo "Refusing edits on main. Use a dedicated task branch/worktree." >&2
  exit 65
fi
exec 9>"${TMPDIR:-/tmp}/cuu-vuc-local-worker-${UID}.lock"
flock -n 9 || { echo "A local worker is already running." >&2; exit 75; }
export CUU_VUC_LOCAL_WORKER=1
printf -v prompt 'LOCAL WORKER MODE. Do not delegate or change providers. Do not commit, push, merge, change branches, or access secrets. Follow the repository AGENTS.md and the assigned file scope. Report changed paths, checks run, results and blockers.\n\nTASK:\n%s' "$task"
timeout --kill-after=30s "${LOCAL_WORKER_TIMEOUT:-25m}" \
  codex exec --oss --local-provider ollama -m "$model" \
  --sandbox "$sandbox" -c 'approval_policy="never"' "$prompt"
