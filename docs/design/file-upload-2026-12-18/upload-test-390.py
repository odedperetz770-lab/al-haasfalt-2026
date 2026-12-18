import sys,os,json,re
from playwright.sync_api import sync_playwright
PAGES="""/services/driver-shield/ /documents/proofreading/ /documents/agreements/lease/ /documents/agreements/mou/ /documents/agreements/nda/ /services/deal-cancellation/ /services/deposit-recovery/ /services/worsened-terms/ /services/employer-claim/ /services/statement-of-defense/ /services/match-employer/ /services/match-candidate/ /goready/ /services/goready/ /ar/goready/ /services/small-claim-filing/ /ar/services/small-claim-filing/ /services/legal-tech/ /services/legal-tech/goready/ /goready/secure-upload/ /templates/b2b-field-agent-agreement/ /templates/b2b-freelance-sales-agreement/ /templates/b2b-sales-nda-agreement/ /templates/final-settlement-request/ /templates/memorandum-apartment/ /templates/memorandum-car/ /templates/memorandum-of-understanding/ /templates/pay-documents-request/ /templates/residential-lease-agreement/ /templates/resignation-letter/ /templates/work-conditions-notice/ /services/before-you-sign/ /services/cv/ /services/cv-custom/ /services/executive-resume/ /tools/ats-check/ /tools/new-client/ /services/evidence-transcript/""".split()
S="/tmp/up/samples/"
def pick(accept):
    a=(accept or "").lower()
    if 'pdf' in a: return S+"resume-test.pdf"
    if 'jpg' in a or 'jpeg' in a or 'image' in a or 'png' in a: return S+"photo-test.jpg"
    if 'docx' in a or 'doc' in a: return S+"document-test.docx"
    if 'mp3' in a or 'audio' in a: return S+"recording-test.mp3"
    return S+"notes-test.txt"
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
UNHIDE="""(el)=>{let n=el;while(n&&n!==document.body){if(n.hidden)n.hidden=false;n.classList&&n.classList.remove('hidden');if(n.tagName==='DETAILS')n.open=true;if(n.style&&n.style.display==='none'&&!n.matches('[id$="-badge"],#ats-file-name,#cvp-file-name'))n.style.display='';n=n.parentElement}}"""
OVER=r"""()=>{const fixed=[...document.querySelectorAll('body *')].filter(e=>{const s=getComputedStyle(e);if(s.position!=='fixed')return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.width<300&&r.height<300&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0});
 const ts=[...document.querySelectorAll('h1,h2,h3,h4,p,span,div,strong')].filter(e=>{const t=(e.innerText||'').trim();return t.length<140&&e.children.length<4&&(/^H[1-4]$/.test(e.tagName)||/שלב\s*\d+\s*מתוך\s*\d+/.test(t))});
 const hits=[];for(const f of fixed){const a=f.getBoundingClientRect();for(const t of ts){if(f.contains(t)||t.contains(f))continue;const b=t.getBoundingClientRect();const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(ox>6&&oy>6)hits.push(((f.getAttribute('aria-label')||f.id||f.className+'').slice(0,30))+' -> '+(t.innerText||'').trim().slice(0,40))}}return hits}"""
res={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome")
    for tag,port in (("before",8811),("after",8813)):
        ctx=b.new_context(viewport={"width":390,"height":844},has_touch=True,is_mobile=True,device_scale_factor=2)
        ctx.add_init_script("try{localStorage.setItem('al-haasfalt-cookie-consent','essential')}catch(e){}")
        pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e: errs.append(str(e)[:120]))
        for path in PAGES:
            slug=path.strip('/').replace('/','_') or 'home'
            r=res.setdefault(path,{})
            errs.clear()
            try: pg.goto(f"http://localhost:{port}{path}",wait_until="networkidle",timeout=45000)
            except Exception as e: r[tag]={"err":"load "+str(e)[:80]}; continue
            pg.wait_for_timeout(400)
            ins=pg.locator('input[type=file]:not([capture])')
            n=ins.count(); fields=[]
            first=None
            for i in range(n):
                inp=ins.nth(i); acc=inp.get_attribute("accept"); iid=inp.get_attribute("id") or inp.get_attribute("name") or f"#{i}"
                if first is None: first=inp
                f={"id":iid}
                if tag=="after":
                    pg.evaluate(UNHIDE, inp.element_handle())
                    fn=pick(acc); name=os.path.basename(fn)
                    try:
                        inp.set_input_files(fn); pg.wait_for_timeout(500)
                        info=pg.evaluate("""(el)=>{const w=el.closest('.fup-drop');if(!w)return {wrap:false};const t=w.querySelector('.fup-drop-title');const btn=w.querySelector('.fup-replace');
                          let sib=w.parentElement, priv=false; for(let k=0;k<5&&sib;k++){ if(sib.querySelector('.fup-privacy')){priv=true;break} sib=sib.parentElement }
                          return {wrap:true,shared:w.hasAttribute('data-fu'),title:t?t.textContent.trim():'',btn:btn&&!btn.hidden?btn.textContent.trim():'',priv}}""", inp.element_handle())
                        f.update(info); f["file"]=name; f["nameShown"]=name in info.get("title","") and "✓" in info.get("title","")
                    except Exception as e: f["err"]=str(e)[:100]
                fields.append(f)
            # screenshot of first field area
            shot=f"{OUT}/{slug}-{tag}-390.jpg"
            try:
                if first:
                    pg.evaluate(UNHIDE, first.element_handle())
                    box=first.evaluate("e=>{const c=e.closest('.fup-drop')||e.closest('label')||e.parentElement;const s=(c.closest('section,fieldset,form')||c.parentElement.parentElement||c);s.scrollIntoView({block:'center'});return 1}")
                    pg.wait_for_timeout(300)
                pg.screenshot(path=shot,quality=70,type="jpeg")
            except Exception as e: pass
            ov=[]
            if tag=="after":
                pg.evaluate("window.scrollTo(0,0)")
                H=pg.evaluate("document.documentElement.scrollHeight")
                for y in range(0,min(H,20000),600):
                    pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(60); ov+=pg.evaluate(OVER)
            r[tag]={"fields":fields,"errors":list(dict.fromkeys(errs))[:3],"overlap":sorted(set(ov))[:5],"shot":shot}
            print(tag,path,n,"fields", "| ok" if tag=="before" else "| names "+str(sum(1 for f in fields if f.get('nameShown')))+"/"+str(len(fields)), "| overlap",len(set(ov)), "| errs",len(errs),flush=True)
        ctx.close()
    b.close()
json.dump(res,open(f"{OUT}/upload-test-390.json","w"),ensure_ascii=False,indent=1)
