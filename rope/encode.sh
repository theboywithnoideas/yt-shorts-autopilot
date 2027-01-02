# encode.sh <ep> <name>: phone + 1080p from /tmp/fr_<ep>
O=/mnt/project-files/motivational; e=$1; n=$2
ffmpeg -v error -y -framerate 30 -i /tmp/fr_$e/%05d.jpg -i $e/mix.wav -filter_complex "[0]split[a][b];[b]scale=720:1280[c]" \
 -map "[a]" -map 1:a -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart -shortest /tmp/$n-v1-1080p.mp4 \
 -map "[c]" -map 1:a -c:v libx264 -preset medium -crf 23 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest /tmp/$n-v1-phone.mp4
cp /tmp/$n-v1-*.mp4 $O/; for f in /tmp/$n-v1-*.mp4; do ffprobe -v error -show_entries format=duration,size -of csv=p=0 $f; done
