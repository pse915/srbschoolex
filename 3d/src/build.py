# 사용법: python3 src/build.py  →  index.html 한 파일로 합침
import os
d=os.path.dirname(os.path.abspath(__file__));R=lambda n:open(os.path.join(d,n),encoding='utf8').read()
h=R('page.html')
for k,n in(('THREE','three.min.js'),('ORBIT','OrbitControls.js'),('DATA','data.js'),('APP','app.js')): h=h.replace('/*%s*/'%k,R(n).replace('</script','<\\/script'),1)
open(os.path.join(d,'..','index.html'),'w',encoding='utf8').write(h)
