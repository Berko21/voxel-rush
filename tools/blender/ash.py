from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from parts import (barrel, block, rod, tube, finish, complete, brass, edge, glow,
                   grain, honey, ink, pewter, rail, rubber, steel, suit, wood)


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
finish('00 • Receiver plates')
block(-.087,.026,.025,.035,.035,.025,pewter)
block(-.11,.026,.025,.024,.053,.028,rail)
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
finish('02 • Walnut and front sight')

# Curved magazine, longitudinal embossing, guard and grip.
mag = [(0,.126,-.05),(0,.129,-.15),(0,.15,-.25),(0,.193,-.34),(0,.25,-.42)]
tube(mag,[(.057,.099)]*5,rail,10)
for s in [-1,1]:
    for j in [-.045,0,.045]:
        tube([(s*.054,y+j,z) for x,y,z in mag],[.006]*5,steel,6)
tube([(0,.236,-.40),(0,.256,-.43)],[(.065,.112)]*2,ink,10)
finish('07 • Detachable magazine')
complete('Ash')
