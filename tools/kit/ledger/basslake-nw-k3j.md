# Witness ledger: basslake-nw k3j

Score (v3, labels v2): lines 62% (loose 65%), dash 35/224 (score 9%), extras 282 m2, violations 7.0 m2

## Chosen pieces (station-solved, then refit / refined)

Witnesses: kind and lane topology from the per-station Viterbi over LiDAR kerbs/ridges, paint peaks and the OSM/HPMS prior; raised-median faces from the LiDAR ridge pair (`faces`); widths snapped to the standards grid.

```
n:bass lake road#41088736 [secondary] T 62.0 | A R422 275.6 | T 82.2 rms 0.57 s 42..378 junctions 188
     42-64   R x[-2.60,-1.25] F n1 3.65/3.70 o0.40 | B n2 3.65 o0.40 E mo0.3
     66-188  R x[-1.65,1.25] F n2+L+R 3.65/3.70 o0.60 | B n2 3.65 o0.65 mo0.45 faces[-1.2,0.8]
    190-300  R x[1.60,4.60] F n2 3.80 o0.65 | B n2+L+R 3.65 o3.60 mo0.6 faces[2.2,4] nose1 296
    302-378  P x[3.40,4.30] F n2 3.30 o2.00 | B n2 2.85 o2.75
n:northwest boulevard#116525304 [secondary] T 68.0 | T 266.2 | T 69.1 rms 0.28 s 42..358 junctions 203
     42-52   R x[-5.70,-2.70] F n2 3.60/3.90 o0.30 | B n2 3.40 o3.15 mo0.75 faces[-4.8,-3.3]
     54-140  R x[-5.70,-2.70] F n2+L+R 3.60/3.90 o0.70 | B n2 3.40 o0.65 mo0.75 faces[-4.8,-3.3]
    142-156  R x[-5.55,-2.85] F n1+L+R 3.60/3.90 o0.85 | B n1 3.40 o0.30 mo0.45 faces[-4.8,-3.3]
    158-202  R x[-5.35,-2.75] F n2+L+R 3.60/3.90 o1.30 | B n2 3.40 o1.50 mo0.45 faces[-4.9,-3.2]
    204-306  R x[-1.35,1.50] F n2 3.90 o3.60 | B n2+L+R 3.75/3.80 o0.30 mo0.6 faces[-0.6,0.9]
    308-348  R x[-2.50,1.70] F n2 3.90 o3.60 | B n2+R 3.75/3.80 o2.55 mo0.45 faces[-1.9,1.1]
    350-358  R x[-2.35,1.25] F n2 3.90 o1.05 | B n2 3.75/3.80 o1.70 mo0.3 faces[-1.9,1.1]
```

## Junction pieces

```
slip w:179518457#179518457 J Jn:bass lake road#41088736|n:northwest boulevard#116525304@109,122 n:bass lake road -> n:northwest boulevard A R-64 3.9 | S 15.6 | A R38 42.0 w 5.5 shift -0.15 (n 2, paved 6.70)
slip w:179518460#179518460 J Jn:bass lake road#41088736|n:northwest boulevard#116525304@109,122 n:northwest boulevard -> n:bass lake road A R-38 11.4 | S 19.4 | A R2426 37.4 | S 17.8 | A R55 23.0 | S 17.8 | A R329 12.9 w 4.9 shift 0 (n 0, paved undefined)
slip w:179518466#179518466 J Jn:bass lake road#41088736|n:northwest boulevard#116525304@109,122 n:northwest boulevard -> n:bass lake road A R-32 10.8 | S 18.0 | T 33.8 | S 18.1 | A R61 36.7 | S 18.1 | A R273 10.0 w 5 shift -1.5 (n 1, paved 6.20)
slip w:179518480#179518480 J Jn:bass lake road#41088736|n:northwest boulevard#116525304@109,122 n:bass lake road -> n:northwest boulevard A R1054 24.0 | S 13.1 | A R25 6.5 | S 13.1 | A R48 24.9 w 6 shift -0.15 (n 12, paved 7.20)
```

## Grammar decisions (pieces replaced or re-read)

- 190-300  R x[1.60,4.60] F n2 3.80 o0.65 | B n2+L+R 3.65 o3.60 mo0.6 faces[2.2,4] nose1 296
- n:northwest boulevard#116525304: 42-72 took the separator of 74-114 (jump 8.6 m)
- n:northwest boulevard#116525304: 116-134 took the separator of 74-114 (jump 5.0 m)
- n:northwest boulevard#116525304: 332-358 took the separator of 302-330 (jump 3.3 m)

## Outcome per approach (truth line metres covered: reference | this build)

```
approach/side                   basslake-n             k3j
('J1:E', 'inbound')             2/7             2/7       
('J1:E', 'outbound')           14/38           14/38      
('J1:NE', 'inbound')            0/3             0/3       
('J1:NE', 'outbound')          10/39            6/39      
('J1:NW', 'inbound')           24/35           20/35      
('J1:NW', 'outbound')          78/96           77/96      
('J1:SW', 'inbound')           13/36           13/36      
('J1:SW', 'outbound')         113/134         111/134     
('J2:NE', 'outbound')         127/140         126/140     
('J2:S', 'inbound')             0/17            0/17      
('J2:S', 'outbound')            1/17            2/17      
('J2:SW', 'inbound')           29/39            3/39      
('J2:SW', 'outbound')           2/3             0/3       
('J2:W', 'inbound')            12/22           11/22      
('J2:W', 'outbound')            0/8             1/8       
('J2:centre', '?')              6/15            3/15      
('J3:NW', 'inbound')           78/81           74/81      
('J3:SE', 'inbound')           10/22           14/22      
('J3:SE', 'outbound')           0/18            4/18      
('J3:W', 'inbound')            12/14            0/14      
('J3:W', 'outbound')            0/21           11/21      
('J3:centre', '?')             54/72           46/72      
('J4:NE', 'inbound')            5/9             0/9       
('J4:NE', 'outbound')          96/116          89/116     
('J4:SW', 'inbound')            7/8             7/8       
('J4:SW', 'outbound')           0/3             0/3       
('J4:centre', '?')              7/11            7/11      
('J5:SW', 'inbound')           91/105          91/105     
('J5:centre', '?')              3/11            2/11      
('J6:NW', 'inbound')            0/3             0/3       
('J6:NW', 'outbound')           4/10            4/10      
('J6:SE', 'inbound')           25/67           21/67      
('J6:SE', 'outbound')          75/75           74/75      
('J6:centre', '?')              0/4             0/4       
('J7:SW', 'outbound')           0/2             0/2       
('segment', '?')                0/42            1/42
```

## Largest losses against the reference

```
  21.1 L0206    J2:SW   inbound    5.13   white          solid |  100   12  len 24
  12.2 L0286     J3:W   inbound   34.25   white dashed+dotted+solid |   87    0  len 14
   9.3 L0127    J6:SE   inbound     1.0   white         dashed |   32    0  len 29
   8.8 L0270 J3:centre         ?           white         dashed |   34    0  len 26
   5.6 L0260    J1:SW  outbound   -2.52   white          solid |   99   93  len 94
   5.0 L0140    J1:NE  outbound   -7.06   white         dashed |   29   11  len 28
   4.8 L0231    J4:NE   inbound   26.79   white          solid |   53    0  len 9
   4.5 L0263    J3:NW   inbound    2.98   white   dashed+solid |   68   23  len 10
   4.2 L0209    J1:NW   inbound     7.6   white          solid |   48   20  len 15
   3.1 L0154 J2:centre         ?           white         dashed |   50   24  len 12
```
