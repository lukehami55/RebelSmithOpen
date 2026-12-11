# Witness ledger: zachary k3j

Score (v3, labels v2): lines 70% (loose 72%), dash 11/69 (score 6%), extras 169 m2, violations 20.6 m2

## Chosen pieces (station-solved, then refit / refined)

Witnesses: kind and lane topology from the per-station Viterbi over LiDAR kerbs/ridges, paint peaks and the OSM/HPMS prior; raised-median faces from the LiDAR ridge pair (`faces`); widths snapped to the standards grid.

```
n:57th avenue north#6024573 [residential] T 62.0 | A R276 36.4 | T 123.8 rms 0.05 s 40..144 junctions 180
     40-144  N x[1.15,1.15] F n1 3.20 o3.60 | B n1 3.00 o0.30
n:bass lake road#41080288 [secondary] T 60.0 | T 198.1 | T 58.5 rms 0.06 s 40..278 junctions 160
     40-68   R x[-1.35,1.15] F n2+L 3.85 o3.00 | B n2 3.70 o0.55 E mo0.15 faces[-0.9,1.3]
     70-158  R x[-1.50,1.50] F n2+L+R 3.85 o0.30 | B n2 3.70 o0.45 E mo0.6 faces[-0.9,0.9]
    160-278  R x[2.00,4.70] F n2 3.90 o0.75 | B n2+L+R 3.75/3.40 o0.75 mo0.9 faces[2.9,3.8]
      0-114  N x[0.00,0.00] F n1 3.00 o0.30 | B n1 3.00 o0.30 (fallback)
n:zachary lane north#640148893 [tertiary] T 60.0 | A R1156 77.6 | T 28.0 rms 0.17 s 40..164 junctions 165,-1
     40-102  P x[2.95,4.00] F n1 3.05 o0.85 | B n1 3.70 o0.85
    104-148  R x[-0.85,1.05] F n1+R 3.85/3.70 o0.80 | B n1 3.70 o1.10 mo0.3 faces[-0.7,0.6]
    150-164  R x[-1.45,0.95] F n1+L+R 3.85/3.70 o3.45 | B n1 3.70 o3.60 mo0.6 faces[-0.7,0.5]
```

## Junction pieces

```
slip w:772529714#772529714 J Jn:bass lake road#41080288|n:zachary lane north#640148893|w:241873361#241873361@98,94 n:zachary lane north -> n:bass lake road A R39 52.6 w 6.1 shift 0.15 (n 1, paved 8.30)
slip w:772529715#772529715 J Jn:bass lake road#41080288|n:zachary lane north#640148893|w:241873361#241873361@98,94 n:bass lake road -> n:zachary lane north A R42 45.4 w 4.9 shift 0 (n 0, paved undefined)
```

## Grammar decisions (pieces replaced or re-read)

- none

## Outcome per approach (truth line metres covered: reference | this build)

```
approach/side                      zachary             k3j
('J1:NE', 'inbound')            9/15            8/15      
('J1:NE', 'outbound')          90/122          82/122     
('J1:NW', 'inbound')          148/174         150/174     
('J1:S', 'inbound')            70/76           40/76      
('J2:N', 'outbound')            0/3             0/3       
('segment', '?')                3/20            5/20
```

## Largest losses against the reference

```
  30.6 L0300     J1:S   inbound    9.08   white dashed+dotted+solid |   98   53  len 68
   5.4 L0280    J1:NW   inbound   15.24   white  dashed+dotted |   63   31  len 17
   2.9 L0263    J1:NE  outbound  -14.41   white         dashed |   80   31  len 6
   2.7 L0267    J1:NE  outbound   -14.7   white         dashed |   90    0  len 3
   1.4 L0208    J1:NE  outbound   -0.16   white  dashed+dotted |   16    8  len 17
   1.3 L0289    J1:NW   inbound   15.11   white         dashed |   65    0  len 2
   0.8 L0222    J1:NE  outbound   -0.77   white         dashed |   29   22  len 12
   0.8 L0207    J1:NE   inbound    2.86   white  dashed+dotted |  100   81  len 4
   0.7 L0230    J1:NE  outbound   -4.31   white dashed+dotted+solid |   99   98  len 74
   0.7 L0308    J1:NW   inbound   19.97   white         dashed |   38    5  len 2
```
