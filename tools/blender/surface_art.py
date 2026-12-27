"""Workshop edition: graphic surface finish for the fictional first-person props.
All decoration is flat paint. It shares the original mesh groups and uses the
same opaque face-colour profile as the mobile CPU renderer, without image maps.
"""
from math import cos, sin, pi
from mathutils import Vector
import parts as p

varnish = p.material('Cinnamon varnish',0xb86135,.06,.34)
amber = p.material('Walnut sapwood',0xe8a05c,.045,.41)
umber = p.material('Walnut heart',0x733b2c,.03,.48)
ferric = p.material('Tempered patina',0x596878,.72,.35)
foil = p.material('Exposed alloy',0xacc0c5,.82,.29)
canvas = p.material('Ballistic canvas',0x52626a,0,.87)
wax = p.material('Waxed stitch',0xc1a37a,.025,.83)
hide = p.material('Saddle leather',0x665348,.025,.78)
rime = p.material('Arctic satin',0xb5d3d3,.48,.36)
lagoon = p.material('Glacial teal',0x367d91,.48,.4)
lilac = p.material('Polar dusk',0x9080bd,.22,.43)

class Swatch:
    """Two paint axes and their outward normal; depth only separates paint layers."""
    def __init__(self,origin,u,v):
        self.o,self.u,self.v=map(Vector,(origin,u,v))
        self.n=self.u.cross(self.v).normalized()
    def poly(self,points,ink,lift=0):
        if len(points)<3: return
        if sum(a*d-c*b for (a,b),(c,d) in zip(points,points[1:]+points[:1]))<0:
            points=points[::-1]
        k=len(p.verts)
        p.verts.extend(tuple(self.o+self.u*x+self.v*y+self.n*lift) for x,y in points)
        p.faces.append(tuple(range(k,k+len(points))))
        p.colors.append(ink)
    def line(self,points,width,ink,lift=0):
        # One continuous silhouette rather than many intersecting cylinders.
        ends=[]
        for i,(x,y) in enumerate(points):
            a=points[max(0,i-1)]; b=points[min(len(points)-1,i+1)]
            dx=b[0]-a[0];dy=b[1]-a[1];d=(dx*dx+dy*dy)**.5 or 1
            w=width*(.28 if i in (0,len(points)-1) else .5)
            ends.append(((x-w*dy/d,y+w*dx/d),(x+w*dy/d,y-w*dx/d)))
        for a,b in zip(ends,ends[1:]): self.poly([a[0],a[1],b[1],b[0]],ink,lift)
    def ellipse(self,x,y,rx,ry,ink,lift=0,n=8):
        self.poly([(x+rx*cos(i*2*pi/n),y+ry*sin(i*2*pi/n)) for i in range(n)],ink,lift)
    def dash(self,x,y,w,h,ink,lift=0):
        self.poly([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],ink,lift)

class FabricLabel(Swatch):
    """Drape the printed label onto the existing cloth, never across finger joints."""
    def __init__(self,origin,axis,normal):
        from mathutils.bvhtree import BVHTree
        n=Vector(normal).normalized()
        tangent=Vector(axis);tangent=(tangent-n*tangent.dot(n)).normalized()
        super().__init__(origin,tangent,n.cross(tangent))
        self.cloth=BVHTree.FromPolygons([Vector(v) for v in p.verts],p.faces)
    def poly(self,points,ink,lift=0):
        if sum(a*d-c*b for (a,b),(c,d) in zip(points,points[1:]+points[:1]))<0: points=points[::-1]
        xyz=[]
        for x,y in points:
            pos=self.o+self.u*x+self.v*y
            hit=self.cloth.ray_cast(pos+self.n*.24,-self.n,.47)[0]
            if hit is None: return
            xyz.append(tuple(hit+self.n*(.003+lift)))
        k=len(p.verts);p.verts.extend(xyz)
        p.faces.append(tuple(range(k,k+len(xyz))));p.colors.append(ink)

def side(s,x,y,z):
    return Swatch((s*x,y,z),(0,s,0),(0,0,1))

def veneer():
    # Long ribbons divert around a knot instead of repeating parallel stripes.
    # The top and both cheeks use the same limited screen-print palette.
    top=Swatch((0,.43,.1112),(0,1,0),(-1,0,0))
    for sw,width,height,kx in [(top,.284,.059,.029)]+[
        (side(s,.07865,.433,-.014),.307,.049,s*.035) for s in (-1,1)]:
        w=width*.5;h=height*.5
        sw.poly([(-w,-h*.72),(-w*.87,-h),(w*.89,-h),(w,-h*.6),(w,h*.62),(w*.91,h),(-w*.87,h),(-w,h*.64)],varnish)
        for j in range(7):
            pos=(j-3)*h*.26
            curve=[]
            for i in range(13):
                x=-w*.97+i*w*1.94/12
                near=max(0,1-abs((x-kx)/(w*.52)))
                dy=(.54 if j>=3 else -.41)*h*near**2*(1-abs(j-3)/5)
                curve.append((x,pos+dy+h*.1*sin(i*.83+j*.62)))
            sw.line(curve,.0023 if j%3 else .0036,umber if j%2 else amber,.00042)
        sw.ellipse(kx,.001,.016,.0035,umber,.00065)
        sw.ellipse(kx+.002,.0012,.007,.0015,amber,.00087,6)

def scar(sw,x,y,w,h,bright):
    sw.poly([(x,y),(x+w*.18,y+h*.62),(x+w,y+h),(x+w*.79,y+h*.12),(x+w*.3,y-h*.2)],bright,.0006)

