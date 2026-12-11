# Witness ledger: nwblvd k3j

Score (v3, labels v2): lines 67% (loose 70%), dash 27/98 (score 17%), extras 95 m2, violations 0.3 m2

## Chosen pieces (station-solved, then refit / refined)

Witnesses: kind and lane topology from the per-station Viterbi over LiDAR kerbs/ridges, paint peaks and the OSM/HPMS prior; raised-median faces from the LiDAR ridge pair (`faces`); widths snapped to the standards grid.

```
n:underwood lane north#5998920 [residential] T 24.0 | A R88 80.4 | T 1.5 rms 0.22 s 0..104 junctions 2
      0-104  N x[-1.55,-1.55] F n1 3.30 o2.95 | B n1 2.95 o0.35
n:rosewood lane north#6022602 [residential] A R5654 64.3 | S 18.0 | A R28 15.8 | S 11.2 | A R-21 23.3 | S 11.2 | A R48 26.4 rms 0.91 s 0..88 junctions 122
      0-88   N x[0.00,0.00] F n1 3.30 o0.60 | B n1 3.30 o0.60 (fallback)
n:43rd avenue north#6043518 [residential] T 43.1 | S 25.5 | A R96 25.9 | T 36.9 | A R-111 43.2 rms 0.09 s 0..126 junctions 74,0
      0-126  N x[0.00,0.00] F n1 3.30 o0.60 | B n1 3.30 o0.60 (fallback)
n:42nd place north#6041812 [tertiary] T 66.0 | A R179 6.1 | A R-96 54.6 | S 22.1 | T 141.2 | T 62.2 rms 0.40 s 40..310 junctions 182
     40-180  N x[0.40,0.40] F n1 3.50 o2.65 | B n1 3.60 o2.65
    182-226  C x[0.55,0.55] F n1 3.70 o3.60 | B n1+L 3.65/3.65 o1.05
    228-256  C x[0.25,0.25] F n2 3.70 o0.85 | B n1+L 3.65/3.65 o0.65
    258-310  C x[-0.05,-0.05] F n2 3.70 o0.85 | B n2 3.65/3.65 o1.00
n:northwest boulevard#897360616 [secondary] T 58.0 | T 199.6 | T 81.9 rms 0.43 s 40..298 junctions 279,109
     40-76   R x[-0.85,1.80] F n2+L 3.40/3.40 o1.65 | B n2 3.80 o0.40 mo0.3 faces[-0.7,1.2]
     78-108  R x[-1.00,1.20] F n2+L 3.40/3.40 o0.95 | B n2 3.80 o2.80 mo0 faces[-0.7,1.2]
    110-130  P x[-3.65,2.65] F n2 3.50 o0.60 | B n2+L+R 3.75/3.15 o0.30
    132-156  R x[-0.40,2.30] F n2 3.50 o0.55 | B n2+L+R 3.75/3.15 o1.05 mo0.6 faces[0.2,1.7]
    158-192  R x[-2.50,1.70] F n2 3.50 o0.65 | B n2+R 3.75/3.15 o0.80 mo0.6 faces[-1.9,1.1]
    194-298  P x[-0.80,1.00] F n2 3.70 o0.45 E | B n2 2.95 o1.45
```

## Junction pieces

```
```

## Grammar decisions (pieces replaced or re-read)

- n:northwest boulevard#897360616: 90-108 took the separator of 40-88 (jump 3.2 m)

## Outcome per approach (truth line metres covered: reference | this build)

```
approach/side                       nwblvd             k3j
('J1:N', 'inbound')            94/102          96/102     
('J1:N', 'outbound')            0/3             0/3       
('J1:centre', '?')             37/41           38/41      
('J2:N', 'inbound')             3/4             0/4       
('J2:NW', 'inbound')            0/1             0/1       
('J2:S', 'inbound')           114/216         161/216     
('J2:S', 'outbound')            9/13            6/13      
('J2:centre', '?')              0/2             0/2       
('segment', '?')              142/270         132/270
```

## Largest losses against the reference

```
  17.0 L0041     J2:S   inbound     1.3   white dashed+dotted+solid |   98   66  len 53
   7.3 L0218  segment         ?           white         dashed |   81    0  len 9
   3.2 L0165  segment         ?           white         dashed |   66   43  len 14
   3.1 L0038     J2:N   inbound    6.86   white         dashed |   78    0  len 4
   3.0 L0056     J2:S  outbound   -2.53   white         dashed |   82   55  len 11
   2.7 L0240  segment         ?           white         dashed |   67    0  len 4
   2.6 L0235  segment         ?           white         dashed |   66    0  len 4
   1.6 L0088     J2:S   inbound    5.59   white         dashed |   78    0  len 2
   0.4 L0186  segment         ?           white         dashed |   36    0  len 1
   0.3 L0187  segment         ?           white         dashed |   63   53  len 3
```
