from PIL import Image,ImageDraw
g=Image.new('RGBA',(1152,1152),(0,0,0,0));d=ImageDraw.Draw(g)
d.rounded_rectangle((70,110,1082,1090),150,fill='#1d2632');d.rounded_rectangle((70,110,1082,420),150,fill='#4aa8f5');d.rectangle((70,290,1082,420),fill='#4aa8f5')
for x in(330,770):d.rounded_rectangle((x,40,x+60,230),30,fill='#e4e7ea')
c=['#3a4452','#f2a33a','#3a4452','#5cc27a','#3a4452','#4aa8f5']
for i in range(6):
    x=190+(i%3)*275;y=510+(i//3)*270;d.rounded_rectangle((x,y,x+215,y+205),45,fill=c[i])
for n,s in(('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144)):g.resize((s,s),Image.LANCZOS).save('res/drawable-%s/icon.png'%n)
