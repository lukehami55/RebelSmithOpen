# Witness ledger: nwblvd k2m2

Score (v3, labels v2): lines 64% (loose 74%), dash 25/98 (score 9%), extras 165 m2, violations 5.7 m2

## Chosen pieces (station-solved, then refit / refined)

Witnesses: kind and lane topology from the per-station Viterbi over LiDAR kerbs/ridges, paint peaks and the OSM/HPMS prior; raised-median faces from the LiDAR ridge pair (`faces`); widths snapped to the standards grid.

```
n:underwood lane north#5998920 [residential] T 24.0 | A R88 80.4 | T 1.5 rms 0.22 s 0..104 junctions 2
      0-104  N x[-1.55,-1.55] F n1 3.30 o2.95 | B n1 2.95 o0.35
n:42nd place north#6041812 [tertiary] T 66.0 | A R179 6.1 | A R-96 54.6 | S 22.1 | T 141.2 | T 62.2 rms 0.40 s 40..310 junctions 182
     40-180  N x[0.40,0.40] F n1 3.50 o2.65 | B n1 3.60 o2.65
    182-278  C x[4.00,4.00] F n1 3.55 o0.85 | B n1+L+R 3.70 o0.85
    280-310  C x[0.25,0.25] F n2 3.55 o0.55 | B n2 3.70 o1.30
n:northwest boulevard#897360616 [secondary] T 58.0 | T 199.6 | T 81.9 rms 0.43 s 40..298 junctions 279,109
     40-76   R x[-0.85,1.80] F n2+L 3.40/3.40 o1.65 | B n2 3.80 o0.40 mo0.3 faces[-0.7,1.2]
     78-108  R x[-1.00,1.20] F n2+L 3.40/3.40 o0.95 | B n2 3.80 o2.80 mo0 faces[-0.7,1.2]
    110-130  P x[-3.50,2.80] F n2 3.65 o0.30 | B n2+L+R 3.10/3.40 o0.30
    132-174  R x[-0.40,2.00] F n2 3.65 o0.40 | B n2+L+R 3.10/3.40 o1.35 mo0.45 faces[0.2,1.7]
    176-188  R x[-2.50,1.40] F n2 3.65 o0.50 E | B n2+R 3.10/3.40 o1.10 mo0.45 faces[-1.9,1.1]
    190-298  P x[-0.65,1.00] F n2 3.65 o0.60 E | B n2 3.10/3.40 o1.45
```

## Junction pieces

```
```

## Grammar decisions (pieces replaced or re-read)

- n:northwest boulevard#897360616: 90-108 took the separator of 40-88 (jump 3.2 m)

## Outcome per approach (truth line metres covered: reference | this build)

```
approach/side                       nwblvd            k2m2
('J1:N', 'inbound')            94/102          38/102     
('J1:N', 'outbound')            0/3             0/3       
('J1:centre', '?')             37/41           41/41      
('J2:N', 'inbound')             3/4             0/4       
('J2:NW', 'inbound')            0/1             0/1       
('J2:S', 'inbound')           114/216         198/216     
('J2:S', 'outbound')            9/13            6/13      
('J2:centre', '?')              0/2             0/2       
('segment', '?')              142/270         133/270
```

## Largest losses against the reference

```
  57.7 L0096     J1:N   inbound   15.26   white          solid |   99   26  len 79
  10.1 L0169  segment         ?           white dashed+dotted+solid |   95   80  len 67
   7.3 L0218  segment         ?           white         dashed |   81    0  len 9
   3.1 L0038     J2:N   inbound    6.86   white         dashed |   78    0  len 4
   3.0 L0056     J2:S  outbound   -2.53   white         dashed |   82   55  len 11
   2.7 L0240  segment         ?           white         dashed |   67    0  len 4
   2.6 L0041     J2:S   inbound     1.3   white dashed+dotted+solid |   98   93  len 53
   2.6 L0235  segment         ?           white         dashed |   66    0  len 4
   0.4 L0186  segment         ?           white         dashed |   36    0  len 1
   0.2 L0201  segment         ?           white  dashed+dotted |   44   36  len 2
```
