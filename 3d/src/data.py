import json,sys
p=json.load(open(sys.argv[1],encoding='utf8'))
out=[]
for x in p['places']:
    if x['kind']=='outdoor' or not x.get('visible',True): continue
    P=x['polygon'];xs=[a[0] for a in P];ys=[a[1] for a in P]
    out.append(dict(id=x['id'],n=x['label'],c=x['category'],k=x['kind'],f=x['floor'],w=x.get('wing'),r=[min(xs),min(ys),max(xs),max(ys)],d=x.get('door'),node=x['node'],a=x.get('aliases') or []))
g={'n':{},'e':[]}
for f,v in p['graph']['floors'].items():
    for n in v['nodes']: g['n'][n['id']]=[int(f),n['x'],n['y']]
    for a,b,c in v['edges']: g['e'].append([a,b,round(c,2),''])
for v in p['graph']['vertical']: g['e'].append([v['a'],v['b'],v['cost'],v['kind']])
rows=lambda l:'[\n'+',\n'.join(json.dumps(i,ensure_ascii=False,separators=(',',':')) for i in l)+'\n]'
print('var ROOMS='+rows(out)+';\nvar GRAPH='+json.dumps(g,ensure_ascii=False,separators=(',',':'))+';\nvar KIOSK='+json.dumps(p['graph']['kiosk'],ensure_ascii=False)+';')
