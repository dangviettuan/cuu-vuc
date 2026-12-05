#!/bin/zsh
# usage: gen.sh <job> <prompt-file> <steps> "<seeds>" <img1> [img2] [img3]
# GPU mutex (lead rule, cycle 2): every generation runs inside ~/cuuvuc-imagegen/gpu.lock.
#   acquire = mkdir (retry every 20 s, give up after 90 min -> exit 4), write pid + owner into it,
#   release right after the job ends, also on failure (trap). ONE image per hold: seeds run one by one.
# Logs the verbatim command + timing per seed to raw/<job>/run.log.
D3=/Users/tuandang/Workspace/personal/cuu-vuc/game/art/trial/batch-d3
LOCK=$HOME/cuuvuc-imagegen/gpu.lock
job=$1; pf=$2; steps=$3; seeds=(${=4}); shift 4
mkdir -p $D3/raw/$job
cp $pf $D3/raw/$job/prompt.txt
HELD=0
release() { if [[ $HELD == 1 ]] && [[ "$(cat $LOCK/pid 2>/dev/null)" == "$$" ]]; then rm -rf $LOCK; fi; HELD=0; }
trap 'release' EXIT
trap 'release; exit 130' INT TERM HUP
acquire() {
  local t0=$(date +%s)
  until mkdir $LOCK 2>/dev/null; do
    if (( $(date +%s) - t0 > 5400 )); then echo "gpu.lock not acquired in 90 min (held by: $(cat $LOCK/owner 2>/dev/null) pid $(cat $LOCK/pid 2>/dev/null))" | tee -a $D3/raw/$job/run.log; return 1; fi
    sleep 20
  done
  HELD=1; echo $$ > $LOCK/pid; echo "batch-d3 $job" > $LOCK/owner
  echo "lock_wait_s: $(( $(date +%s) - t0 ))" >> $D3/raw/$job/run.log
}
for s in $seeds; do
  cmd=(~/cuuvuc-imagegen/.venv/bin/mflux-generate-flux2-edit --model flux2-klein-4b --quantize 8 --image-paths "$@" --prompt-file $D3/raw/$job/prompt.txt --width ${W:-1200} --height ${H:-816} --steps $steps --seed $s --make-conf --output $D3/raw/$job/${job}_s${steps}_${s}.png)
  acquire || exit 4
  echo "date: $(date -u +%FT%TZ)" >> $D3/raw/$job/run.log
  echo "cmd: ${cmd[*]}" >> $D3/raw/$job/run.log
  start=$(date +%s)
  "${cmd[@]}" >> $D3/raw/$job/run.log 2>&1; rc=$?
  release
  echo "seed $s rc $rc elapsed_s: $(( $(date +%s) - start ))" >> $D3/raw/$job/run.log
  [[ $rc == 0 ]] || { echo "FAILED $job seed $s rc $rc"; exit $rc; }
done
echo done $job
