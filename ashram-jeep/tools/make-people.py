# Makes one of the game's people. blender -b --python tools/make-people.py -- <name> <output folder> <unpacked MakeHuman packs>
# Needs Blender 5.3 with the free MPFB add-on, and the asset packs "system assets" and "skins01".
# Writes <name>.bin (close and far mesh, bones, poses) and <name>.webp (one picture sheet; cloth is stored as shade + pattern, coloured in the game).
import bpy, bmesh, sys, math, glob, os, json
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
from mathutils.geometry import convex_hull_2d
NAME, OUT, A = sys.argv[sys.argv.index('--')+1:][:3]
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.targetservice import TargetService as T
import bl_ext.user_default.mpfb as MP
IND='cutoff3d_indian_female_skin'
P=dict( # who
 sari=dict(g=0,age=.56,h=.45,w=.54,tall=1.60,skin=IND,tone=(.86,.76,.69),hair='ponytail01',brow='eyebrow006',fit='sari',t=[('mouth-angles-up',.42),('mouth-lowerlip-volume-incr',.3),('nose-volume-decr',.18),('l-eye-scale-incr',.24),('r-eye-scale-incr',.24),('head-oval',.35),('chin-width-decr',.2)]),
 amma=dict(g=0,age=.80,h=.38,w=.66,tall=1.55,skin='middleage_asian_female',tone=(.74,.60,.52),hair='ponytail01',bun=1,brow='eyebrow003',fit='sari',glasses=1,t=[('mouth-angles-up',.5),('head-round',.4),('l-cheek-volume-incr',.4),('r-cheek-volume-incr',.4),('nose-scale-horiz-incr',.2)]),
 salwar=dict(g=0,age=.46,h=.5,w=.46,tall=1.63,skin=IND,tone=(.95,.86,.79),hair='braid01',brow='eyebrow010',fit='salwar',t=[('mouth-angles-up',.5),('head-round',.25),('l-eye-scale-incr',.35),('r-eye-scale-incr',.35),('nose-scale-vert-decr',.25),('nose-scale-horiz-decr',.1)]),
 kurta=dict(g=1,age=.52,h=.5,w=.5,tall=1.73,skin='young_caucasian_male',tone=(.84,.69,.59),hair='short02',brow='eyebrow009',fit='kurta',t=[('mouth-angles-up',.45),('nose-scale-horiz-incr',.12),('head-oval',.3),('l-eye-scale-incr',.15),('r-eye-scale-incr',.15)]),
 thatha=dict(g=1,age=.86,h=.45,w=.58,tall=1.67,skin='old_asian_male',tone=(.90,.79,.71),hair='short04',brow='eyebrow009',fit='kurta',glasses=1,shawl=1,t=[('mouth-angles-up',.5),('head-round',.2),('nose-scale-vert-incr',.2)]),
 shirt=dict(g=1,age=.6,h=.5,w=.58,tall=1.71,skin='middleage_caucasian_male',tone=(.78,.63,.54),hair='short01',brow='eyebrow009',fit='shirt',tash=1,t=[('mouth-angles-up',.45),('head-round',.35),('nose-scale-horiz-incr',.25)]),
 guard=dict(g=1,age=.58,h=.56,w=.54,m=.45,tall=1.77,skin='middleage_caucasian_male',tone=(.76,.61,.52),hair='short01',brow='eyebrow009',fit='guard',tash=1,t=[('mouth-angles-up',.3),('head-square',.3),('nose-scale-horiz-incr',.2)]),
)[NAME]
fem=P['g']==0; FIT=P['fit']
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
d=T.get_default_macro_info_dict(); d.update(gender=float(P['g']),age=P['age'],muscle=P.get('m',.45 if P['g']==0 else .36),weight=P['w'],height=P['h'],proportions=.6,cupsize=.45); d['race']=dict(asian=.3,caucasian=.62,african=.08)
body=H.create_human(macro_detail_dict=d)
def find(p):
    r=sorted(glob.glob(os.path.join(A,'**',p),recursive=True)); assert r,'missing '+p; return r[0]
def cc0(p):
    t=open(p,errors='ignore').read(1500); assert 'released as CC0' in t,'not CC0: '+p; return p
for n,w in P['t']:
    p=glob.glob(os.path.join(os.path.dirname(MP.__file__),'data','targets','**',n+'.target.gz'),recursive=True)
    if p: T.load_target(body,p[0],weight=w,name=n)
    else: print('NO TARGET',n)
rig=H.add_builtin_rig(body,'game_engine')
asset=lambda p,kind: H.add_mhclo_asset(cc0(find(p)),body,asset_type=kind,subdiv_levels=0,material_type='MAKESKIN')
eyes=asset('low-poly.mhclo','Eyes'); brows=asset(P['brow']+'.mhclo','Eyebrows'); lash=asset('eyelashes02.mhclo','Eyelashes'); hair=asset(P['hair']+'.mhclo','Hair')
SHOE=dict(shirt='shoes04',guard='shoes03').get(FIT); shoe=asset(SHOE+'.mhclo','Clothes') if SHOE else None
def active(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
active(body)
if body.data.shape_keys: bpy.ops.object.shape_key_remove(all=True,apply_mix=True)
for o in [body,eyes,brows,lash,hair]+([shoe] if shoe else []):
    for m in list(o.modifiers):
        if m.type!='ARMATURE': o.modifiers.remove(m)
gi={g.name:g.index for g in body.vertex_groups}
weights=lambda o:[{g.group:g.weight for g in v.groups} for v in o.data.vertices]
W=weights(body); lipv=[v.co.copy() for v in body.data.vertices if gi.get('lips',-1) in W[v.index]]
bm=bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if gi['body'] not in W[v.index]],context='VERTS')
uv=bm.loops.layers.uv.active # inside of the mouth and behind the eyes: never seen
def inner(f):
    c=sum((l[uv].uv for l in f.loops),Vector((0,0)))/len(f.loops); return (c.x<.155 and .535<c.y<.645) or (.75<c.x<.935 and c.y<.145)
bmesh.ops.delete(bm,geom=[f for f in bm.faces if inner(f)],context='FACES'); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bm.to_mesh(body.data); bm.free()
co=np.array([v.co[:] for v in body.data.vertices]); W=weights(body); B={b.name:b.head_local.copy() for b in rig.data.bones}
zw=B['spine_02'].z+.012; zhip=B['thigh_l'].z; neck=B['neck_01']; sh=B['upperarm_l']; top=sh.z+.03; HT=co[:,2].max(); BONES={b.name for b in rig.data.bones}
g=lambda i,*n: sum(W[i].get(gi[k],0) for k in n)
armw=np.array([g(i,*[k for s in 'lr' for k in ('upperarm_'+s,'lowerarm_'+s,'hand_'+s) if k in gi]) for i in range(len(co))]); far_=np.array([abs(c[0])>.20 and c[2]>.6 for c in co]); isarm=lambda i: far_[i] or armw[i]>.35
def arm(i,s): a=np.array(B['upperarm_'+s]); b=np.array(B['lowerarm_'+s]); c=np.array(B['hand_'+s]); t=(co[i]-a)@(b-a)/((b-a)@(b-a)); return t if t<1 else 1+max(0,(co[i]-b)@(c-b)/((c-b)@(c-b))) # 0 shoulder, 1 elbow, 2 wrist
armp=[arm(i,'l' if co[i][0]>0 else 'r') for i in range(len(co))]
def bvh(*os):
    V=[];F=[]
    for o in os: n=len(V); V+=[v.co.copy() for v in o.data.vertices]; F+=[[i+n for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(V,F)
def mesh(name,verts,faces,uvs=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts],[],faces); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); l=me.uv_layers.new(name='UVMap')
    if uvs is not None:
        for p in me.polygons:
            for k in p.loop_indices: l.data[k].uv=uvs[me.loops[k].vertex_index]
    for p in me.polygons: p.use_smooth=True
    return o
