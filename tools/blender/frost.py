from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from parts import (barrel, block, rod, tube, finish, complete, material, edge,
                   glow, ink, pewter, rail, rubber, steel, suit, loft)

ice = material("Glacier ceramic", 0xc0d2db, .34, .34)
blue = material("Petrol anodized", 0x208498, .5, .3)
violet = material('Aurora violet', 0x70519e, .24, .42)
chalk = material('Snow enamel', 0xe2f4ef, .08, .42)
slate = material("Deep navy", 0x223653, .36, .39)

# Inset and raised colour fields follow the visual language of a glacier.
# Coordinates are arbitrary prop space; the part is a solid stage sculpture.
def inlay(s, x, contour, mat, depth=.003):
    rings = [[(s*(x+dx),y,z) for y,z in contour] for dx in (0,depth)]
    if s < 0:
        rings = [ring[::-1] for ring in rings]
    loft(rings,mat)


# Angular split-tail silhouette, lifted at the cheek with a diagonal lower strut.
# The open triangle reads separately from the glove during the inspection turn.
for s in (-1,1):
    inlay(s,.044,[(-.486,.048),(-.437,.075),(-.327,.077),(-.258,.042),
                  (-.258,.006),(-.443,.006),(-.46,-.141),(-.492,-.134)],slate,.025)
    inlay(s,.068,[(-.475,.042),(-.434,.061),(-.327,.064),(-.276,.039),
                  (-.307,.019),(-.455,.022)],ice,.008)
    inlay(s,.075,[(-.44,.043),(-.419,.054),(-.344,.055),(-.322,.044)],blue)
    inlay(s,.05,[(-.469,-.135),(-.449,-.108),(-.304,-.023),(-.27,-.023),
                 (-.305,-.055),(-.446,-.141)],steel,.017)
    inlay(s,.069,[(-.459,-.119),(-.389,-.076),(-.403,-.096),(-.451,-.127)],blue)
block(0,-.483,-.041,.156,.025,.195,rubber,.016)
block(0,-.388,.049,.113,.19,.04,slate,.008)
finish('00 • Split tail')

# Stepped clamshell, matte ceramic panels, contrasting hardware.
block(0,.01,-.023,.139,.425,.093,slate,.014)
block(0,.016,.043,.148,.431,.089,steel,.019)
block(0,.005,.079,.123,.427,.038,ice,.012)
block(0,-.203,.035,.16,.035,.096,rail,.027)
barrel(-.275,-.208,.009,.062,rail)
barrel(-.255,-.241,.009,.066,pewter)
barrel(-.241,-.225,.009,.066,ink)
barrel(-.278,-.275,.009,.04,rubber)
block(0,-.212,.08,.193,.044,.029,ink,.008)
block(0,-.231,.08,.115,.012,.023,pewter,.006)
for j in range(6):
    block((j-2.5)*.014,-.238,.08,.006,.003,.013,rail,0)
for s in [-1,1]:
    block(.071*s,.015,.006,.013,.421,.017,ink)
    block(.074*s,.046,.05,.008,.326,.042,ice,.003)
    block(.079*s,.103,.049,.006,.144,.027,ink)

    block(.071*s,-.108,-.028,.01,.108,.052,steel)
    for i in range(3):
        rod((s*.08,-.096+i*.025,.037),(s*.08,-.08+i*.025,.063),.005,slate,5)
    for y in [-.172,-.062,.18]:
        rod((s*.069,y,-.02),(s*.078,y,-.02),.009,pewter)
        rod((s*.078,y,-.02),(s*.08,y,-.02),.004,ink,6)
    rod((s*.074,-.123,-.028),(s*.085,-.123,-.028),.016,ink)
    rod((s*.085,-.123,-.028),(s*.085,-.156,-.031),.007,blue)
    block(.084*s,-.228,.081,.016,.013,.015,blue)
# Rail and low-profile rear detail.
block(0,.004,.102,.084,.42,.014,ink)
for j in range(16):
    block(0,-.188+j*.026,.114,.105,.017,.014,pewter,.004)
block(0,-.16,.121,.07,.063,.013,rail)
block(0,-.16,.129,.04,.043,.004,steel)
for i in (-1,0,1):
    block(0,-.16+i*.011,.132,.018,.004,.003,ice,0)
# Raised enamel fleet badge, aurora slashes and readable wear at the corners.
for s in (-1,1):
    inlay(s,.08,[(-.139,.012),(-.096,.068),(-.06,.068),(-.102,.012)],blue,.004)
    inlay(s,.084,[(-.119,.017),(-.102,.039),(-.09,.039),(-.108,.017)],glow,.002)
    inlay(s,.08,[(-.087,.012),(-.045,.068),(-.026,.068),(-.068,.012)],violet,.004)
    inlay(s,.076,[(-.169,-.033),(-.134,-.009),(-.115,-.029),(-.145,-.054)],ink,.004)
    inlay(s,.081,[(-.165,-.034),(-.136,-.016),(-.126,-.028),(-.145,-.043)],chalk)
    for k in range(3):
        block(s*.08,-.06+k*.013,-.029,.003,.006,.009,suit,0)
finish('01 • Frost receiver')

# Sliding light tile: a readable cosmetic pulse linked to the arcade animation.
for s in (-1,1):
    block(s*.083,.109,.048,.006,.106,.022,blue,.004)
    block(s*.087,.087,.049,.002,.024,.009,glow,0)
