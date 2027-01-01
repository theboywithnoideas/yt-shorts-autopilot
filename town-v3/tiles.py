import sys,subprocess,json
ts=sys.argv[2:];n=len(ts);c=8
subprocess.run(['ffmpeg','-v','error','-y']+sum([['-i',f'/tmp/s_{t}.png'] for t in ts],[])+['-filter_complex',''.join(f'[{i}]scale=250:-1[a{i}];' for i in range(n))+''.join(f'[a{i}]' for i in range(n))+f'xstack=inputs={n}:fill=black:layout='+'|'.join(f'{(i%c)*250}_{(i//c)*444}' for i in range(n)),sys.argv[1]],check=True)