bt=bvh(body); ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(max(0,min(1,(x-a)/(b-a))))
def collar(x,y,z,tight): k=.80 if tight else 1.0; return math.sqrt((x/(.088*k))**2+((y-neck.y+.012)/(.085*k))**2+((z-neck.z-.008)/(((.05 if tight else .088) if y<neck.y else (.045 if tight else .06))))**2)
def shell(name,keep,off,smooth=0,edge=14): # cloth from the body's own surface, pushed out
    bm=bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table(); bm.normal_update()
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if not all(keep(v.index) for v in f.verts)],context='FACES'); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    for _ in range(edge): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if v.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    for v in bm.verts:
        if v.is_boundary: v.co=bt.find_nearest(v.co)[0]
    bm.normal_update()
    if fem:
        bust=[v for v in bm.verts if v.co.y<-.05 and abs(v.co.x)<.17 and zw+.02<v.co.z<neck.z-.05 and not v.is_boundary]
        if bust:
            y0={v:v.co.y for v in bust}
            for _ in range(16): bmesh.ops.smooth_vert(bm,verts=bust,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
            lift=max(v.co.y-y0[v] for v in bust)
            for v in bust: v.co.y-=lift*.8*ss(neck.z-.05,neck.z-.11,v.co.z)*ss(zw+.02,zw+.07,v.co.z)*ss(.17,.12,abs(v.co.x))
            bm.normal_update()
    for v in bm.verts: v.co+=v.normal*(off(v.co) if callable(off) else off)
    for _ in range(smooth): bmesh.ops.smooth_vert(bm,verts=bm.verts[:],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); me.materials.clear()
    for n in gi: o.vertex_groups.new(name=n)
    for p in me.polygons: p.use_smooth=True
    return o
def hullset(ns,an):
    low=np.array([c for i,c in enumerate(co) if armw[i]<.3 and not far_[i] and c[2]<neck.z]); cy=float(np.median(low[abs(low[:,2]-zhip)<.05][:,1])); dr=np.array([[math.sin(a),-math.cos(a)] for a in an])
    def hull(z): p=low[abs(low[:,2]-z)<.03]; return ((p[:,:2]-[0,cy])@dr.T).max(0) if len(p) else np.zeros(ns)
    return hull,cy
def outline(s,an,cy): # points where cloth pulled tight round the body sits
    ns=len(an); out=[]
    for k in range(ns): a=an[k]; ds=(s[(k+1)%ns]-s[k-1])/((an[(k+1)%ns]-an[k-1])%(2*math.pi)); out.append((s[k]*math.sin(a)+ds*math.cos(a),cy-s[k]*math.cos(a)+ds*math.sin(a)))
    return out
def spline(Q,n):
    Q=[Vector(p) for p in Q]; out=[]; m=len(Q)-1
    for i in range(n+1): u=i/n*m; j=min(m-1,int(u)); f=u-j; a,b,c,e=Q[max(0,j-1)],Q[j],Q[j+1],Q[min(m,j+2)]; out.append(.5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-e)*f*f+(-a+3*b-3*c+e)*f**3))
    return out
