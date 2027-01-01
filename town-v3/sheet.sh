#!/bin/bash
# sheet.sh start step out : 24 rendered frames as one contact sheet
a=(); for i in $(seq 0 23); do f=$(printf frames/%05d.jpg $(($1+i*$2))); [ -f $f ] && a+=($f); done
printf "file '%s'\n" "${a[@]/#/$PWD/}" > /tmp/l.txt; ffmpeg -v error -y -r 1 -f concat -safe 0 -i /tmp/l.txt -vf "scale=250:-1,tile=8x3" -frames:v 1 $3
