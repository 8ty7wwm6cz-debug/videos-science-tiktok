#!/bin/bash
# Recolle, contrôle et copie dans le dépôt les vidéos neuves. usage : neufs.sh id=asset …  (planche : travail/neuf/<id>.jpg)
cd /home/user/atelier; python3 assembler.py travail/neuf/v "$@"
f(){ v=travail/neuf/v/pote-$1.mp4; n=$(ffmpeg -vn -i $v -af silencedetect=-38dB:d=0.15 -f null - 2>&1|grep -c silence_end); ffmpeg -v error -y -skip_frame nokey -i $v -an -vf "select='isnan(prev_selected_t)+gte(t-prev_selected_t,2.9)',scale=180:-1,tile=11x2" -fps_mode vfr -frames:v 1 travail/neuf/$1.jpg; cp $v ../videos-science-tiktok/sm-$1.mp4; echo "$1 $(ffprobe -v error -select_streams v -show_entries stream=width,height:format=duration -of csv=p=0 $v|tr '\n' ' ') silences=$n"; }
export -f f; for a in "$@"; do f ${a%%=*} & done; wait