def ribbon(name,up,lo,NU,NV,tree,hug,amp,folds): # long folded cloth lying on the body: sari end, dupatta, shawl
    U,L=spline(up,NV),spline(lo,NV); Q=[U[j].lerp(L[j],i/NU) for j in range(NV+1) for i in range(NU+1)]; M=NU+1
    def push(off):
        for n,p in enumerate(Q):
            q,no,_,_=tree.find_nearest(p); s=(p-q).dot(no); h=hug(n//M/NV)
            if s<off or (h and s>off+.004): Q[n]=q+no*off
    for _ in range(7):
        push(.012); R=[p.copy() for p in Q]
        for n in range(len(Q)):
            i,j=n%M,n//M
            if 0<j<NV: a=[R[n-M],R[n+M]]+([R[n-1],R[n+1]] if 0<i<NU else []); Q[n]=R[n].lerp(sum(a,Vector())/len(a),.45)
    push(.0115); N=[]
    for n in range(len(Q)):
        i,j=n%M,n//M; a=Q[n+1 if i<NU else n]-Q[n-1 if i else n]; b=Q[n+M if j<NV else n]-Q[n-M if j else n]; c=a.cross(b); c.normalize(); q,no,_,_=tree.find_nearest(Q[n]); N.append(c if c.dot(no)>0 else -c)
    for n in range(len(Q)): i,j=n%M,n//M; v,u=j/NV,i/NU; Q[n]=Q[n]+N[n]*(amp(v)*(1+math.sin(u*math.pi*2*folds+.5*math.sin(v*5)))+.002)
    o=mesh(name,Q,[(j*M+i,j*M+i+1,j*M+i+M+1,j*M+i+M) for j in range(NV) for i in range(NU)],[(i/NU,j/NV) for j in range(NV+1) for i in range(NU+1)])
    p=o.data.polygons[len(o.data.polygons)//3]; q,no,_,_=tree.find_nearest(p.center)
    if p.normal.dot(no)<0: o.data.flip_normals()
    return o
def legs(v):
    x,y,z=v.co; dn=ss(zhip+.05,zhip-.27,z); s=ss(-.12,.12,x); kn=ss(B['calf_l'].z+.12,B['calf_l'].z-.18,z)*.62; dn*=.93; w=ss(zhip+.06,zhip+.15,z)
    return {'pelvis':(1-dn)*(1-w),'spine_01':(1-dn)*w,'thigh_l':dn*s*(1-kn),'thigh_r':dn*(1-s)*(1-kn),'calf_l':dn*s*kn,'calf_r':dn*(1-s)*kn}
def drape(v):
    x,y,z=v.co; a=ss(zhip-.02,zw,z); b=ss(zw+.03,zw+.13,z); c=ss(zw+.12,zw+.2,z); e=ss(top-.05,top+.02,z)*.45*min(1,abs(x)/.1); return {'pelvis':1-a,'spine_01':a*(1-b),'spine_02':b*(1-c),'spine_03':c*(1-e),'clavicle_'+('l' if x>0 else 'r'):c*e}
def give(o,fn):
    for v in o.data.vertices:
        w=fn(v); s=sum(w.values())
        for gr in o.vertex_groups: gr.remove([v.index]) if False else None
        for n,x in w.items():
            if x>.001: (o.vertex_groups.get(n) or o.vertex_groups.new(name=n)).add([v.index],x/s,'REPLACE')
def near(o): # copy from the body's surface
    for n in BONES:
        if not o.vertex_groups.get(n): o.vertex_groups.new(name=n)
    active(o); m=o.modifiers.new('dt','DATA_TRANSFER'); m.object=body; m.use_vert_data=True; m.data_types_verts={'VGROUP_WEIGHTS'}; m.vert_mapping='POLYINTERP_NEAREST'; m.layers_vgroup_select_src='ALL'; m.layers_vgroup_select_dst='NAME'; bpy.ops.object.modifier_apply(modifier='dt')
def one(o,bone): o.vertex_groups.clear(); o.vertex_groups.new(name=bone).add(range(len(o.data.vertices)),1,'REPLACE')
PARTS=[] # object, sheet area, triangles close, triangles far
cuff={'sari':.66,'salwar':.95,'kurta':1.80,'shirt':.72,'guard':.72}[FIT]; hem={'salwar':B['calf_l'].z-.02,'kurta':B['calf_l'].z+.03,'shirt':zhip-.07,'guard':zw-.085}.get(FIT)
if FIT=='sari':
    blouse=shell('blouse',lambda i: armp[i]<cuff if isarm(i) else zw-.03<co[i][2]<neck.z+.03 and collar(*co[i],False)>1,.0065); near(blouse); PARTS.append((blouse,'C',800,130))
    NS,NR=150,18; _v=[(k/NS*2-1)*math.pi for k in range(NS)]; AN=[v-.66*math.sin(v)+.12 for v in _v]; hull,cy=hullset(NS,AN); hip=np.max([hull(z) for z in np.linspace(zhip-.07,zhip+.06,7)],0); V=[]
    for r in range(NR+1):
        t=r/NR; t=t**.85; z=zw+.012+(.012-zw-.012)*t; s=hull(z); sup=np.maximum(s,hip if z<=zhip+.02 else 0)*(1+max(0,(zhip-z)/zhip)*.10); pt=outline(sup,AN,cy)
        for k in range(NS):
            a=AN[k]; b=a-.12; grow=min(1,t*1.5+.12); win=math.exp(-(b/.50)**4); q=b*33; saw=math.sin(q)+.32*math.sin(2*q+.6); o=.010+win*grow*((.012+.008*t)*saw+.020)+(1-win)*grow*.0045*math.sin(a*7+t*3.1+.6*math.sin(a*3))
            V.append((pt[k][0]+math.sin(a)*o,pt[k][1]-math.cos(a)*o,z))
    F=[(r*NS+k,(r+1)*NS+k,(r+1)*NS+(k+1)%NS,r*NS+(k+1)%NS) for r in range(NR) for k in range(NS)]; skirt=mesh('skirt',V,F); hr=[Vector(V[(NR-2)*NS+k]) for k in range(NS)]; cum=[0]
    for k in range(NS): cum.append(cum[-1]+(hr[(k+1)%NS]-hr[k]).length)
    l=skirt.data.uv_layers.active
    for f,p in enumerate(skirt.data.polygons):
        for li in p.loop_indices: vi=skirt.data.loops[li].vertex_index; kk=vi%NS; kk=NS if kk==0 and f%NS==NS-1 else kk; l.data[li].uv=(cum[kk]/cum[-1],1-V[vi][2]/V[0][2]) if False else (cum[kk]/cum[-1],V[vi][2]/V[0][2])
    give(skirt,legs); PARTS.append((skirt,'A',3300,520)); k=zw
    up=[(-.150,-.05,k+.135),(-.105,-.14,k+.205),(-.02,-.17,k+.245),(.045,-.115,top-.028),(.068,-.03,top+.03),(.062,.05,top),(.045,.10,k+.20),(.035,.125,k+.02),(.03,.15,k-.17),(.03,.155,k-.46)]; lo=[(-.150,-.03,k-.045),(-.04,-.15,k-.05),(.10,-.15,k+.02),(.150,-.10,k+.17),(.128,-.03,top),(.135,.05,top-.045),(.155,.09,k+.17),(.17,.105,k),(.178,.135,k-.18),(.18,.14,k-.46)]
    pal=ribbon('pallu',up,lo,26,60,bvh(body,blouse,skirt),lambda v:v<.52,lambda v:.0025+.0045*math.sin(min(1,v/.45)*math.pi/2)+.004*max(0,v-.5),5.5); give(pal,drape); PARTS.append((pal,'B',1900,300))
else:
    # shirt or kurta: a solid made of the upper body and a hanging tube, melted together
    tight=FIT!='salwar'; ease=.0095 if FIT!='guard' else .008
    upper=shell('upper',lambda i: armp[i]<cuff if isarm(i) else zhip+.02<co[i][2]<neck.z+.03 and collar(*co[i],tight)>1,lambda c: ease+(.004 if abs(c.x)>.25 else 0),7)
    bm=bmesh.new(); bm.from_mesh(upper.data); seen=set()
    for e0 in [e for e in bm.edges if e.is_boundary]:
        if e0 in seen: continue
        loop=[];st=[e0]
        while st:
            e=st.pop()
            if e in seen: continue
            seen.add(e); loop.append(e); st+=[x for v in e.verts for x in v.link_edges if x.is_boundary and x not in seen]
        vs={v for e in loop for v in e.verts}; c=bm.verts.new(sum((v.co for v in vs),Vector())/len(vs)); c.co.z-=.055*(c.co.z>top-.02)
        for e in loop: bm.faces.new((e.verts[0],e.verts[1],c))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); bm.to_mesh(upper.data); bm.free()
    NS=72; AN=[k/NS*2*math.pi for k in range(NS)]; hull,cy=hullset(NS,AN); z1=sh.z-.13; NR=22; hip=np.max([hull(z) for z in np.linspace(zhip-.06,zhip+.08,8)],0); V=[]; pr=None
    for r in range(NR+1):
        t=r/NR; z=z1+(hem-z1)*t; s=np.mean([hull(z+q) for q in(-.03,0,.03)],0)
        if FIT!='guard': s=np.maximum(s,(pr*(.992 if z>zhip+.05 else 1.0)) if pr is not None else 0); 
        if z<zhip+.05 and FIT!='guard': s=np.maximum(s,hip*(1+.10*max(0,(zhip-z)/zhip)))
        pr=s; pt=outline(s,AN,cy); lowr=ss(zw+.05,hem,z)
        for k in range(NS): a=AN[k]; o=ease+.004+lowr*(.010+.0085*math.sin(a*8+1.1*math.sin(a*2)+t*1.5))*(0 if FIT=='guard' else 1); V.append((pt[k][0]+math.sin(a)*o,pt[k][1]-math.cos(a)*o,z))
    F=[(r*NS+k,(r+1)*NS+k,(r+1)*NS+(k+1)%NS,r*NS+(k+1)%NS) for r in range(NR) for k in range(NS)]+[tuple(range(NS)),tuple(reversed(range(NR*NS,NR*NS+NS)))]; tube=mesh('tube',V,F); bm=bmesh.new(); bm.from_mesh(tube.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); bm.to_mesh(tube.data); bm.free()
    active(upper); tube.select_set(True); bpy.ops.object.join(); upper.data.remesh_voxel_size=.0085; bpy.ops.object.voxel_remesh(); top_=upper; top_.vertex_groups.clear(); near(top_)
    bm=bmesh.new(); bm.from_mesh(top_.data)
    for _ in range(4): bmesh.ops.smooth_vert(bm,verts=bm.verts[:],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.normal_update(); zlo=min(v.co.z for v in bm.verts)
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.normal.z<-.75 and f.calc_center_median().z<zlo+.02],context='FACES'); bmesh.ops.delete(bm,geom=[f for f in bm.faces if collar(*f.calc_center_median(),tight)<.99 and f.calc_center_median().z>neck.z-.09],context='FACES')
    left=set(bm.verts); parts=[] # keep only the garment: cutting the neck can leave a loose scrap at the throat
    while left:
        st=[left.pop()]; g=set(st)
        while st:
            for e in st.pop().link_edges:
                for v in e.verts:
                    if v in left: left.discard(v); g.add(v); st.append(v)
        parts.append(g)
    big=max(parts,key=len); print('SCRAPS',[len(g) for g in parts if g is not big]); bmesh.ops.delete(bm,geom=[v for g in parts if g is not big for v in g],context='VERTS'); bm.normal_update()
    def wr(p): # creases at the elbow, under the arm and round the waist
        s='l' if p.x>0 else 'r'; e=(p-B['lowerarm_'+s]).length; ax=(B['hand_'+s]-B['upperarm_'+s]).normalized(); q=(p-B['upperarm_'+s]).dot(ax); return math.exp(-(e/.10)**2)*.0045*math.sin(q*150+p.y*40)+math.exp(-((p-B['upperarm_'+s]-Vector((0,0,-.09))).length/.09)**2)*.004*math.sin(p.z*130+p.y*60)+math.exp(-((p.z-zw)/.07)**2)*.003*math.sin(p.z*110+p.x*25)
    for v in bm.verts: v.co+=v.normal*wr(v.co)
    bm.to_mesh(top_.data); bm.free(); W2=weights(top_); ti={x.index:x.name for x in top_.vertex_groups}
    old=[{ti[k]:w for k,w in q.items() if ti[k] in BONES} for q in W2]; lay=top_.data.uv_layers.active or top_.data.uv_layers.new(name='UVMap'); ARMN={k+s for k in('upperarm_','lowerarm_','hand_') for s in 'lr'}; aw=[sum(w for n,w in q.items() if n in ARMN) for q in old]
    def tw(v):
        q=old[v.index]; f=ss(zhip+.18,zhip+.04,v.co.z)*(1 if aw[v.index]<.5 else 0); s=sum(q.values()) or 1; r={n:w/s*(1-f) for n,w in q.items()}
        if f>0:
            for n,w in legs(v).items(): r[n]=r.get(n,0)+w*f
        return r
    top_.vertex_groups.clear(); give(top_,tw); me=top_.data; ztop=neck.z+.02
    for p in me.polygons:
        p.use_smooth=True; vs=[me.loops[li].vertex_index for li in p.loop_indices]; a_=sum(aw[v] for v in vs)/len(vs)>.45; c=p.center; uvs=[]
        for v in vs:
            q=me.vertices[v].co
            if a_: s='l' if q.x>0 else 'r'; ax=(B['hand_'+s]-B['upperarm_'+s]); t=(q-B['upperarm_'+s]).dot(ax)/ax.length_squared; uvs.append((.05+.9*max(0,min(1,t/(cuff*.5+.02))),-1+.5+.3*q.y))
            else: u=math.atan2(q.x,-(q.y-cy))/(2*math.pi); uvs.append([u,(q.z-hem)/(ztop-hem)])
        if not a_:
            us=[q[0] for q in uvs]
            if max(us)-min(us)>.5: uvs=[[u+1 if u<0 else u,v] for u,v in uvs]
            uvs=[[max(0,min(1,u+.5)),max(0,min(1,v))] for u,v in uvs]
        for li,q in zip(p.loop_indices,uvs): lay.data[li].uv=q
    PARTS.append((top_,'A',3000 if FIT!='guard' else 2400,480))
    foot=.115 if not SHOE else .07; zt=(hem+.10) if FIT!='guard' else zw+.012
    tr=shell('trousers',lambda i: foot-.02<co[i][2]<zt and not isarm(i),lambda c:.010+.012*ss(.5,.1,c.z)+.004*math.sin(c.z*70+c.y*30)*ss(.45,.15,c.z),3); near(tr); l=tr.data.uv_layers.active
    for p in tr.data.polygons:
        for li in p.loop_indices: q=tr.data.vertices[tr.data.loops[li].vertex_index].co; l.data[li].uv=(.5+math.atan2(q.x-math.copysign(.1,p.center.x),-q.y+.0)*.05,min(1,max(0,(q.z-foot)/1.0)))
    PARTS.append((tr,'C',1300 if FIT=='guard' else 900,220)); allc=bvh(body,top_,tr); k=zw
    if FIT=='salwar': # dupatta: across the chest, over both shoulders, down the back
        e=[(.15,.15,k-.30),(.13,.13,k+.05),(.12,.09,top-.10),(.105,.0,top+.02),(.075,-.12,top-.10),(0,-.17,top-.165)]; f=[(.07,.17,k-.32),(.06,.15,k+.05),(.055,.11,top-.08),(.060,.02,top+.03),(.04,-.09,top-.035),(0,-.13,top-.085)]; mir=lambda q:q+[(-x,y,z) for x,y,z in q[-2::-1]]
        r=ribbon('dupatta',mir(e),mir(f),16,72,allc,lambda v:.2<v<.8,lambda v:.0045,3.5); give(r,drape); PARTS.append((r,'B',1700,280))
    if P.get('shawl'): # folded cloth round the neck, ends hanging in front
        e=[(.15,-.17,k-.02),(.15,-.16,k+.14),(.135,-.10,top-.05),(.125,-.0,top+.02),(.08,.09,top-.03),(0,.11,top-.045)]; f=[(.085,-.18,k-.02),(.08,-.17,k+.14),(.075,-.12,top-.05),(.068,-.01,top+.035),(.05,.06,top+.02),(0,.075,top+.01)]; mir=lambda q:q+[(-x,y,z) for x,y,z in q[-2::-1]]
        r=ribbon('shawl',mir(e),mir(f),12,64,allc,lambda v:.12<v<.88,lambda v:.0035,2.5); give(r,drape); PARTS.append((r,'B',1200,220))
