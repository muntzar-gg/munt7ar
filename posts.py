"""posts.py <site folder>: gives every blog post its own page, so Google and share previews can read it.
Run it after any change to js/content.js. It reads js/content.js and blog.html (as the template) and writes:
  posts/<id>.html, the cards inside blog.html, sitemap.xml. Running it again changes nothing."""
import re,json,os,sys,datetime
from html import escape as esc
D=sys.argv[1]; URL='https://munt7ar.com/'; P=lambda *a: os.path.join(D,*a)
rd=lambda p: open(P(p),encoding='utf8').read()
def wr(p,s):
    os.makedirs(os.path.dirname(P(p)) or '.',exist_ok=True); open(P(p),'w',encoding='utf8').write(s)
S=json.loads(re.search(r'(?s)window\.SITE\s*=\s*(\{.*\})\s*;',rd('js/content.js')).group(1))
T=rd('blog.html'); posts=[p for p in S.get('files') or [] if re.fullmatch(r'[\w-]+',p.get('id') or '')]
today=datetime.date.today().isoformat()
MON=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول']
def date(s):
    m=re.fullmatch(r'(\d{4})-(\d\d)-(\d\d)',s or ''); return f'<time datetime="{s}">{int(m[3])} {MON[int(m[2])-1]} {m[1]}</time>' if m else ''
link=lambda p: re.match(r'https?:',p.get('href') or '',re.I)
kind=lambda p: p.get('type') or ('مقال' if not p.get('href') else 'رابط' if link(p) else 'ملف')
ic=lambda n: f'<svg class="ic" aria-hidden="true"><use href="#i-{n}"/></svg>'
def inline(s):
    f=lambda m: f'<a href="{m[2] or m[3]}" target="_blank" rel="noopener">{m[1] or "<bdi>"+m[3]+"</bdi>"}</a>'
    return re.sub(r'\[([^\]]+)\]\((https?://[^\s)]+)\)|(https?://[^\s<]+[^\s<.,،)])',f,esc(s))
def text(s):  # same small markup as js/blog.js: "## heading", "- item", [words](link)
    o='';li=[];p=[]
    def end():
        nonlocal o
        if li: o+='<ul>'+''.join(li)+'</ul>'
        if p: o+='<p>'+'<br>'.join(p)+'</p>'
        li.clear(); p.clear()
    for l in (s or '').splitlines():
        l=l.strip()
        if not l: end()
        elif re.match(r'#+ ',l): end(); o+='<h2>'+inline(re.sub(r'^#+ ','',l))+'</h2>'
        elif re.match(r'[-•] ',l):
            if p: end()
            li.append('<li>'+inline(l[2:])+'</li>')
        else:
            if li: end()
            p.append(inline(l))
    end(); return o
def card(p,k,pre=''):
    im=(p.get('images') or [None])[0]
    pic=f'<img src="{pre}{esc(im)}" alt="" {"loading=lazy " if k>2 else ""}decoding="async">' if im else ic('book-open' if not p.get('href') else 'link' if link(p) else 'file-text')
    return f'<li><a class="post" href="{pre}posts/{p["id"]}.html" data-id="{p["id"]}"><span class="post-pic">{pic}</span><span class="post-tx"><span class="post-m"><i>{esc(kind(p))}</i>{date(p.get("date"))}</span><b>{esc(p["title"])}</b>'+(f'<span class="post-n">{esc(p["note"])}</span>' if p.get('note') else '')+'</span></a></li>'
def desc(p):
    plain=re.sub(r'\[([^\]]+)\]\([^)]+\)',r'\1',re.split(r'\n\s*\n|\n#',(p.get('body') or '').strip())[0]).replace('\n',' ')
    t=' '.join(x for x in [p.get('note'),plain] if x) or p['title']
    return t if len(t)<=160 else t[:158].rsplit(' ',1)[0].rstrip('،.')+'…'
def sub(pat,rep,s):
    s,n=re.subn(pat,lambda m:rep,s,count=1,flags=re.S); assert n==1,'template changed: '+pat; return s
