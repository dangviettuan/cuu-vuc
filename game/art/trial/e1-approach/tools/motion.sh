#!/bin/zsh
# Deterministic camera-pan evidence from the joined world strip (approach | true E1-RT): camera scrollX 0 -> 300, 1 logical px per frame, 60 fps.
# usage: motion.sh <world-0-980.3x.png> <outdir> <tag>
w=$1; od=$2; tag=$3
ffmpeg -loglevel error -y -loop 1 -i $w -vf "crop=1440:810:'min(3*n,900)':0,scale=480:270:flags=area,format=yuv420p" -frames:v 301 -r 60 -c:v libx264 -crf 12 $od/$tag.pan.1x.mp4
ffmpeg -loglevel error -y -loop 1 -i $w -vf "crop=1440:810:'min(3*n,900)':0,format=yuv420p" -frames:v 301 -r 60 -c:v libx264 -crf 16 $od/$tag.pan.3x.mp4
