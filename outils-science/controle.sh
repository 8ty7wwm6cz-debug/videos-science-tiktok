#!/bin/bash
# Contrôle des sm-<id>.mp4 : images identiques à l'original, silences, planche. usage : controle.sh sortie.png id…
cd /home/user/videos-science-tiktok; O=$1; shift; S=$(mktemp -d)
f(){ a=$(ffmpeg -v error -i pote-$1.mp4 -map 0:v -c copy -f md5 -); b=$(ffmpeg -v error -i sm-$1.mp4 -map 0:v -c copy -f md5 -); n=$(ffmpeg -vn -i sm-$1.mp4 -af silencedetect=-38dB:d=0.15 -f null - 2>&1|grep -c silence_end); [ "$a" = "$b" ] && e=images-identiques || e=DIFFERENT; ffmpeg -v error -y -skip_frame nokey -i sm-$1.mp4 -an -vf "select='isnan(prev_selected_t)+gte(t-prev_selected_t,6)',scale=130:-1,tile=8x1" -fps_mode vfr -frames:v 1 $S/$1.png; echo "$1 $e silences=$n duree=$(ffprobe -v error -show_entries format=duration -of csv=p=0 sm-$1.mp4)"; }
export -f f; export S; printf '%s\n' "$@" | xargs -P 4 -I{} bash -c 'f {}'
ffmpeg -v error -y $(for i in "$@"; do echo -i $S/$i.png; done) -filter_complex vstack=$# $O
