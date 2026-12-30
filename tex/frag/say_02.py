#!/usr/bin/env python3
"""02_Vize_Cozumleri.tex'teki kodların işlem sayısını çalıştırarak doğrular.
Hocanın kuralı: her ifade 1 işlem, for başlığı 1+(n+1)+n, iki kriterli koşul (&&, ||) 2 işlem, tanımlar sayılmaz.
Ağaçta arama L işlem kabul edilir (metinde c log a)."""
import itertools
class S:
    def __init__(s): s.t=0
    def __call__(s,k=1): s.t+=k; return True
L=1000
def liste_ara(c,l,x):
    c(); i=0
    while c() and i<len(l):
        c()
        if l[i]==x: c(); return True
        c(); i+=1
    c(); return False
def yigin_ara(c,y,x):
    c(); v=False
    for o in y:
        c(1+2+1)
        if o==x: c(); v=True
    c(1+3*len(y)+1+1); return v
def kuyruk_ara(c,q,x):
    c(2); v=False; c(2+2*len(q))
    for o in q:
        c(2)
        if o==x: c(); v=True
        c()
    c(); return v
def f2020(mat,ist):
    c=S(); c()
    for o in mat:
        c(1+2); b=False; i=0
        while c(2) and i<len(ist) and not b:
            c()
            if ist[i]==o: c(); b=True
            c(); i+=1
        c()
        if not b: c()
        c()
    c(); return c.t
def f2024(A,Y,E):
    c=S(); a=len(A); c(8*a+2-3*a)              # ickok gezme: kontrol, donus, cagrilar
    for o in A:
        c(2)
        if not (yigin_ara(c,Y,o) | liste_ara(c,E,o)): c()
    for o in Y:
        c(1+2+2+L); l=liste_ara(c,E,o)
        if o not in A and not l: c()
        c(3)
    c(2); c()
    for o in E:
        c(1+2+L); y=yigin_ara(c,Y,o)
        if o not in A and not y: c()
        c()
    c(); return c.t
def f2025(A,B,C):
    c=S(); c()
    for o in A:
        c(2); b=kuyruk_ara(c,B,o); c(2+L); c(2)
        if b or o in C: c()
        c()
    c(); c(); c(2+2*len(B))
    for o in B:
        c(1+2+L); l=liste_ara(c,A,o)
        if not l and o in C: c()
        c()
    return c.t
def ornek6(V,P):
    c=S(); c(); c(2+2*len(P))
    for o in P:
        c(2); i=0
        while c() and i<len(V):
            c()
            if V[i]==o: c(2); break
            c(); i+=1
        c()
    return c.t
def uc_ders(Y,K,T,sonuc):
    c=S(); Y=list(Y); K=list(K); Z=[]
    while c() and Y:
        c(2); o=Y.pop(); Z.append(o); c(1+L)
        if o in T:
            c(); j=1
            while c() and j<=len(K):
                c(); b=K.pop(0); c()
                if b==o: c(); sonuc.append(o)
                c(); K.append(b); c(); j+=1
    while c() and Z: c(2); Y.append(Z.pop())
    return c.t,Y,K
def insert(n,index):
    c=S(); c(1+2); i=1; cur=1 if n else 0
    while c(2) and cur and index>i:
        c(2); cur=cur+1 if cur<n else 0; i+=1
    c(2); c(2+1+2+1); return c.t
class D:
    def __init__(s,v): s.v=v; s.l=s.r=None
def ekle(k,v):
    if k is None: return D(v)
    if v<k.v: k.l=ekle(k.l,v)
    else: k.r=ekle(k.r,v)
    return k
def sil(c,k,x):
    c()
    if k is None: c(); return None
    c()
    if x<k.v: c(); k.l=sil(c,k.l,x)
    else:
        c()
        if x>k.v: c(); k.r=sil(c,k.r,x)
        else:
            c(2)
            if not k.l and not k.r: c(2); return None
            c(2)
            if not k.l or not k.r: c(1+1+2); return k.l or k.r
            c(); m=k.r
            while c() and m.l: c(); m=m.l
            c(); c(); k.v=m.v; c(); k.r=sil(c,k.r,m.v)
    c(); return k
def h(k): return -1 if k is None else 1+max(h(k.l),h(k.r))
def gez(c,k):
    c()
    if k is None: c(); return
    c(2); gez(c,k.l); gez(c,k.r); c()
