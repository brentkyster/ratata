import sys
from PIL import Image
# python3 tests/grid.py cols cellw names... : contact sheet of tests/shots
c,w=int(sys.argv[1]),int(sys.argv[2]); im=[Image.open(f'tests/shots/{n}.png').convert('RGB') for n in sys.argv[4:]]; im=[i.resize((w,i.height*w//i.width)) for i in im]; h=max(i.height for i in im)
W=Image.new('RGB',(c*w,h*((len(im)+c-1)//c)))
for k,i in enumerate(im): W.paste(i,((k%c)*w,(k//c)*h))
W.save(sys.argv[3])
