# sheet.sh page prefix cols scale times... : contact sheet of chosen moments (4 browsers)
P=$1;O=$2;C=$3;S=$4;shift 4;rm -rf /tmp/$O;mkdir -p /tmp/$O;i=0;for k in 0 1 2 3;do eval "G$k=";done;for a in "$@";do k=$((i%4));eval "G$k=\"\$G$k $a\"";i=$((i+1));done
for k in 0 1 2 3;do eval "L=\$G$k";[ -n "$L" ]&&timeout 110 node snap.js "$P" 720 1280 0.6 /tmp/$O/r $L 2>&1|grep -v ms & done;wait;i=0;for a in "$@";do mv /tmp/$O/r$a.png /tmp/$O/$(printf %02d $i).png;i=$((i+1));done
ffmpeg -v error -y -i /tmp/$O/%02d.png -vf "scale=$S:-1,tile=${C}x$(((i+C-1)/C))" -frames:v 1 /tmp/$O.png
