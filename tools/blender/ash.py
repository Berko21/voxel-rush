from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from parts import (material, barrel, block, rod, tube, finish, complete, brass, edge, glow,
                   grain, honey, ink, pewter, rail, rubber, steel, suit, wood)


# Painted detail uses small flat facets, including in the software renderer.
birch = material('Sunlit grain',0xf89a49,.08)
oxblood = material('Red lacquer',0x772c19,.1)
nickel = material('Nickel wear',0xb2c1c5,.82,.3)
enamel = material('Bone enamel',0xfad9a1,.12)
blue = material('Oxide',0x263645,.76)
# Broad faceted receiver, stamped cover, latch and reinforcing ribs.
block(0,.018,-.009,.138,.464,.117,rail,.014)
block(0,.006,.025,.147,.445,.048,steel,.007)
block(0,.009,.049,.151,.44,.013,ink)
barrel(-.2,.21,.045,.065,steel,14)
for i,y in enumerate([-.182,-.157,-.019,.006,.108,.13]):
    barrel(y,y+.009,.045,.067,pewter if i%2 else rail,14)
block(0,-.207,.031,.134,.029,.127,rail,.031)
block(0,-.223,.055,.078,.013,.039,ink,.01)
block(0,-.23,.054,.049,.012,.022,pewter,.004)
for i in range(4):
    block((i-1.5)*.01,-.237,.054,.003,.003,.016,rail,0)
block(0,-.244,-.017,.107,.055,.078,rubber,.013)
for s in (-1,1):
    block(s*.069,.017,-.036,.007,.39,.012,ink)
    block(s*.074,.02,.022,.005,.27,.023,ink)
    block(s*.077,.07,.023,.005,.12,.009,brass)
    block(s*.061,-.05,.066,.006,.246,.007,pewter)
    for y in [-.179,-.144,.09,.154,.185]:
        rod((s*.067,y,-.011),(s*.074,y,-.011),.008,pewter)
    rod((s*.044,-.221,.013),(s*.044,-.226,.013),.008,edge)
    for i in range(3):
        rod((s*.073,-.135+i*.022,-.017),(s*.073,-.121+i*.022,.005),.005,suit)
# Cover spine, rear latch, stepped ribs, stamped detents and rubbed highlights.
for x in (-.029,.029):
    rod((x,-.191,.102),(x,.093,.102),.005,pewter,6)
    for y in [-.188,-.14,.004]:
        rod((x,y,.107),(x,y+.016,.107),.0017,nickel,4)
block(0,-.224,.032,.057,.022,.034,rail,.008)
block(0,-.237,.031,.038,.008,.018,edge,.005)
for i in range(3):
    block(0,-.242,.025+i*.006,.028,.002,.002,rail,0)
for s in (-1,1):
    # Safety selector, recessed pins and longitudinal stampings
    block(s*.076,-.002,-.022,.009,.154,.016,blue,0)
    rod((s*.078,-.147,-.019),(s*.082,-.025,.002),.008,pewter,6)
    rod((s*.079,-.147,-.014),(s*.083,-.054,.002),.0015,nickel,4)
    block(s*.082,-.027,.003,.014,.03,.021,edge,.004)
    for y in (-.147,.13):
        rod((s*.073,y,-.019),(s*.085,y,-.019),.013,rail,10)
        rod((s*.085,y,-.019),(s*.087,y,-.019),.009,edge,8)
        rod((s*.087,y-.005,-.022),(s*.087,y+.005,-.016),.0018,ink,4)
    for i in range(5):
        y=-.193+i*.072
        rod((s*.069,y,.05),(s*.068,y+.014+i*.003,.051),.0017,edge,4)
    # Enamel number on a recessed plate. Local reading direction flips on the far side.
    block(s*.064,-.075,.066,.009,.095,.047,blue,.004)
    for y in (-.115,-.035):
        rod((s*.068,y,.066),(s*.071,y,.066),.0034,edge,6)
    for a,b,c,d in [(0,1,0,.4),(0,.4,.53,.4),(.43,1,.43,0),(.73,1,1.28,1),(1.28,1,.92,0)]:
        rod((s*.069,-.075+s*(a-.64)*.047,.05+b*.032),
            (s*.069,-.075+s*(c-.64)*.047,.05+d*.032),.0039,enamel,5)
block(0,-.207,.082,.082,.014,.026,blue,.009)
for i in range(3):
    rod((-.026+i*.019,-.216,.073),(-.017+i*.019,-.216,.089),.004,suit,5)
from surface_art import metal, veneer
metal('Ash')
finish('00 • Receiver plates')
block(-.087,.026,.025,.035,.035,.025,pewter)
block(-.11,.026,.025,.024,.053,.028,rail)
for i in range(5):
    block(-.122,.008+i*.009,.025,.005,.003,.024,edge,0)
finish('08 • Bolt')
# Tangent sight ladder, luminous alignment points.
block(0,.191,.102,.099,.155,.032,rail,.007)
block(0,.183,.122,.066,.12,.011,pewter)
block(0,.174,.128,.018,.103,.003,ink,0)
for i in range(7):
    block(0,.15+i*.012,.13,.026 if i%2 else .045,.003,.002,edge,0)
