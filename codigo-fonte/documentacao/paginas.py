import json,subprocess,re,sys
pdf=sys.argv[1]; n=int(re.search(r'Pages:\s+(\d+)',subprocess.run(['pdfinfo',pdf],capture_output=True,text=True).stdout).group(1))
pages=[subprocess.run(['pdftotext','-f',str(i),'-l',str(i),'-layout',pdf,'-'],capture_output=True,text=True).stdout for i in range(1,n+1)]
norm=lambda s: re.sub(r'\s+',' ',s)
e=json.load(open('estrutura.json')); out={}
first=None
for i,p in enumerate(pages):
    if re.search(r'^\s*1 INTRODUÇÃO\s*$',p,re.M): first=i
out['__pre']=first-1  # pdf página 2 (folha de rosto) = 1
for lv,num,t in e['heads']:
    lab=norm(f"{num} {t.upper() if lv<3 else t}")
    for i in range(first,n):
        if lab in norm(pages[i]): out[num]=i; break
for num,t in e['tabs']:
    for i in range(first,n):
        if f"Tabela {num} –" in pages[i]: out['T'+str(num)]=i; break
for i in range(n-1,first,-1):
    if re.search(r'^\s*REFERÊNCIAS\s*$',pages[i],re.M): out['REF']=i; break
for i in range(first,n):
    if 'APÊNDICE A –' in pages[i] and i>out.get('REF',0): out['APA']=i; break
for i in range(first,n):
    if 'APÊNDICE B –' in pages[i] and i>out.get('APA',0): out['APB']=i; break
json.dump(out,open('paginas.json','w')); print(out, n)
