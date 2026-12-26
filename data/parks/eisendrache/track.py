# Where the tracks run (metres; height of the top of the rails), the hut, the hole in the rock. Used by umland.py, fern.py and zug.py
from plan import curve
import numpy as np
AY_=5.2; AH0,AS=2.95,.040                          # the upper track: straight behind the dragon, y, height at x=-12, slope
FD=(np.cos(np.radians(25)),np.sin(np.radians(25))); FC=(2.25,-5.05); FL=6.; FH=1.2   # the piece in front: direction, middle, length, height
_f=lambda t:(FC[0]+FD[0]*t,FC[1]+FD[1]*t,FH)
LOW=np.vstack([[(-12.9,3.6,2.25),(-10,3.6,2.1),(-5,3.6,1.85),(0,3.6,1.6),(5.6,3.6,1.35)],curve([(5.6,3.6,1.35),(7.4,3.45,1.28),(8.8,2.5,1.22),(9.1,.7,1.2),(8.5,-1.0,1.2),(7.2,-2.35,1.2),_f(3.6)],10),[_f(3),_f(0),_f(-3)],curve([_f(-3.6),(-3.0,-6.9,1.2),(-5.6,-6.9,1.22),(-8.6,-6.2,1.28),(-10.9,-4.4,1.34),(-12.0,-2.0,1.40),(-12.2,.4,1.44)],10),[(-12.2,1.4,1.45)]])
HX0,HX1,HY0,HY1,HH=.6,6.9,9.7,12.9,5.0; GATE=(HX1,11.4,3.95)
UPPER=np.vstack([[(-12.9,AY_,AH0-.9*AS),(-6,AY_,AH0+6*AS),(6.,AY_,AH0+18*AS)],curve([(6.,AY_,AH0+18*AS),(7.6,5.45,3.75),(8.8,6.6,3.84),(9.15,8.4,3.9),(8.7,10.3,3.94),(7.6,11.3,3.95),(6.7,11.4,3.95),(4.8,11.4,3.95)],10)])
