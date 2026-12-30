import sys
class A:
  def __init__(s,p): s.p=p; s.s=open(p).read()
  def r(s,a,b,n=1):
    assert s.s.count(a)==n,(s.s.count(a),a[:90]); s.s=s.s.replace(a,b)
  def cut(s,a,b,t):
    assert s.s.count(a)==1 and s.s.count(b)>=1,(a,b); i=s.s.index(a); j=s.s.index(b,i); s.s=s.s[:i]+t+s.s[j:]
  def w(s): open(s.p,'w').write(s.s)
