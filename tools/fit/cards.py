# Liest die Kartendateien nur als Text (kein Ausführen): Name, Typ, HP, Attacken EN/DE
import re,os,json,sys
base=os.environ.get('FIT_DATA','data'); root=base+'/tcg/data'; out=[]; skip=0
STR=r'"((?:[^"\\]|\\.)*)"'
def block(s,key,o,c):
    m=re.search(r'\n\t'+key+r'\s*:\s*'+re.escape(o),s)
    if not m: return ''
    i=m.end()-1; d=0; q=None
    for j in range(i,len(s)):
        ch=s[j]
        if q:
            if ch=='\\': continue
            if ch==q and s[j-1]!='\\': q=None
        elif ch in '"`': q=ch
        elif ch==o: d+=1
        elif ch==c:
            d-=1
            if d==0: return s[i:j+1]
    return ''
def lang(b,l):
    m=re.search(r'\b'+l+r'\s*:\s*'+STR,b) or re.search(r'\b'+l+r"\s*:\s*'((?:[^'\\]|\\.)*)'",b); return m.group(1) if m else ''
for dp,_,fs in os.walk(root):
    for f in fs:
        if not f.endswith('.ts'): continue
        s=open(os.path.join(dp,f),encoding='utf8').read()
        if not re.search(r'category\s*:\s*["\']Pokemon["\']',s): skip+=1; continue
        nb=block(s,'name','{','}'); en=lang(nb,'en')
        if not en: skip+=1; continue
        ty=re.findall(r'["\'](\w+)["\']',block(s,'types','[',']')); ab=block(s,'attacks','[',']'); at=[]
        for m in re.finditer(r'\bname\s*:\s*\{(.*?)\}',ab,re.S):
            seg=ab[m.end():]; nx=re.search(r'\bname\s*:\s*\{',seg); seg=seg[:nx.start()] if nx else seg
            d=re.search(r'\bdamage\s*:\s*["\']?(\d+)',seg); at.append((int(d.group(1)) if d else 0,lang(m.group(1),'en'),lang(m.group(1),'de')))
        at.sort(key=lambda a:-a[0]); hp=re.search(r'\n\thp\s*:\s*(\d+)',s); r=re.search(r'\n\tretreat\s*:\s*(\d+)',s); dx=re.search(r'dexId\s*:\s*\[\s*(\d+)',s)
        out.append(dict(p=os.path.relpath(os.path.join(dp,f),root)[:-3],n=en,de=lang(nb,'de'),ty=ty[0] if ty else 'Colorless',dex=int(dx.group(1)) if dx else 0,hp=int(hp.group(1)) if hp else 0,dmg=at[0][0] if at else 0,at=[[a[1],a[2]] for a in at],r=int(r.group(1)) if r else 1))
json.dump(out,open(base+'/cards.json','w'),ensure_ascii=False); print(len(out),'Karten,',skip,'andere;','ohne Attacke',sum(not c['at'] for c in out),'ohne dex',sum(not c['dex'] for c in out))
