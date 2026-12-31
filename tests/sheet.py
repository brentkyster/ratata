import sys
from PIL import Image
fs=sys.argv[1:]; W=Image.new('RGB',(1920,540*((len(fs)+1)//2)))
for i,f in enumerate(fs): W.paste(Image.open(f'tests/shots/{f}.png').convert('RGB').resize((960,540)),((i%2)*960,(i//2)*540))
W.save('tests/shots/sheet.png')