block(0,.131,.117,.117,.025,.032,ink)
for s in (-1,1):
    block(s*.036,.13,.136,.043,.028,.028,steel,.005)
    rod((s*.031,.112,.137),(s*.031,.116,.137),.006,glow)
    rod((s*.04,.202,.115),(s*.061,.202,.115),.014,pewter)
for s in (-1,1):
    block(s*.052,.176,.12,.008,.038,.026,rail,.003)
    block(s*.034,.109,.14,.013,.006,.009,glow,.002)
    for j in range(4):
        block(s*.052,.164+j*.009,.134,.01,.003,.004,edge,0)
finish('01 • Receiver')

# Split lacquered handguard with dark grooves, vents and bands.
block(0,.43,-.013,.154,.364,.124,wood,.028)
block(0,.437,.071,.124,.315,.078,honey,.028)
for s in (-1,1):
    block(s*.074,.427,.014,.01,.33,.024,honey,.004)
    for j in range(5):
        block(s*.078,.297+j*.062,.03,.008,.042,.018,ink)
    for j in range(3):
        rod((s*.078,.27,-.012-j*.011),(s*.078,.6,-.021-j*.007),.002,grain,5)
    block(s*.056,.429,.085,.009,.276,.009,wood)
for i in range(4):
    x = -.036+i*.019
    tube([(x,.276,.11),(x+.003,.36,.11),(x-.002,.423,.11),(x+.003,.54,.11),(x,.576,.11)],
         [.0003,.0016,.0009,.0014,.0003],wood,4)
for y in [.251,.605]:
    block(0,y,.014,.162,.035,.19,rail,.035)
    block(0,y+.012,.016,.164,.006,.192,pewter,.035)
barrel(.61,.932,.012,.032,rail)
barrel(.6,.716,.084,.028,pewter)
for y in [.632,.652,.672]:
    barrel(y,y+.01,.084,.031,rail)
rod((0,.705,.086),(0,.768,.012),.032,steel)
barrel(.72,.774,.012,.041,steel)
barrel(.807,.859,.012,.044,steel)
barrel(.86,.926,.012,.043,rail)
barrel(.919,.94,.012,.045,pewter)
barrel(.939,.941,.012,.029,ink)
rod((0,.619,-.035),(0,.845,-.035),.007,pewter)
block(0,.833,.077,.036,.05,.119,steel,.006)
block(0,.833,.143,.009,.016,.04,ink)
block(0,.824,.158,.009,.006,.011,suit)
for s in (-1,1):
    tube([(0,.833,.102),(s*.041,.833,.124),(s*.041,.833,.155),(s*.026,.833,.175)],
         [.013,.01,.009,.008],rail,6,axis=(0,1,0))
# Long tapering wood fibres. Alternate width, direction and value to break up the bevel.
for s in (-1,1):
    for j in range(5):
        x=s*.0776
        z=-.041+.009*j
        y=.276+.019*(j%3)
        tube([(x,y,z),(x,y+.063,z+.003),(x,y+.15,z-.001),
              (x,y+.204,z+.002),(x,.583,z-.003)],
             [.0004,.0023,.0018,.0026,.0004],birch if j%2 else oxblood,4)
    for j in range(3):
        tube([(s*.0626,y,.053+j*.008+dz) for y,dz in
              [(.288,0),(.362,.003),(.438,-.001),(.546,.001),(.59,0)]],
              [.0003,.002,.001,.0018,.0003],wood if j%2 else birch,4)
    for y in (.25,.606):
        rod((s*.08,y,.022),(s*.086,y,.022),.01,edge,8)
        rod((s*.086,y,.018),(s*.086,y,.026),.002,ink,4)
    for i in range(3):
        block(s*.042,.87+i*.019,.012,.006,.01,.022,ink,0)
    rod((s*.026,.816,.077),(s*.026,.85,.077),.013,pewter,8)
    rod((s*.026,.815,.077),(s*.026,.81,.077),.007,ink,6)
block(0,.817,.155,.013,.007,.011,glow,.003)
veneer()
finish('02 • Walnut and front sight')

# Curved magazine, longitudinal embossing, guard and grip.
mag = [(0,.126,-.05),(0,.129,-.15),(0,.15,-.25),(0,.193,-.34),(0,.25,-.42)]
tube(mag,[(.057,.099)]*5,rail,10)
for s in [-1,1]:
    for j in [-.045,0,.045]:
        tube([(s*.054,y+j,z) for x,y,z in mag],[.006]*5,steel,6)
tube([(0,.236,-.40),(0,.256,-.43)],[(.065,.112)]*2,ink,10)
# Crimped steel feed collar and identification tape.
tube([(0,.129,-.092),(0,.13,-.111)],[(.062,.103)]*2,steel,10)
tube([(0,.193,-.34),(0,.21,-.366)],[(.063,.105)]*2,suit,10)
tube([(0,.213,-.37),(0,.218,-.377)],[(.063,.105)]*2,edge,10)
for s in (-1,1):
    for i in range(3):
        z=-.14-i*.062
        rod((s*.059,.109,z),(s*.059,.117,z-.014),.0018,pewter,4)
finish('07 • Detachable magazine')
complete('Ash')
