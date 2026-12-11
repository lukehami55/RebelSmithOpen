# Witness ledger: basslake-nw k2m2

Score (v3, labels v2): lines 56% (loose 57%), dash 31/224 (score 6%), extras 240 m2, violations 6.3 m2

## Chosen pieces (station-solved, then refit / refined)

Witnesses: kind and lane topology from the per-station Viterbi over LiDAR kerbs/ridges, paint peaks and the OSM/HPMS prior; raised-median faces from the LiDAR ridge pair (`faces`); widths snapped to the standards grid.

```
n:bass lake road#41088736 [secondary] T 62.0 | A R422 275.6 | T 82.2 rms 0.57 s 42..378 junctions 188
     42-66   R x[-2.45,-1.10] F n1 3.65/3.70 o0.30 | B n2 3.65 o0.35 E mo0.3
     68-188  R x[-1.65,1.25] F n2+L+R 3.65/3.70 o0.60 | B n2 3.65 o0.65 mo0.45 faces[-1.2,0.8]
    190-298  R x[1.60,4.75] F n2 3.70 o0.80 | B n2+L+R 3.65 o3.60 mo0.75 faces[2.2,4]
    300-378  P x[2.80,3.40] F n2 3.70 o2.00 | B n2 3.65 o2.90
n:northwest boulevard#116525304 [secondary] T 68.0 | T 266.2 | T 69.1 rms 0.28 s 42..358 junctions 203
     42-54   R x[-5.55,-2.85] F n2 3.75/3.90 o0.30 | B n2 3.45 o3.15 mo0.6 faces[-4.8,-3.3]
     56-116  R x[-5.55,-2.85] F n2+L 3.75/3.90 o3.60 | B n2 3.45 o0.95 mo0.6 faces[-4.8,-3.3]
    118-142  R x[-5.40,-3.00] F n2+L 3.75/3.90 o1.05 | B n1 3.45 o0.30 mo0.45 faces[-4.8,-3.3]
    144-202  R x[-5.35,-2.75] F n2+L+R 3.75/3.90 o0.70 | B n2 3.45 o1.50 mo0.45 faces[-4.9,-3.2]
    204-306  R x[-1.35,1.50] F n2 3.90 o3.60 | B n2+L+R 3.75/3.80 o0.30 mo0.6 faces[-0.6,0.9]
    308-348  R x[-2.25,1.70] F n2 3.90 o3.60 | B n2+R 3.75/3.80 o2.85 mo0.45 faces[-1.8,1.1]
    350-358  R x[-2.95,1.55] F n2 3.90 o2.75 | B n2 3.75/3.80 o3.60 E mo0.3 faces[-2.8,1.1]
```

## Junction pieces

```
slip w:179518457#179518457 J Jn:bass lake road#41088736|n:northwest boulevard#116525304@109,122 n:bass lake road -> n:northwest boulevard A R-64 3.9 | S 15.6 | A R38 42.0 w 5.5 shift -0.15 (n 2, paved 6.70)
slip w:179518460#179518460 J Jn:bass lake road#41088736|n:northwest boulevard#116525304@109,122 n:northwest boulevard -> n:bass lake road A R-38 11.4 | S 19.4 | A R2426 37.4 | S 17.8 | A R55 23.0 | S 17.8 | A R329 12.9 w 4.9 shift 0 (n 0, paved undefined)
slip w:179518466#179518466 J Jn:bass lake road#41088736|n:northwest boulevard#116525304@109,122 n:northwest boulevard -> n:bass lake road A R-32 10.8 | S 18.0 | T 33.8 | S 18.1 | A R61 36.7 | S 18.1 | A R273 10.0 w 5 shift -1.5 (n 1, paved 6.20)
slip w:179518480#179518480 J Jn:bass lake road#41088736|n:northwest boulevard#116525304@109,122 n:bass lake road -> n:northwest boulevard A R1054 24.0 | S 13.1 | A R25 6.5 | S 13.1 | A R48 24.9 w 6 shift -0.15 (n 12, paved 7.20)
```

## Grammar decisions (pieces replaced or re-read)

- n:northwest boulevard#116525304: 42-72 took the separator of 74-116 (jump 8.7 m)
- n:northwest boulevard#116525304: 118-134 took the separator of 74-116 (jump 5.1 m)

## Outcome per approach (truth line metres covered: reference | this build)

```
approach/side                   basslake-n            k2m2
('J1:E', 'inbound')             2/7             2/7       
('J1:E', 'outbound')           14/38            2/38      
('J1:NE', 'inbound')            0/3             0/3       
('J1:NE', 'outbound')          10/39            4/39      
('J1:NW', 'inbound')           24/35           20/35      
('J1:NW', 'outbound')          78/96           76/96      
('J1:SW', 'inbound')           13/36           13/36      
('J1:SW', 'outbound')         113/134         101/134     
('J2:NE', 'outbound')         127/140         126/140     
('J2:S', 'inbound')             0/17            3/17      
('J2:S', 'outbound')            1/17            2/17      
('J2:SW', 'inbound')           29/39            0/39      
('J2:SW', 'outbound')           2/3             0/3       
('J2:W', 'inbound')            12/22            0/22      
('J2:W', 'outbound')            0/8             0/8       
('J2:centre', '?')              6/15            0/15      
('J3:NW', 'inbound')           78/81           74/81      
('J3:SE', 'inbound')           10/22           14/22      
('J3:SE', 'outbound')           0/18            4/18      
('J3:W', 'inbound')            12/14            0/14      
('J3:W', 'outbound')            0/21            7/21      
('J3:centre', '?')             54/72           50/72      
('J4:NE', 'inbound')            5/9             0/9       
('J4:NE', 'outbound')          96/116          89/116     
('J4:SW', 'inbound')            7/8             7/8       
('J4:SW', 'outbound')           0/3             0/3       
('J4:centre', '?')              7/11            8/11      
('J5:SW', 'inbound')           91/105          38/105     
('J5:centre', '?')              3/11            2/11      
('J6:NW', 'inbound')            0/3             0/3       
('J6:NW', 'outbound')           4/10            2/10      
('J6:SE', 'inbound')           25/67           29/67      
('J6:SE', 'outbound')          75/75           74/75      
('J6:centre', '?')              0/4             0/4       
('J7:SW', 'outbound')           0/2             0/2       
('segment', '?')                0/42            3/42
```

## Largest losses against the reference

```
  52.2 L0129    J5:SW   inbound    3.05   white   dashed+solid |   98   40  len 90
  24.0 L0206    J2:SW   inbound    5.13   white          solid |  100    0  len 24
  12.2 L0286     J3:W   inbound   34.25   white dashed+dotted+solid |   87    0  len 14
   6.9 L0191     J2:W   inbound    7.67   white  dashed+dotted |  100    2  len 7
   6.0 L0154 J2:centre         ?           white         dashed |   50    0  len 12
   5.6 L0260    J1:SW  outbound   -2.52   white          solid |   99   93  len 94
   5.6 L0276     J1:E  outbound  -17.66   white          solid |   70    0  len 8
   4.8 L0231    J4:NE   inbound   26.79   white          solid |   53    0  len 9
   4.5 L0140    J1:NE  outbound   -7.06   white         dashed |   29   13  len 28
   4.4 L0263    J3:NW   inbound    2.98   white   dashed+solid |   68   24  len 10
```
