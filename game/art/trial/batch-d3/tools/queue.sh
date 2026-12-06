#!/bin/zsh
# usage: queue.sh <jobfile>   lines: job|H|promptfile|seeds|img1 img2 img3
# Runs jobs strictly one after another (single GPU job at a time). Writes raw/<job>/DONE when each finishes.
D3=/Users/tuandang/Workspace/personal/cuu-vuc/game/art/trial/batch-d3
cd $D3
while IFS='|' read -r job H pf seeds imgs W; do
  [[ -z "$job" || "$job" == \#* ]] && continue
  W=${W:-1200} H=$H $D3/tools/gen.sh $job $pf 4 "$seeds" ${=imgs} && touch $D3/raw/$job/DONE || { echo "FAIL $job"; touch $D3/raw/$job/FAILED; }
  echo "finished $job"
done < $1
echo QUEUE_DONE