finish('08 • Light shuttle')

# Open reflex sight with a raised hood and a clear centre.
block(0,.05,.13,.161,.189,.041,rail,.011)
block(0,.047,.15,.139,.16,.015,steel,.005)
block(0,-.047,.133,.084,.008,.019,ink)
for s in [-1,1]:
    block(.018*s,-.052,.134,.021,.005,.005,glow,0)
    block(.077*s,.052,.196,.022,.093,.118,slate,.006)
    block(.081*s,.05,.204,.017,.072,.096,ice,.005)
    rod((s*.074,.054,.236),(s*.049,.054,.261),.014,slate)
    block(.077*s,.002,.196,.009,.006,.044,blue)
    rod((s*.08,.047,.155),(s*.106,.047,.155),.026,rail,12)
    rod((s*.106,.047,.155),(s*.11,.047,.155),.02,pewter,10)
    rod((s*.111,.035,.155),(s*.111,.059,.155),.003,ink,5)
block(0,.054,.26,.116,.096,.019,slate,.007)
block(0,.05,.271,.112,.068,.006,ice)
block(0,.047,.275,.045,.026,.004,blue)
for j in range(3):
    block(0,.038+j*.009,.278,.022,.003,.002,glow,0)
finish('02 • Reflex hood')

# Vented handguard, repeating rail catches and short fluted shroud.
block(0,.442,.008,.153,.455,.157,slate,.027)
block(0,.444,.075,.112,.436,.045,steel,.013)
block(0,.437,.099,.074,.453,.019,ink,.006)
for j in range(17):
    block(0,.231+.026*j,.112,.092,.017,.016,steel,.005)
for s in [-1,1]:
    block(s*.074,.442,.024,.014,.405,.051,ice,.006)
    block(s*.073,.439,-.018,.014,.393,.018,blue)
    for i in range(7):
        y = .271+.056*i
        block(s*.081,y,.026,.005,.039,.024,ink)
        block(s*.083,y,.022,.004,.03,.006,steel,0)
        block(s*.077,y,-.04,.005,.032,.012,ink)
    for j in range(3):
        block(s*.081,.556+.024*j,-.018,.005,.009,.016,glow,0)
for y in [.221,.65]:
    block(0,y,.008,.163,.026,.168,steel,.029)
    block(0,y+.009,.008,.165,.006,.171,blue,.029)
barrel(.646,.805,.019,.033,ink)
barrel(.677,.716,.019,.042,pewter)
barrel(.748,.762,.019,.039,blue)
barrel(.78,.936,.019,.053,rail)
barrel(.791,.805,.019,.056,pewter)
barrel(.917,.936,.019,.055,steel)
barrel(.936,.938,.019,.036,ink)
for s in [-1,1]:
    for j in range(3):
        block(.053*s,.824+.033*j,.019,.004,.014,.029,ink,0)
block(0,.62,.121,.087,.066,.023,rail)
for s in [-1,1]:
    block(.027*s,.621,.143,.015,.059,.036,steel)
block(0,.624,.143,.012,.023,.027,glow)
# Layered faceted ice cheeks break up the long, repetitive front silhouette.
for s in (-1,1):
    for j in range(3):
        y=.289+j*.108
        inlay(s,.078,[(y,-.02),(y+.028,.014),(y+.096,.014),
                      (y+.074,-.015),(y+.011,-.03)],ice,.009)
        inlay(s,.088,[(y+.013,-.019),(y+.037,.004),(y+.065,.004),
                      (y+.051,-.009)],blue)
    inlay(s,.076,[(.541,.054),(.567,.083),(.618,.079),(.594,.054)],chalk,.007)
from surface_art import metal
metal('Frost')
finish('03 • Ventilated handguard')

# Squared magwell and gently swept magazine.
block(0,.126,-.087,.15,.184,.116,steel,.011)
block(0,.126,-.137,.158,.199,.025,rail,.007)
for s in [-1,1]:
    block(.076*s,.126,-.087,.006,.151,.061,ice)
    for j in range(3):
        rod((.081*s,.071+.025*j,-.108),(.081*s,.096+.025*j,-.067),.006,blue,5)
finish('03 • Lower shell')
mag = [(0,.126,-.14),(0,.126,-.233),(0,.14,-.326),(0,.165,-.391)]
tube(mag,[(.059,.093)]*4,rail,10)
for s in [-1,1]:
    for j in [-.04,0,.04]:
        tube([(s*.055,y+j,z) for x,y,z in mag],[.005]*4,pewter,5)
tube([(0,.146,-.342),(0,.156,-.369)],[(.063,.098)]*2,blue,10)
tube([(0,.16,-.38),(0,.171,-.404)],[(.068,.103)]*2,rubber,10)
# An oversize enamel chevron and bright heel read in the player's hand.
for s in (-1,1):
    for j in range(2):
        z=-.218-j*.044
        inlay(s,.058,[(.081,z),(.138,z-.029),(.194,z+.002),
                      (.19,z+.013),(.137,z-.009),(.086,z+.016)],ice if j==0 else blue,.006)
    block(s*.064,.144,-.348,.006,.065,.013,glow,0)
finish('07 • Aurora cassette')
complete('Frost')