# ---- small things: sandals, jewellery, glasses, moustache, uniform
SM=[] # object, swatch
def ball(c,r,s=(1,1,1),seg=8,ring=5): bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=ring,radius=r,location=c); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=True); return o
def ring(c,ax,R,r,seg=16,sc=(1,1,1)): bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=seg,minor_segments=4,location=c); o=bpy.context.object; o.scale=sc; o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector((0,0,1)).rotation_difference(ax); bpy.ops.object.transform_apply(location=True); return o
def add(o,sw,bone):
    for p in o.data.polygons: p.use_smooth=True
    one(o,bone); SM.append((o,sw)); return o
if not SHOE:
    for s in 'lr':
        f0=[v.co for v in body.data.vertices if (v.co.x>0)==(s=='l') and abs(v.co.x)<.3 and v.co.z<.12]; ft=[Vector((p.x,p.y)) for p in f0 if p.z<.028]; h=[ft[i] for i in convex_hull_2d(ft)]; c=sum(h,Vector((0,0)))/len(h); h=[c+(p-c)*1.05 for p in h][::2]; n=len(h); by=B['ball_'+s].y
        o=mesh('sole',[(p.x,p.y,.001) for p in h]+[(p.x,p.y,-.013) for p in h],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); bm.to_mesh(o.data); bm.free(); give(o,lambda v:{('ball_' if v.co.y<by else 'foot_')+s:1}); SM.append((o,'leather'))
        for yy in (by+.012,by+.052):
            sl=[p for p in f0 if abs(p.y-yy)<.011]; xs=[p.x for p in sl]; m=(min(xs)+max(xs))/2; w=(max(xs)-min(xs))/2+.004; hz=max(p.z for p in sl)+.004; V=[]
            for i in range(9): t=math.pi*i/8; V+=[(m+w*math.cos(t),yy-.011,hz*math.sin(t)**.7),(m+w*math.cos(t),yy+.011,hz*math.sin(t)**.7)]
            add(mesh('strap',V,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(8)]),'leather','foot_'+s)