def head(s,title,ds,url,img,ld):
    t,ds=esc(title),esc(ds)
    s=sub(r'<title>.*?</title>',f'<title>{t}</title>',s)
    s=sub(r'<meta name="description" content="[^"]*">',f'<meta name="description" content="{ds}">',s)
    s=sub(r'<link rel="canonical" href="[^"]*">',f'<link rel="canonical" href="{url}">',s)
    for k,v in (('type','article'),('title',t),('description',ds),('url',url)): s=sub(f'<meta property="og:{k}" content="[^"]*">',f'<meta property="og:{k}" content="{v}">',s)
    if img:
        s=sub(r'<meta property="og:image" content="[^"]*">',f'<meta property="og:image" content="{URL+img}">',s)
        s=re.sub(r'<meta property="og:image:(?:width|height)" content="[^"]*">','',s)
        s=sub(r'<meta property="og:image:alt" content="[^"]*">',f'<meta property="og:image:alt" content="{t}">',s)
    return sub(r'<script type="application/ld\+json">.*?</script>','<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False).replace('</','<\\/')+'</script>',s)
person=next(x for x in json.loads(re.search(r'(?s)<script type="application/ld\+json">(.*?)</script>',T).group(1))['@graph'] if x['@type']=='Person')
made=set()
for p in posts:
    url=f'{URL}posts/{p["id"]}.html'; im=p.get('images') or []; h=p.get('href') or ''; title=p['title']
    a={"@type":"BlogPosting","@id":url+"#post","headline":title,"description":desc(p),"url":url,"mainEntityOfPage":url,"inLanguage":"ar","author":{"@id":person['@id']},"publisher":{"@id":person['@id']}}
    if im: a["image"]=[URL+x for x in im]
    if p.get('date') and p['date']<=today: a["datePublished"]=p['date']
    bc={"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"الرئيسية","item":URL},{"@type":"ListItem","position":2,"name":"المدونة","item":URL+"blog.html"},{"@type":"ListItem","position":3,"name":title}]}
    act=''
    if h: act=f'<a class="btn btn-orange" href="{esc(h)}" target="_blank" rel="noopener">{ic("external-link")}<span>افتح الرابط</span></a>' if link(p) else f'<a class="btn btn-orange" href="{esc(h)}" download="{esc(p.get("name") or "")}">{ic("download")}<span>حمّل الملف</span></a>'+(f'<a class="btn btn-line" href="{esc(h)}" target="_blank" rel="noopener">{ic("book-open")}<span>اقراه بالمتصفح</span></a>' if h.lower().endswith('.pdf') else '')
    others=''.join(card(q,9) for q in posts if q is not p)
    main=f'''<main id="main">
<section class="lib post-page"><div class="wrap">
  <nav class="crumb" aria-label="مسار الصفحة"><a href="index.html">الرئيسية</a><span aria-hidden="true">/</span><a href="blog.html">المدونة</a></nav>
  <article class="post-box"><div class="post-top{'' if im else ' bare'}">{'<div class="post-im">'+''.join(f'<img src="{esc(x)}" alt="{esc(title)}" decoding="async">' for x in im)+'</div>' if im else ''}<div class="post-h"><p class="post-m"><i>{esc(kind(p))}</i>{date(p.get("date"))}</p><h1>{esc(title)}</h1>{f'<p class="post-n">{esc(p["note"])}</p>' if p.get("note") else ''}<div class="btns">{act}</div></div></div>{f'<div class="post-b">{text(p["body"])}</div>' if p.get("body") else ''}</article>
  {f'<h2 class="more">من المدونة</h2><ul class="posts{" one" if len(posts)==2 else ""}">{others}</ul>' if others else ''}
</div></section>
<section class="end"><div class="wrap"><h2>عندك فكرة ببالك؟</h2><div class="btns"><a class="btn btn-ink" href="index.html#contact">راسلني</a><a class="btn btn-white" href="index.html#services">شوف الخدمات</a></div></div></section>
</main>'''
    s=sub(r'<main id="main">.*</main>',main,T)
    s=re.sub(r'<script src="js/blog\.js[^"]*" defer></script>\n?','',s)
    s=head(s,title+' | منتظر احمد',desc(p),url,im[0] if im else None,{"@context":"https://schema.org","@graph":[a,bc,person]})
    s=s.replace(' aria-current=page','')
    s=re.sub(r'\b(href|src|srcset)="(?!https?:|#|mailto:|tel:|data:|/)',r'\1="../',s).replace('<html ','<html data-base="../" ',1)
    wr(f'posts/{p["id"]}.html',s); made.add(p['id']+'.html')
if os.path.isdir(P('posts')):
    for f in os.listdir(P('posts')):
        if f.endswith('.html') and f not in made: os.remove(P('posts',f)); print('removed',f)
wr('blog.html',sub(r'<ul class="posts[^"]*">.*?</ul>',f'<ul class="posts{" one" if len(posts)==1 else ""}">'+''.join(card(p,k) for k,p in enumerate(posts))+'</ul>',T))
u=[(URL,''),(URL+'about.html',''),(URL+'blog.html',''),(URL+'courses.html','')]+[(f'{URL}posts/{p["id"]}.html',p['date'] if p.get('date') and p['date']<=today else '') for p in posts]
wr('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{a}</loc>{f"<lastmod>{b}</lastmod>" if b else ""}</url>\n' for a,b in u)+'</urlset>\n')
print('posts:',len(posts))