def sehir(Y,K,T,il):
    """2024-25 büt S3; InsertNode(0,o) bos/dolu listede 13 islem, S sonda gezilir"""
    c=S(); s=[]
    for o in Y:
        c(1+2); v1=kuyruk_ara(c,K,o); c(1); c(L+1); v2=o in T; c(2)
        if v1 or v2: c(13); s.insert(0,o)
    c()
    for o in Y: c(3)
    c(); c(); c(2+2*len(K))
    for o in K:
        c(1+2+L)
        if not yigin_ara(c,Y,o) and o in T: c(13); s.insert(0,o)
        c()
    c(); ek=[]
    for d in s:
        c(1+2); b=False
        for e in s:
            c(1+2)
            if e!=d and il(e)==il(d): c(); b=True
            c()
        c(); c()
        if b: c(); ek.append(d)
        c()
    c(); return c.t,s,ek
r=lambda b,n:[b+i for i in range(n)]
for m in range(6):
    for n in range(6):
        assert f2020(r(0,m),r(100,n))==4*m*n+8*m+2
        assert ornek6(r(0,n),r(100,m))==3*m*n+6*m+3
        for a in range(6):
            assert f2024(r(0,a),r(100,m),r(200,n))==3*a*n+7*a*m+10*m*n+15*a+12*m+9*n+6+L*(m+n),(a,m,n)
        assert f2025(r(0,m),r(100,n),r(0,300))==8*m*n+13*m+10*n+5+L*(m+n)
for y in range(6):
    for k in range(6):
        for ort in range(min(y,k)+1):
            for T in (set(),set(range(40))):
                Y=r(0,y); K=r(y-ort,k)
                t,l,e=sehir(Y,K,T,lambda o:0); p=len(l)
                ust=12*y*k+17*y+11*k+12*p+5+L*(y+k)+5*p*p+6*p+2
                assert t<=ust,(y,k,ort,t-ust)
                assert set(l)=={o for o in Y+K if (o in Y)+(o in K)+(o in T)>=2} and len(set(l))==p
                assert sorted(e)==(sorted(l) if p>1 else [])
for y in range(8):
    for k in range(y,9):
        Y=r(0,y); K=r(0,k); z=[]
        t,Y2,K2=uc_ders(Y,K,set(Y),z); assert (t,Y2,K2,sorted(z))==(5*y*k+10*y+2+L*y,Y,K,Y)
        assert uc_ders(Y,K,set(),[])[0]==7*y+2+L*y
for n in range(1,20): assert insert(n,n)==4*n+9 and insert(n,0)==13
enk={}
for n in range(1,8):
    for p in itertools.permutations(range(n)):
        k=None
        for v in p: k=ekle(k,v)
        H=h(k)
        for x in range(n+1):
            k=None
            for v in p: k=ekle(k,v)
            c=S(); sil(c,k,x); enk[H]=max(enk.get(H,0),c.t)
        k=None
        for v in p: k=ekle(k,v)
        c=S(); gez(c,k); assert c.t==6*n+2-0,(n,c.t)
    if n==7: print('sil en kötü (h: işlem):',enk)
assert all(enk[H]==6*H+14 for H in enk if 1<=H<=5), enk   # iki cocuklu kok icin en az h+2 dugum gerekir
# 2026-27 vize S2: B+ gezilmez, yalniz aranir (fizik agac, muzik yigin, mat kuyruk)
def iki_veya(F,M,K):
    c=S(); z=[]; M=list(M); K=list(K); G=[]
    def bara(x): c(L); return x in F
    while c() and M:
        o=M.pop(); G.append(o); c(2)
        f=bara(o); c(); k=kuyruk_ara(c,K,o); c()
        c(2)
        if f or k: z.append(o); c()
    while c() and G: M.append(G.pop()); c(2)
    c(); s=len(K); c(2+2*s-s)          # s = size; for basligi 1+(s+1)+s
    for i in range(s):
        c()                            # for basliginin i++ payi
        o=K.pop(0); c()
        c()
        if bara(o):
            c()
            if not yigin_ara(c,M,o): z.append(o); c()
        K.append(o); c()
    return c.t,M,K,z
import random
_r=random.Random(1)
for _ in range(20000):
    n=_r.randint(1,9); F,M,K=[[o for o in range(n) if _r.random()<.5] for _ in 'fmk']
    _r.shuffle(M); _r.shuffle(K); m,k=len(M),len(K)
    t,M2,K2,z=iki_veya(set(F),M,K)
    assert M2==M and K2==K and len(set(z))==len(z)
    assert set(z)=={o for o in range(n) if (o in F)+(o in M)+(o in K)>=2}
    assert 5*m*k+L*(m+k)+15*m+5*k+5 <= t <= 12*m*k+L*(m+k)+17*m+11*k+5,(m,k,t)
for m in range(8):
    for k in range(m,10):
        assert iki_veya(set(range(k)),range(m),range(k))[0]==12*m*k+L*(m+k)+17*m+11*k+5      # en kotu
        assert iki_veya(set(),range(m),range(20,20+k))[0]==5*m*k+L*(m+k)+15*m+5*k+5          # en iyi
print('tamam')
