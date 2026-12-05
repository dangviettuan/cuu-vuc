#!/bin/zsh
# usage: gen.sh <job> <prompt-file> <W> <H> "<seeds>" <img1> [img2] [img3]
# One mflux process per seed, each wrapped in the shared GPU mutex ~/cuuvuc-imagegen/gpu.lock (mkdir; pid inside;
# removed on exit, also on failure). Writes raw/<job>/<job>_s<seed>.png, run.log, and DONE or FAILED.
HK=/Users/tuandang/Workspace/personal/cuu-vuc/game/art/trial/hero-kiem
LOCK=~/cuuvuc-imagegen/gpu.lock
job=$1; pf=$2; W=$3; H=$4; seeds=(${=5}); shift 5
mkdir -p $HK/raw/$job; rm -f $HK/raw/$job/DONE $HK/raw/$job/FAILED
cp $pf $HK/raw/$job/prompt.txt
log=$HK/raw/$job/run.log
have_lock=0
release() { if [[ $have_lock == 1 ]]; then rm -rf $LOCK; have_lock=0; echo "lock released $(date -u +%FT%TZ)" >> $log; fi }
trap 'release; touch $HK/raw/$job/FAILED; exit 9' INT TERM HUP
trap 'release' EXIT
acquire() {
  local t0=$(date +%s)
  while ! mkdir $LOCK 2>/dev/null; do
    if (( $(date +%s) - t0 > 5400 )); then echo "gave up waiting for gpu.lock after 90 min (holder: $(cat $LOCK/pid 2>/dev/null))" >> $log; return 1; fi
    sleep 20
  done
  echo $$ > $LOCK/pid; echo "hero-kiem $job" > $LOCK/owner; have_lock=1
  echo "lock acquired $(date -u +%FT%TZ) waited_s=$(( $(date +%s) - t0 ))" >> $log
}
ok=1
for s in $seeds; do
  out=$HK/raw/$job/${job}_s${s}.png
  cmd=(~/cuuvuc-imagegen/.venv/bin/mflux-generate-flux2-edit --model flux2-klein-4b --quantize 8 --image-paths "$@" --prompt-file $HK/raw/$job/prompt.txt --width $W --height $H --steps 4 --guidance 1.0 --seed $s --make-conf --output $out)
  acquire || { ok=0; break; }
  echo "date: $(date -u +%FT%TZ)" >> $log; echo "cmd: ${cmd[*]}" >> $log
  start=$(date +%s)
  "${cmd[@]}" >> $log 2>&1; rc=$?
  echo "seed $s rc=$rc elapsed_s: $(( $(date +%s) - start ))" >> $log
  release
  [[ $rc == 0 && -f $out ]] || { ok=0; echo "seed $s FAILED" >> $log; }
done
if [[ $ok == 1 ]]; then touch $HK/raw/$job/DONE; else touch $HK/raw/$job/FAILED; fi
