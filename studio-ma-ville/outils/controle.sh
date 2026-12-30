#!/bin/bash
# bash outils/controle.sh video.mp4 planche.jpg : durée, images par seconde, volume, mots entendus, planche d'images
ffprobe -v error -show_entries stream=codec_name,width,height,avg_frame_rate:format=duration,size -of compact "$1"
ffmpeg -i "$1" -af volumedetect -vn -f null - 2>&1 | grep -E "mean_volume|max_volume"
ffmpeg -v error -y -i "$1" -vf "fps=1/1.5,scale=216:-1,tile=9x5" -frames:v 1 "$2"
W=$(mktemp --suffix=.wav); ffmpeg -v error -y -i "$1" -ac 1 -ar 16000 "$W"
HF_HUB_DISABLE_XET=1 ~/atelier/travail/humain/py/bin/python -c "
import sys,soundfile as s;from faster_whisper import WhisperModel
a,_=s.read(sys.argv[1],dtype='float32');g,_=WhisperModel('small',device='cpu',compute_type='int8').transcribe(a,language='fr',word_timestamps=True,condition_on_previous_text=False)
print(' '.join(f'{w.word.strip()}@{w.start:.1f}' for x in g for w in x.words))" "$W"; rm "$W"