E_=[v.co for v in eyes.data.vertices]; ez=sum(v.z for v in E_)/len(E_); ex=sum(abs(v.x) for v in E_)/len(E_); cv=[Vector(c) for c in co]
if fem:
    q,_,_,_=bt.ray_cast(Vector((0,-1,ez+.036)),Vector((0,1,0))); add(ball(q,.0048,(1,.4,1)),'bindi','head')
    for s in 'lr':
        sg=1 if s=='l' else -1; el,wr_=B['lowerarm_'+s],B['hand_'+s]; ax=(wr_-el).normalized()
        for f in ((.82,.87,.92) if FIT=='sari' else (.88,)):
            c=el.lerp(wr_,f); ne=[p for p in cv if abs((p-c).dot(ax))<.01 and (p-c).length<.08]; c=sum(ne,Vector())/len(ne); add(ring(c,ax,max((p-c).length for p in ne)+.0035,.0024),'gold','lowerarm_'+s)
        e=[p for p in cv if abs(p.z-(ez-.035))<.012 and p.x*sg>.05]
        if e: add(ball(max(e,key=lambda p:p.x*sg)+Vector((sg*.002,0,-.006)),.0055),'gold','head')
if P.get('glasses'):
    fy=min(v.y for v in E_)-.012; X=Vector((0,1,.05)).normalized()
    for s in(1,-1):
        add(ring(Vector((s*ex,fy,ez-.004)),X,.0215,.0015,18),'dark','head'); a=Vector((s*(ex+.021),fy+.002,ez+.004)); b=Vector((s*.072,B['head'].y+.012,ez+.002)); V=[a+Vector((0,0,.002)),a-Vector((0,0,.002)),b+Vector((0,0,.002)),b-Vector((0,0,.002))]; V+=[p+Vector((s*.0025,0,0)) for p in V]; add(mesh('arm',V,[(0,1,3,2),(4,6,7,5),(0,2,6,4),(1,5,7,3)]),'dark','head')
    add(mesh('nose',[(-.014,fy-.001,ez),(.014,fy-.001,ez),(.014,fy-.001,ez+.003),(-.014,fy-.001,ez+.003)],[(0,1,2,3)]),'dark','head')
if P.get('tash'):
    lz=max(p.z for p in lipv); w=max(p.x for p in lipv); V=[]
    for i in range(15):
        u=i/14*2-1; z=lz+.0075-.010*abs(u)**1.8; hgt=.0052*(1-abs(u)**3)+.0006
        for t,o in((1,.0008),(0,.0042),(-1,.0012)):
            q,no,_,_=bt.ray_cast(Vector((u*w*1.02,-1,z+t*hgt)),Vector((0,1,0))); V.append(q+no*o if q else Vector((u*w,-.2,z)))
    o=mesh('tash',V,[(i*3+k,i*3+k+1,i*3+k+4,i*3+k+3) for i in range(14) for k in range(2)]); add(o,'hairc','head')
if FIT=='guard':
    NS=28; hv=[c for c in co if c[2]>ez+.03]; hv=np.array(hv); hx=abs(hv[:,0]).max()+.012; y0,y1=hv[:,1].min()-.012,hv[:,1].max()+.012; c=(y0+y1)/2; hy=(y1-y0)/2; z0=ez+.052
    prof=[(1.0,0,'black'),(1.03,.028,'black'),(1.03,.029,'navy'),(1.30,.062,'navy'),(1.33,.074,'navy'),(1.15,.092,'navy'),(.02,.098,'navy')]; V=[];F=[]
    for r,z,_ in prof:
        for k in range(NS): a=k/NS*2*math.pi; V.append((math.sin(a)*hx*r,c-math.cos(a)*hy*r,z0+z+.012*(1+math.cos(a))*(r>1.1)*.5))
    for part in('black','navy'):
        F=[(r*NS+k,r*NS+(k+1)%NS,(r+1)*NS+(k+1)%NS,(r+1)*NS+k) for r in range(len(prof)-1) if prof[r+1][2]==part for k in range(NS)]; add(mesh('cap',V,F),part,'head')
    V=[(math.sin(a)*hx*(1.0+.02*t),c-math.cos(a)*(hy+.055*t*math.cos(a)),z0+.006-.022*t) for t in(0,.5,1) for a in np.linspace(-1.1,1.1,13)]; add(mesh('peak',V,[(r*13+k,r*13+k+1,r*13+k+14,r*13+k+13) for r in range(2) for k in range(12)]),'black','head'); add(ball(Vector((0,c-hy*1.24,z0+.055)),.014,(1,.4,1.2)),'gold','head')
    hull,cy=hullset(48,[k/48*2*math.pi for k in range(48)]); an=[k/48*2*math.pi for k in range(48)]; s=hull(zw)+.027; V=[]
    for z in(-.024,.024): V+=[(x,y,zw-.008+z) for x,y in outline(s,an,cy)]
    add(mesh('belt',V,[(k,(k+1)%48,48+(k+1)%48,48+k) for k in range(48)]),'black','spine_01'); add(ball(Vector((0,cy-s[0],zw-.008)),.022,(1.1,.3,.9)),'gold','spine_01')
    tb=bvh(top_)
    for s,sw,x,z,w,h in((1,'pocket',.075,sh.z-.10,.036,.04),(-1,'pocket',-.075,sh.z-.10,.036,.04),(-1,'gold',-.075,sh.z-.045,.033,.007),(1,'gold',.075,sh.z-.045,.030,.005)):
        V=[]
        for i in range(4):
            for j in range(4): q,no,_,_=tb.ray_cast(Vector((x+(i/1.5-1)*w,-1,z+(j/1.5-1)*h)),Vector((0,1,0))); V.append(q+no*.004)
        add(mesh('badge',V,[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1) for i in range(3) for j in range(3)]),sw,'spine_03')
    for s in(1,-1):
        V=[]
        for i in range(4):
            for j in range(3): q,no,_,_=tb.ray_cast(Vector((s*(.085+i*.024),-.012+(j-1)*.024+sh.y*0+neck.y*.6,3)),Vector((0,0,-1))); V.append(q+no*.009)
        o=mesh('ep',V,[(i*3+j,(i+1)*3+j,(i+1)*3+j+1,i*3+j+1) for i in range(3) for j in range(2)]); give(o,lambda v:tw(min(top_.data.vertices,key=lambda t:(t.co-v.co).length_squared))); SM.append((o,'navy')) # moves with the shirt under it
if P.get('bun'): # elder: the tail is cut off and rolled into a bun
    back=max(c[1] for c in co if c[2]>ez-.03); bm=bmesh.new(); bm.from_mesh(hair.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.y>back+.012 or (v.co.z<ez-.075 and v.co.y>.02)],context='VERTS'); bm.to_mesh(hair.data); bm.free(); add(ball(Vector((0,back+.022,ez-.012)),.041,(1.12,.8,1),14,9),'hairb','head')
# ---- hide the body under the clothes
def hidden(i):
    x,y,z=co[i]
    if isarm(i): return armp[i]<cuff-(.12 if cuff<1 else .16) and (z<zw+.05 or collar(x,y,z,FIT not in('sari','salwar'))>1.6)
    lowz=.10 if not SHOE else -1
    if FIT=='sari': return lowz<z<zw-.05 or (zw+.03<z<neck.z+.02 and collar(x,y,z,False)>1.6)
    return (lowz+.05<z<neck.z+.02 and collar(x,y,z,FIT!='salwar')>1.6)
