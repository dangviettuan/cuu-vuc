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
repo_root="$PWD"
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
# A separate Codex home keeps the lead's large tool/skill catalog out of local requests.
if [[ -n "${LOCAL_WORKER_CODEX_HOME:-}" ]]; then
  worker_home="$LOCAL_WORKER_CODEX_HOME"
elif [[ -d "$repo_root/codex-local-worker" ]]; then
  worker_home="$repo_root/codex-local-worker"
elif [[ -d "$repo_root/.codex-local-worker" ]]; then
  worker_home="$repo_root/.codex-local-worker"
else
  worker_home="$HOME/.codex-local-worker"
fi
worker_home="$(realpath -m -- "$worker_home")"
lead_home="$(realpath -m -- "${CODEX_HOME:-$HOME/.codex}")"
if [[ "$worker_home" == "$lead_home" ]]; then
  echo "Worker CODEX_HOME must differ from the lead's home." >&2
  exit 65
fi
if [[ "$worker_home" == "$repo_root" || "$worker_home" == "$repo_root/"* ]]; then
  if ! git check-ignore -q -- "$worker_home/"; then
    echo "Worker CODEX_HOME inside the repository must be Git-ignored." >&2
    exit 65
  fi
fi
mkdir -p -- "$worker_home"
context="${LOCAL_WORKER_CONTEXT:-16384}"
[[ "$context" =~ ^[1-9][0-9]*$ ]] || { echo "Invalid LOCAL_WORKER_CONTEXT" >&2; exit 64; }
export CODEX_HOME="$worker_home"
export CODEX_OSS_BASE_URL="http://127.0.0.1:11434/v1"
export CUU_VUC_LOCAL_WORKER=1
printf 'Local worker: %s | context: %s | isolated home: %s\n' "$model" "$context" "$CODEX_HOME" >&2
printf -v prompt 'LOCAL WORKER MODE. Do not delegate or change providers. Do not commit, push, merge, change branches, or access secrets. Follow the repository AGENTS.md and the assigned file scope. Return a compact report (at most 200 words): changed paths, checks and pass/fail, blockers, and recommended next step. Do not reproduce logs, source files or large diffs.\n\nTASK:\n%s' "$task"
# Keep verbose tool transcripts on disk, not in the hosted lead's context.
report_bytes="${LOCAL_WORKER_REPORT_BYTES:-6000}"
[[ "$report_bytes" =~ ^[1-9][0-9]*$ ]] || { echo "Invalid LOCAL_WORKER_REPORT_BYTES" >&2; exit 64; }
log_dir="$(mktemp -d "$worker_home/dispatch.XXXXXX")"
echo "Worker running; local trace: $log_dir/trace.log" >&2
status=0
if timeout --kill-after=30s "${LOCAL_WORKER_TIMEOUT:-25m}" \
  codex exec --oss --local-provider ollama -m "$model" \
  --sandbox "$sandbox" -c 'approval_policy="never"' \
  -c 'model_reasoning_effort="low"' \
  -c "model_context_window=$context" \
  -c 'web_search="disabled"' "$prompt" >"$log_dir/report.txt" 2>"$log_dir/trace.log"; then
  status=0
else
  status=$?
fi
echo "Local worker exit: $status"
echo "Local logs: $log_dir (inspect only relevant excerpts if needed)"
head -c "$report_bytes" "$log_dir/report.txt"
printf '\n'
if [[ "$(wc -c < "$log_dir/report.txt")" -gt "$report_bytes" ]]; then
  echo "[Report truncated; full report on disk.]"
fi
if [[ "$status" -ne 0 ]]; then
  echo "Error tail:"
  tail -c 2000 "$log_dir/trace.log"
  printf '\n'
fi
exit "$status"
