import pymupdf, re, json, hashlib, os, glob, sys
SRC=sorted(glob.glob("docs/imt/imt-perguntas-condutores-*.pdf"))
OUT="data/theory/build"; os.makedirs(OUT+"/images",exist_ok=True)
OPT=re.compile(r'^\s*([a-d])\)\s*(.*)$')
questions=[]; img_seen={}; problems=[]
for path in SRC:
    grp=int(re.search(r'-(\d+)\.pdf',path).group(1))
    doc=pymupdf.open(path)
    for pno,pg in enumerate(doc):
        d=pg.get_text("dict")
        imgs=[]
        for info in pg.get_image_info(xrefs=True):
            x0,y0,x1,y1=info["bbox"]
            if x0<190 and y0>60 and (x1-x0)>80: imgs.append((y0,y1,info["xref"]))
        imgs.sort()
        raw=[]
        for bl in d["blocks"]:
            if bl["type"]!=0: continue
            if bl["bbox"][0]<190 or bl["bbox"][1]<60 or bl["bbox"][1]>780: continue
            for l in bl["lines"]:
                t=re.sub(r'\s{2,}',' ',"".join(s["text"] for s in l["spans"])).strip()
                if t: raw.append([l["bbox"][1],l["bbox"][0],l["bbox"][3],t])
        raw.sort(key=lambda r:(round(r[0]),r[1]))
        # join lines on the same row (letter marker + option text)
        rowsl=[]
        for y0,x0,y1,t in raw:
            if rowsl and abs(rowsl[-1][0]-y0)<3:
                rowsl[-1][3]+=" "+t; rowsl[-1][2]=max(rowsl[-1][2],y1)
            else: rowsl.append([y0,x0,y1,t])
        qs=[]; cur=None
        def new_q(y,text):
            q={"y0":y,"y1":y,"q":[text] if text else [],"opts":[]}; qs.append(q); return q
        for y0,x0,y1,t in rowsl:
            m=OPT.match(t)
            if m:
                if cur is None: cur=new_q(y0,"")
                if m.group(1)=="a" and cur["opts"]: cur=new_q(y0,"")
                cur["opts"].append({"key":m.group(1),"text":m.group(2).strip()}); cur["y1"]=y1
            elif x0>=214 and cur is not None and cur["opts"]:
                cur["opts"][-1]["text"]+=" "+t; cur["y1"]=y1
            else:
                if cur is None or cur["opts"]: cur=new_q(y0,t)
                else: cur["q"].append(t); cur["y1"]=y1
        for r in qs:
            q=" ".join(r["q"]).strip(); opts=r["opts"]
            if len(opts)<2 or not q:
                problems.append({"group":grp,"page":pno+1,"q":q,"opts":opts}); continue
            best=None;bo=-1e9
            for y0,y1,x in imgs:
                ov=min(y1,r["y1"])-max(y0,r["y0"])
                if ov>bo: bo,best=ov,x
            img_id=None
            if best and bo>-5:
                ex=doc.extract_image(best); data=ex["image"]; h=hashlib.sha1(data).hexdigest()[:16]
                if h not in img_seen:
                    fn=f"{h}.{ex['ext']}"; open(f"{OUT}/images/{fn}","wb").write(data); img_seen[h]=fn
                img_id=img_seen[h]
            questions.append({"group":grp,"page":pno+1,"text":q,"options":opts,"image":img_id})
    print(path.split('/')[-1], len(questions), file=sys.stderr)
# dedupe
uniq={}; 
for q in questions:
    k=hashlib.sha1((q["text"]+"|"+"|".join(o["text"] for o in q["options"])+"|"+str(q["image"])).encode()).hexdigest()[:12]
    if k in uniq: uniq[k]["sources"].append({"group":q["group"],"page":q["page"]}); continue
    uniq[k]={"id":k,"text":q["text"],"options":q["options"],"image":q["image"],"sources":[{"group":q["group"],"page":q["page"]}]}
json.dump(list(uniq.values()),open(f"{OUT}/questions_raw.json","w"),ensure_ascii=False,indent=1)
json.dump(problems,open(f"{OUT}/problems.json","w"),ensure_ascii=False,indent=1)
print("total",len(questions),"unique",len(uniq),"images",len(img_seen),"problems",len(problems))