bm=bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table(); hid=[hidden(i) for i in range(len(co))]; bmesh.ops.delete(bm,geom=[f for f in bm.faces if all(hid[v.index] for v in f.verts)],context='FACES'); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bm.to_mesh(body.data); bm.free()
for o,sw in SM: o.data.uv_layers.active or o.data.uv_layers.new(name='UVMap')
PARTS=[(body,'skin',4300,760),(eyes,'eyes',172,60),(brows,'brows',120,40),(lash,'lash',200,0),(hair,'hair',1700,330)]+PARTS+([(shoe,'shoe',520,110)] if shoe else [])
# ---- one picture sheet, 1024 x 1024: x, y, w, h from the top left
R=dict(head=(0,0,352,688),skin=(352,0,320,320),hair=(672,0,352,352),eyes=(352,320,96,96),brows=(448,320,128,64),lash=(448,384,128,64),shoe=(672,352,176,176),A=(352,528,672,496),B=(0,688,352,336),C=(848,352,176,176)); SW=['leather','gold','bindi','dark','hairc','hairb','black','navy','pocket']; HEADUV=(.632,.13,.368,.72) # x, y from the bottom, w, h in the skin picture
for i,s in enumerate(SW): R[s]=(352+i*32,464,32,32)
sheet=np.zeros((1024,1024,4),np.float32); sheet[...,3]=1
def load(path,w,h,crop=None):
    im=bpy.data.images.load(path); W_,H_=im.size
    a=np.empty(W_*H_*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(H_,W_,4)
    if crop: x,y,cw,ch=crop; a=a[int(y*H_):int((y+ch)*H_),int(x*W_):int((x+cw)*W_)]
    H_,W_=a.shape[:2]; f=max(1,int(W_/w)); k=max(1,int(H_/h)); a=a[:H_//k*k,:W_//f*f]; pre=a[...,:3]*a[...,3:]; a=np.concatenate([pre,a[...,3:]],2).reshape(H_//k,k,W_//f,f,4).mean((1,3)); a[...,:3]/=np.maximum(a[...,3:],.004)
    yi=np.clip(((np.arange(h)+.5)/h*a.shape[0]).astype(int),0,a.shape[0]-1); xi=np.clip(((np.arange(w)+.5)/w*a.shape[1]).astype(int),0,a.shape[1]-1); return np.clip(a[yi][:,xi],0,1)
def put(n,a): x,y,w,h=R[n]; sheet[1024-y-h:1024-y,x:x+w,:a.shape[2]]=a # rows run from the bottom
def diffuse(mh):
    for ln in open(mh,errors='ignore'):
        s=ln.split()
        if s and s[0]=='diffuseTexture': return os.path.join(os.path.dirname(mh),' '.join(s[1:]))
sf=sorted(glob.glob(os.path.join(A,'skins',P['skin'],'*.mhmat')))[0]; print('SKIN',sf,open(sf,errors='ignore').read().count('CC0')); sp=diffuse(sf); tone=np.array(P['tone'],np.float32)
for n,c in(('head',HEADUV),('skin',None)): a=load(sp,*R[n][2:],c)[...,:3]; put(n,np.clip(a*tone*1.04,0,1))
def grey(n,f,rs=1):
    a=load(f,*R[n][2:]); l=a[...,:3].mean(2); ok=a[...,3]>.5; mx=np.percentile(l[ok],96) if ok.any() else 1; mn=np.percentile(l[ok],3) if ok.any() else 0; l=.35+.65*np.clip((l-mn)/(mx-mn+1e-4),0,1); a[...,:3]=l[...,None]; m=~ok
    a[m,:3]=np.median(l[ok]) if ok.any() else .5; put(n,a); return a
ha=grey('hair',diffuse(cc0(find(P['hair']+'.mhmat')))); grey('brows',diffuse(cc0(find(P['brow']+'.mhmat')))); grey('lash',diffuse(cc0(find('eyelashes02.mhmat')))); put('eyes',load(diffuse(cc0(find('brown.mhmat'))),96,96)[...,:3])
if shoe: put('shoe',load(diffuse(cc0(find(SHOE+'.mhmat'))),176,176)[...,:3])
for n,c in dict(leather=(.20,.10,.05),gold=(.86,.62,.22),bindi=(.55,.02,.05),dark=(.10,.08,.07),hairc=(.6,.6,.6),hairb=(.62,.62,.62),black=(.045,.042,.045),navy=(.085,.12,.21),pocket=(.60,.71,.82)).items(): put(n,np.full((32,32,3),c,np.float32))
sheet[1024-496:1024-464,352+5*32:352+6*32,:3]*=(.72+.28*np.sin(np.arange(32)*1.6))[:,None,None] # strands on the bun
rng=np.random.default_rng(3)
def cloth(n,kind): # red = shade, green = gold thread, blue = second colour
    x,y,w,h=R[n]; yy,xx=np.mgrid[0:h,0:w]; u=(xx+.5)/w; v=(yy+.5)/h; a=np.zeros((h,w,3),np.float32); a[...,0]=.80*(1+.035*np.sin(xx*2.1)*np.sin(yy*2.1)+rng.normal(0,.014,(h,w))); z=np.zeros((h,w),bool); f=np.zeros((h,w),bool)
    if kind in('sari','pallu'):
        ax,al,rx,ry=(v,u,22,11) if kind=='sari' else (np.minimum(u,1-u)*1.15,v,13,8); gx,gy=al*rx,(v if kind=='sari' else u)*ry*(1 if kind=='sari' else .8); px=((gx+.5*(np.floor(gy)%2))%1-.5)*1.9; py=(gy%1-.5)*1.9; an=np.arctan2(py,px); r=np.hypot(px,py); z|=((r<.30+.12*np.cos(an*6))&(r>.10)|(r<.055))&(ax>.15)
        z|=ax<.014; z|=(ax>.10)&(ax<.112); z|=(ax>.119)&(ax<.125); tri=np.abs((al*64)%1-.5)*2; z|=(ax>.018)&(ax<.018+.034*(1-tri)); dx=((al*32)%1-.5)*2; dy=(ax-.073)/.021; dm=np.abs(dx)*.9+np.abs(dy); z|=(dm<.9)&(dm>.45); f|=ax<.127
        if kind=='pallu': e=np.minimum(1,(v-.90)/.1); z|=(v>.90)&(np.sin(v*520)>.2); f|=v>.90
    if kind=='kameez':
        gx,gy=u*18,v*15; px=((gx+.5*(np.floor(gy)%2))%1-.5)*2; py=(gy%1-.5)*2; r=np.hypot(px,py); f|=(r<.34)&(r>.15); z|=r<.10; z|=(v<.055)&(v>.012)&(np.abs((u*70)%1-.5)*2<.75-np.abs(v-.034)*12); z|=(v<.012)|((v>.058)&(v<.064)); yk=(np.abs(u-.5)<.055)&(v>.70); z|=yk&(np.abs(np.abs(u-.5)-.05)<.004); f|=yk
    if kind=='kurta': pk=(np.abs(u-.5)<.016)&(v>.70); a[pk,0]*=.93; a[(np.abs(np.abs(u-.5)-.016)<.0022)&(v>.70),0]*=.72; a[np.abs(v-.022)<.003,0]*=.80
    if kind=='kurta':
        for q in(.75,.81,.87,.93): z|=np.hypot((u-.5)*w/h,(v-q))<.0062
    if kind in('check','uniform'): pk=(np.abs(u-.5)<.020)&(v>.0); a[pk,0]*=.95; a[(np.abs(np.abs(u-.5)-.020)<.0022),0]*=.76
    if kind in('check','uniform'):
        for q in(.08,.25,.42,.59,.76,.92): f|=np.hypot((u-.5)*w/h,(v-q))<.008
    if kind=='check': f|=(np.abs((u*34)%1-.5)<.07)|(np.abs((v*20)%1-.5)<.06)
    if kind=='stripe': t=np.minimum(u,1-u); f|=(t<.10); z|=(np.abs(t-.12)<.008); f|=(v<.05)|(v>.95)
    if kind=='trouser': a[np.abs(u-.5)<.006,0]*=.9
    a[...,1]=z; a[...,2]=f&~z; put(n,a)
cloth('A',dict(sari='sari',salwar='kameez',kurta='kurta',shirt='check',guard='uniform')[FIT]); cloth('B','pallu' if FIT in('sari','salwar') else 'stripe'); cloth('C','trouser')
im=bpy.data.images.new('sheet',1024,1024,alpha=True); im.alpha_mode='STRAIGHT'; im.pixels.foreach_set(np.clip(sheet,0,1).ravel()); im.filepath_raw=os.path.join(OUT,NAME+'.webp'); im.file_format='WEBP'; im.save(quality=86); print('SHEET',os.path.getsize(im.filepath_raw))
# ---- meshes, close and far
def region(sw,u,v):
    if sw=='skin':
        x,y,w,h=HEADUV; ins=all(x<=a<=x+w and y<=b<=y+h for a,b in zip(u,v)); n='head' if ins else 'skin'
        if ins: u=[(a-x)/w for a in u]; v=[(b-y)/h for b in v]
    else: n=sw
    if sw in SW: u=[.5]*len(u); v=[(.2+.6*(b%1)) if sw=='hairb' else .5 for b in v]
    if n=='A' and min(v)<-.01 : u=[a for a in u]; v=[.20+.12*((b+1.5)) for b in v]; u=[.10+.22*a for a in u] # sleeves use a plain part of the front sheet
    X,Y,w,h=R[n]; e=1.5; return [(X+e+max(0,min(1,a))*(w-2*e))/1024 for a in u],[(Y+e+(1-max(0,min(1,b)))*(h-2*e))/1024 for b in v]
C3=Matrix(((1,0,0),(0,0,1),(0,-1,0))) # Blender to game: y up, facing +z
def count(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
def build(col):
    out={}; ix=[]; pos=[];nor=[];uvs=[];wj=[];ww=[]
    for o,sw,*n in PARTS+[(o,sw,None,None) for o,sw in SM]:
        want=n[col]
        if want==0 or (col==1 and want is None and sw in('gold','dark','pocket','bindi') ): continue
        for m in list(o.modifiers): o.modifiers.remove(m)
        c=count(o)
        if want is None and col==1: want=int(c*.35)
        if want and c>want: m=o.modifiers.new('d','DECIMATE'); m.ratio=want/c; m.use_collapse_triangulate=True
        bpy.context.view_layer.update(); ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=ev.to_mesh(); me.calc_loop_triangles(); names={x.index:x.name for x in o.vertex_groups}; L=me.uv_layers.active; mw=o.matrix_world
        vw=[]
        for v in me.vertices:
            q=sorted(((x.weight,names[x.group]) for x in v.groups if names.get(x.group) in BONES and x.weight>.004),reverse=True)[:4]; q=q or [(1,'spine_03')]; s=sum(a for a,_ in q); vw.append([(a/s,b) for a,b in q])
        tri=0
        for t in me.loop_triangles:
            u=[L.data[l].uv[0] for l in t.loops]; v=[L.data[l].uv[1] for l in t.loops]
            if sw in('hair','brows','lash','eyes','shoe'): u=[a%1 if a%1 or a<=0 else 1 for a in u]; v=[b%1 if b%1 or b<=0 else 1 for b in v]
            u,v=region(sw,u,v); tri+=1
            for l,vi,a,b in zip(t.loops,t.vertices,u,v):
                nn=C3@me.corner_normals[l].vector; key=(o.name,vi,round(a*2048),round(b*2048),round(nn.x*12),round(nn.y*12),round(nn.z*12)); i=out.get(key)
                if i is None: i=out[key]=len(pos); pos.append(C3@me.vertices[vi].co); nor.append(nn); uvs.append((a,b)); wj.append([x[1] for x in vw[vi]]); ww.append([x[0] for x in vw[vi]])
                ix.append(i)
        if col==0: print('PART',o.name,sw,c,'->',tri)
        ev.to_mesh_clear()
    return np.array(pos),np.array(nor),np.array(uvs),wj,ww,np.array(ix)
LOD=[build(0),build(1)]; used=sorted({j for l in LOD for r in l[3] for j in r}); ji={n:i for i,n in enumerate(used)}
# ---- poses
SC=P['tall']/HT; zmin=min(l[0][:,1].min() for l in LOD[:1]); PB=rig.pose.bones; X,Y,Z=Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1)); D=math.radians
for b in PB: b.rotation_mode='QUATERNION'
upd=lambda: bpy.context.view_layer.update()
def pose(rot,off=(0,0,0)):
    for b in PB:
        q=Quaternion(); rq=b.bone.matrix_local.to_quaternion()
        for ax,an in rot.get(b.name,[]): q=rq.inverted()@Quaternion(ax,an)@rq@q
        b.rotation_quaternion=q; b.location=(0,0,0)
    pb=PB['pelvis']; pb.location=pb.bone.matrix_local.to_quaternion().inverted()@Vector(off); upd()
def aim(name,dv,twist=0): upd(); b=PB[name]; dv=dv.normalized(); q=(b.tail-b.head).normalized().rotation_difference(dv); m=b.matrix.copy(); b.matrix=Matrix.Translation(b.head)@(Quaternion(dv,twist)@q).to_matrix().to_4x4()@Matrix.Translation(-b.head)@m; upd()
def reach(s,w,hd,idx,pole=(.8,.15,-.75)): # hand to a point (rest space, moves with the hips), fingers along hd, index finger towards idx
    sg=1 if s=='l' else -1; w=Vector((sg*w[0],w[1],w[2])); hd=Vector((sg*hd[0],hd[1],hd[2])).normalized(); idx=Vector((sg*idx[0],idx[1],idx[2])); S0=B['upperarm_'+s]; l1=(B['lowerarm_'+s]-S0).length; l2=(B['hand_'+s]-B['lowerarm_'+s]).length; v=w-S0; L=min(v.length,(l1+l2)*.995); ca=(l1*l1+L*L-l2*l2)/(2*l1*L); pl=Vector((sg*pole[0],pole[1],pole[2])); u=v.normalized(); p=(pl-u*pl.dot(u)).normalized(); e=S0+u*l1*ca+p*l1*math.sqrt(max(0,1-ca*ca)); aim('upperarm_'+s,e-S0); aim('lowerarm_'+s,w-e); aim('hand_'+s,hd)
    v=PB['index_01_'+s].head-PB['pinky_01_'+s].head; v=(v-hd*v.dot(hd)).normalized(); t=(idx-hd*idx.dot(hd)).normalized(); aim('hand_'+s,hd,math.atan2(hd.dot(v.cross(t)),v.dot(t)))
curl=lambda s,a:{f'{f}_0{n}_{s}':[(Y,(1 if s=='l' else -1)*D(a))] for f in('index','middle','ring','pinky') for n in(1,2,3)}
OFF=np.eye(4); OFF[:3,:3]=np.array(C3)*SC; OFF[1,3]=-zmin*SC; IO=np.linalg.inv(OFF); FR=[]; PO={}; HIP={}
def snap(name):
    upd(); PO.setdefault(name,[len(FR),0]); PO[name][1]+=1; f=[]
    for n in used: b=PB[n]; f.append((OFF@np.array(b.matrix@b.bone.matrix_local.inverted())@IO)[:3].ravel())
    FR.append(f); h=(PB['thigh_l'].head+PB['thigh_r'].head)/2; HIP[name]=[round(float(q),4) for q in (OFF@np.array([*h,1]))[:3]]
stride=1.0 if FIT!='sari' else .62; NW=16; sp=0 if FIT=='sari' else 1
def step(a,still=0):
    r={}
    for s,ph in(('l',0),('r',math.pi)):
        sg=1 if s=='l' else -1; t=0 if still else math.sin(a+ph); kn=0 if still else max(0,math.cos(a+ph))**1.4
        r['thigh_'+s]=[(X,-D(21)*stride*t-D(9)*stride*kn),(Y,sg*D(3.5))]; r['calf_'+s]=[(X,D(4)+D(40)*stride*kn+D(7)*max(0,-t))]; r['foot_'+s]=[(X,-D(8)*t+D(6)*kn)]
        r['upperarm_'+s]=[(Y,sg*D(39 if fem else 41)),(X,D(18)*t)]; r['lowerarm_'+s]=[(Y,sg*D(0)),(X,-D(6)-D(9)*max(0,-t))]; r['hand_'+s]=[(Y,-sg*D(4))]; r.update(curl(s,12))
    if not still: r.update({'pelvis':[(Z,D(5)*math.sin(a)),(Y,D(1.6)*math.cos(a))],'spine_02':[(Z,-D(4)*math.sin(a))],'spine_03':[(Z,-D(4)*math.sin(a))],'head':[(Z,D(3)*math.sin(a))]})
    return r
for k in range(NW): a=k/NW*2*math.pi; pose(step(a),(0,0,-.008-.010*stride*math.cos(2*a))); snap('walk')
pose(step(0,1)); snap('stand'); st=step(0,1); cz=B['spine_03'].z+.075; chest=min(c[1] for c in co if abs(c[0])<.1 and zw<c[2]<neck.z-.08)
pose({**st,**{k:[] for k in curl('l',0)},**{k:[] for k in curl('r',0)},'head':[(X,D(5))]})
for s in 'lr': reach(s,(.021,chest-.095,cz-.03),(0,-.10,1),(0,1,0))
snap('namaste')
def seated(knee,feet):
    r=dict(st)
    for s in 'lr': sg=1 if s=='l' else -1; r['thigh_'+s]=[(X,-D(86)),(Z,sg*D(2 if fem else 6))]; r['calf_'+s]=[(X,D(knee))]; r['foot_'+s]=[(X,D(86-knee))]
    pose(r); dz=(B['foot_l'].z-PB['foot_l'].head.z) if feet else 0; pose(r,(0,0,dz))
hz=zhip
seated(84,1); [reach(s,(.085,-.30,hz+.13),(-.25,-1,-.12),(-1,0,0)) for s in 'lr']; snap('sit')
seated(84,1); [reach(s,(.12,-.32,hz+.27),(-.35,-1,.05),(-1,0,0)) for s in 'lr']; snap('table')
seated(62,0); [reach(s,(.10,-.31,hz+.13),(-.25,-1,-.12),(-1,0,0)) for s in 'lr']; snap('ride')
q=curl('l',34)|curl('r',34); st0=st; st={**st,**q}; seated(62,0); [reach(s,(.165/SC,-.255/SC,hz+.235/SC),(-.45,-.55,.6),(-.5,0,1),(.9,.1,-.6)) for s in 'lr']; snap('drive'); st=st0
pose(st); [reach(s,(.16,-.34,zw+.10),(-.2,-1,-.05),(-1,0,0)) for s in 'lr']; snap('serve')
pose(st); reach('l',(.045,chest-.055,zhip+.10),(-.8,-.1,-.5),(0,-.2,1)); reach('r',(.03,chest-.075,zhip+.115),(-.8,-.1,-.5),(0,-.2,1)); snap('easy')
# cross-legged on the floor with hands on the knees, and holding a small pot forward with both hands
r=dict(st); [r.pop(k+s,None) for k in('thigh_','calf_','foot_') for s in 'lr']; pose(r,(0,0,-(zhip-.115/SC)))
for s in 'lr': sg=1 if s=='l' else -1; aim('thigh_'+s,Vector((sg*.74,-.66,-.10))); aim('calf_'+s,Vector((-sg*.95,-.28,-.10 if s=='l' else .02))); aim('foot_'+s,Vector((-sg*.8,-.45,-.25)))
[reach(s,(.33/SC,-.22/SC,zhip+.045/SC),(.35,-.9,-.22),(-1,0,0)) for s in 'lr']; snap('lotus')
pose(st); [reach(s,(.065,-.40,sh.z-.10),(-.35,-1,.05),(0,.1,1)) for s in 'lr']; snap('pour')
if NAME in('kurta','shirt','salwar'): # yoga: the tree pose, one foot against the other leg, palms together overhead
    q={k:v for k,v in st.items() if k not in('thigh_r','calf_r','foot_r')}; pose({**q,**{k:[] for k in curl('l',0)},**{k:[] for k in curl('r',0)}})
    aim('thigh_r',Vector((-.80,-.42,-.55))); aim('calf_r',Vector((.93,.30,-.42))); aim('foot_r',Vector((.10,-.25,-1)))
    [reach(s,(.022,-.02,ez+.36),(-.02,0,1),(0,1,0),(1,.1,.2)) for s in 'lr']; snap('tree')
if FIT=='guard':
    pose({**st,**{k:[] for k in curl('r',0)}}); reach('r',(.20,-.36,sh.z+.10),(0,-.05,1),(-1,0,0),(.9,.0,-.5)); snap('halt'); pose({**st,**{k:[] for k in curl('r',0)}}); reach('r',(.150,-.115,ez+.005),(-.75,-.12,.45),(0,-1,-.2),(1,.0,-.25)); snap('salute')
# ---- write
buf=[]; meta=dict(name=NAME,joints=len(used),poses=PO,hip=HIP,frames=len(FR),lod=[])
for pos,nor,uvs,wj,ww,ix in LOD:
    p=pos*SC; p[:,1]-=zmin*SC; n=len(p); assert n<65536; j=np.zeros((n,4),np.uint8); w=np.zeros((n,4),np.uint8)
    for i in range(n):
        q=[round(a*255) for a in ww[i]]; q[0]+=255-sum(q)
        for k in range(len(q)): j[i,k]=ji[wj[i][k]]; w[i,k]=q[k]
    N=np.zeros((n,4),np.int8); N[:,:3]=np.clip(np.round(nor*127),-127,127); P4=np.zeros((n,4),np.int16); P4[:,:3]=np.round(p/2.5*32767); meta['lod'].append(dict(v=n,i=len(ix)))
    buf+=[P4.astype('<i2').tobytes(),N.tobytes(),np.round(uvs*65535).astype('<u2').tobytes(),j.tobytes(),w.tobytes(),ix.astype('<u2').tobytes()+(b'\0\0' if len(ix)%2 else b'')]
fr=np.array(FR); assert abs(fr).max()<4,abs(fr).max(); buf.append(np.round(fr/4*32767).astype('<i2').tobytes()); h=json.dumps(meta).encode(); h+=b' '*(-len(h)%4); open(os.path.join(OUT,NAME+'.bin'),'wb').write(len(h).to_bytes(4,'little')+h+b''.join(buf)); print('BIN',os.path.getsize(os.path.join(OUT,NAME+'.bin')),meta['lod'],PO)