def metal(name):
    cold=name=='Frost'
    for s in (-1,1):
        # A livery plaque, each side mounted to the existing shell profile.
        sw=side(s,.0748,-.034,-.032) if not cold else side(s,.0783,-.111,-.036)
        base=lagoon if cold else ferric
        sw.poly([(-.050,-.011),(-.040,-.019),(.052,-.019),(.052,.004),(.041,.014),(-.050,.014)],base)
        sw.line([(-.044,-.011),(.038,-.012),(.048,-.008)],.0025,foil,.00038)
        for x in (-.039,.040):
            sw.ellipse(x,0,.0057,.0057,p.ink,.00055,8)
            sw.ellipse(x,0,.0036,.0036,foil,.00072,6)
            sw.line([(x-.002,-.001),(x+.002,.001)],.0015,p.rail,.00105)
        # Fictional foundry marks: an ember or northern star, not functional labels.
        sw.poly([(-.019,-.009),(-.008,.009),(-.005,-.001),(.002,.012),(.012,-.009)],
                rime if cold else p.brass,.0012)
        for i in range(3): sw.dash(.016+i*.004,-.007,.002,.006+i*.002,p.edge,.0012)
        if cold:
            strip=side(s,.0854,.411,.036)
            for i in range(4):
                t=-.145+i*.081
                strip.poly([(t,-.003),(t+.024,.012),(t+.046,.002),(t+.062,.006),
                            (t+.061,.0005),(t+.043,-.003),(t+.024,.005),(t+.008,-.004)],
                           lilac if i%2 else lagoon,.0003)
            roof=Swatch((0,.05,.2746),(0,1,0),(-1,0,0))
            if s==1:
                for i in range(3): scar(roof,-.023+i*.015,-.035,.006,.007,foil)
            ring=side(s,.091,.049,.201)
            ring.poly([(-.022,-.036),(-.015,-.037),(.022,.028),(.017,.035)],lagoon)
            ring.line([(-.017,-.029),(-.003,-.003),(.011,.025)],.0036,rime,.0004)
        else:
            # Graphic bands on the decorative sight hood. No change to its opening.
            ring=side(s,.0519,.178,.124)
            ring.poly([(-.018,-.006),(.014,-.006),(.016,.004),(-.014,.004)],p.brass,.0005)
            for i in range(3): ring.dash(-.010+i*.009,-.004,.003,.006,p.ink,.00093)
        # Chipped corners, ghost of a removed decal, small gouges: grouped
        # and varied, with uninterrupted fields elsewhere.
        for at,y,z,wt,ht in (
            (.0748,-.157,.031,.031,.006),(.0751,-.13,.034,.011,.006),
            (.0747,.149,.029,.021,-.004),(.0748,.158,.031,.008,-.002)):
            sw=side(s,at,y,z)
            scar(sw,0,0,s*wt,ht,foil if wt>.014 else p.edge)

def gloves(section):
    if section=='support':
        # Dorsal badge: a cut leather backing, canvas field and a stitched
        # fox-eye device. Tilted to follow the visible back of the left hand.
        sw=FabricLabel((-.17,.318,-.105),(.36,.89,.23),(-.69,-.12,.74))
        # Small tiles follow the changing slope rather than cutting a flat
        # plate through the curved glove. The dark rim reads at game scale.
        for row in range(4):
            for col in range(7):
                left=-.072+col*.020; low=-.040+row*.020
                wedge=.008 if row in (0,3) and col in (0,6) else 0
                sw.poly([(left+wedge,low),(left+.020-wedge,low),
                         (left+.020,low+.020),(left,low+.020)],hide if row in (0,3) or col in (0,6) else canvas)
        for i in range(6):
            x=-.061+i*.021
            sw.dash(x,-.032,.012,.003,wax,.0018)
            sw.dash(x,.031,.012,.003,wax,.0018)
        for j in range(2):
            x=-.032+j*.031
            sw.poly([(x,-.012),(x+.015,.016),(x+.027,.016),(x+.012,-.012)],wax,.002)
    if section=='wrist':
        sw=Swatch((-.304,.179,-.110),(.65,.70,.38),(-.69,.71,-.10))
        panel=[(-.036,-.020),(.032,-.020),(.039,-.014),(.039,.016),(.029,.023),(-.033,.023),(-.04,.012),(-.04,-.013)]
        sw.poly(panel,p.ink)
        sw.poly([(x*.88,y*.80) for x,y in panel],canvas,.0012)
        for i in range(4):
            sw.line([(-.025+i*.012,-.009),(-.018+i*.012,.001),(-.021+i*.012,.008)],.0033,wax,.002)
    if section=='rear':
        sw=Swatch((.163,-.215,-.11),(.18,-.97,-.17),(.81,.13,.57))
        if sw.n.x<0: sw=Swatch(sw.o,-sw.u,sw.v)
        panel=[(-.033,-.019),(.024,-.020),(.039,-.005),(.037,.013),(.022,.022),(-.028,.018),(-.038,.004)]
        sw.poly(panel,hide)
        sw.poly([(x*.82,y*.76) for x,y in panel],canvas,.0012)
        for i in range(3): sw.dash(-.018+i*.013,-.005,.006,.012,wax,.002)

def remote_gloves(s,wrist):
    # A simpler, readable echo for the remote operator's gloves; no extra draw node.
    sw=Swatch((s*.105,wrist[1],wrist[2]+.082),(1,0,0),(0,1,0))
    panel=[(-.061,-.043),(-.043,-.061),(.036,-.061),(.061,-.039),(.058,.046),(.033,.061),(-.038,.058),(-.061,.033)]
    sw.poly(panel,hide)
    sw.poly([(x*.83,y*.80) for x,y in panel],canvas,.0018)
    sw.poly([(-.033,-.016),(-.005,.023),(.006,.006),(.038,.023),(.018,-.016),(.006,-.008),(-.005,-.001)],wax,.003)
