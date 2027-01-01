// Common cameras and lenses, and how a chosen pair changes the settings. No DOM.
import { SENSORS } from './engine.js';

// name | mount | sensor | megapixels | fastest shutter (mechanical where there is one; 4000:2500:5.6 means 1/2500 until f/5.6) | stabilised body | lowest native ISO if not 100
// A mount of "=" means the lens is built in, and its description follows at the end.
const CAMERA_LIST = {
  Canon: `EOS R5 Mark II|RF|ff|45|8000|1
EOS R5|RF|ff|45|8000|1
EOS R6 Mark III|RF|ff|32.5|8000|1
EOS R6 Mark II|RF|ff|24.2|8000|1
EOS R6|RF|ff|20.1|8000|1
EOS R8 Mark II|RF|ff|24.2|4000|1
EOS R8|RF|ff|24.2|4000|0
EOS R|RF|ff|30.3|8000|0
EOS RP|RF|ff|26.2|4000|0
EOS R7|RF|canon|32.5|8000|1
EOS R10|RF|canon|24.2|4000|0
EOS R50|RF|canon|24.2|4000|0
EOS R50 V|RF|canon|24.2|4000|0
EOS R100|RF|canon|24.1|4000|0
EOS M50, M50 Mark II (Kiss M, Kiss M2)|EF-M|canon|24.1|4000|0
EOS 5D Mark IV|EF|ff|30.4|8000|0
EOS 5D Mark III|EF|ff|22.3|8000|0
EOS 6D Mark II|EF|ff|26.2|4000|0
EOS 6D|EF|ff|20.2|4000|0
EOS 90D|EF|canon|32.5|8000|0
EOS 80D|EF|canon|24.2|8000|0
EOS 70D|EF|canon|20.2|8000|0
EOS 7D Mark II|EF|canon|20.2|8000|0
EOS 850D (Rebel T8i)|EF|canon|24.1|4000|0
EOS 800D (Rebel T7i)|EF|canon|24.2|4000|0
EOS 250D (Rebel SL3, 200D II)|EF|canon|24.1|4000|0
EOS 2000D (Rebel T7, 1500D)|EF|canon|24.1|4000|0`,
  Sony: `a7 V|E|ff|33|8000|1
a7 IV|E|ff|33|8000|1
a7 III|E|ff|24.2|8000|1
a7C II|E|ff|33|4000|1
a7C|E|ff|24.2|4000|1
a7R VI|E|ff|66.8|8000|1
a7R V|E|ff|61|8000|1
a7R IV|E|ff|61|8000|1
a7CR|E|ff|61|4000|1
a7S III|E|ff|12.1|8000|1|80
a1 II|E|ff|50.1|8000|1
a1|E|ff|50.1|8000|1
a9 III|E|ff|24.6|80000|1|250
a6700|E|apsc|26|4000|1
a6600|E|apsc|24.2|4000|1
a6400|E|apsc|24.2|4000|0
a6100|E|apsc|24.2|4000|0
a6000|E|apsc|24.3|4000|0
ZV-E10 II|E|apsc|26|8000|0
ZV-E10|E|apsc|24.2|4000|0
ZV-E1|E|ff|12.1|8000|1|80
RX100 VII|=|one|20.1|2000|0||9-72mm f/2.8-4.5 OSS`,
  Nikon: `Z9|Z|ff|45.7|32000|1|64
Z8|Z|ff|45.7|32000|1|64
Z7 II|Z|ff|45.7|8000|1|64
Z7|Z|ff|45.7|8000|1|64
Z6 III|Z|ff|24.5|8000|1
Z6 II|Z|ff|24.5|8000|1
Z6|Z|ff|24.5|8000|1
Z5 II, Z5 IIc|Z|ff|24.5|8000|1
Z5|Z|ff|24.3|8000|1
Zf|Z|ff|24.5|8000|1
ZR|Z|ff|24.5|16000|1
Zfc|Z|apsc|20.9|4000|0
Z70|Z|apsc|41|4000|1
Z50 II|Z|apsc|20.9|4000|0
Z50|Z|apsc|20.9|4000|0
Z30|Z|apsc|20.9|4000|0
D850|F|ff|45.7|8000|0|64
D780|F|ff|24.5|8000|0
D750|F|ff|24.3|4000|0
D7500|F|apsc|20.9|8000|0
D7200|F|apsc|24.2|8000|0
D500|F|apsc|20.9|8000|0
D5600|F|apsc|24.2|4000|0
D3500|F|apsc|24.2|4000|0`,
  Fujifilm: `X-T6|X|apsc|40.2|8000|1|125
X-T5|X|apsc|40.2|8000|1|125
X-T50|X|apsc|40.2|4000|1|125
X-T4|X|apsc|26.1|8000|1|160
X-T3|X|apsc|26.1|8000|0|160
X-T2|X|apsc|24.3|8000|0|200
X-T30 III|X|apsc|26.1|4000|0|160
X-T30, X-T30 II|X|apsc|26.1|4000|0|160
X-H2|X|apsc|40.2|8000|1|125
X-H2S|X|apsc|26.1|8000|1|160
X-S20|X|apsc|26.1|4000|1|160
X-S10|X|apsc|26.1|4000|1|160
X-E5|X|apsc|40.2|4000|1|125
X-E4|X|apsc|26.1|4000|0|160
X-Pro3|X|apsc|26.1|8000|0|160
X-M5|X|apsc|26.1|4000|0|160
X100VI|=|apsc|40.2|4000|1|125|23mm f/2
X100V|=|apsc|26.1|4000|0|160|23mm f/2
X100F|=|apsc|24.3|4000|0|200|23mm f/2`,
  Panasonic: `Lumix S5 II, S5 IIX|L|ff|24.2|8000|1
Lumix S1 II|L|ff|24.1|8000|1
Lumix S5|L|ff|24.2|8000|1
Lumix S1R II|L|ff|44.3|8000|1|80
Lumix S9|L|ff|24.2|8000|1
Lumix G9 II|MFT|mft|25.2|8000|1
Lumix GH7|MFT|mft|25.2|8000|1
Lumix GH6|MFT|mft|25.2|8000|1`,
  'OM System and Olympus': `OM-1, OM-1 Mark II|MFT|mft|20.4|8000|1|200
OM-3|MFT|mft|20.4|8000|1|200
OM-5, OM-5 Mark II|MFT|mft|20.4|8000|1|200
OM-D E-M10 Mark IV|MFT|mft|20.3|4000|1|200
PEN (2026)|MFT|mft|20.4|4000|1|200
PEN E-P7|MFT|mft|20.3|4000|1|200`,
  Ricoh: `GR IV|=|apsc|25.7|4000:2500:5.6|1||18.3mm f/2.8
GR III|=|apsc|24.2|4000:2500:5.6|1||18.3mm f/2.8
GR IIIx|=|apsc|24.2|4000:2500:5.6|1||26.1mm f/2.8`,
};

// One lens per line under its maker, as "mounts: name". A star marks lenses made for smaller sensors only.
// Focal length, aperture, stabilisation and macro are read from the name, so there is nothing to mistype.
const LENS_LIST = {
  Canon: `RF: RF 24-105mm f/4L IS USM
RF: RF 24-105mm f/4-7.1 IS STM
RF: RF 24-105mm f/2.8L IS USM Z
RF: RF 24-70mm f/2.8L IS USM
RF: RF 28-70mm f/2.8 IS STM
RF: RF 28-70mm f/2L USM
RF: RF 24-50mm f/4.5-6.3 IS STM
RF: RF 24-240mm f/4-6.3 IS USM
RF: RF 14-35mm f/4L IS USM
RF: RF 10-20mm f/4L IS STM
RF: RF 15-35mm f/2.8L IS USM
RF: RF 15-30mm f/4.5-6.3 IS STM
RF: RF 16-28mm f/2.8 IS STM
RF: RF 20-50mm f/4L IS USM PZ
RF: RF 70-200mm f/2.8L IS USM
RF: RF 70-200mm f/2.8L IS USM Z
RF: RF 70-200mm f/4L IS USM
RF: RF 75-300mm f/4-5.6
RF: RF 100-400mm f/5.6-8 IS USM
RF: RF 100-500mm f/4.5-7.1L IS USM
RF: RF 200-800mm f/6.3-9 IS USM
RF: RF 14mm f/1.4L VCM
RF: RF 16mm f/2.8 STM
RF: RF 24mm f/1.8 Macro IS STM
RF: RF 24mm f/1.4L VCM
RF: RF 28mm f/2.8 STM
RF: RF 35mm f/1.8 Macro IS STM
RF: RF 35mm f/1.4L VCM
RF: RF 45mm f/1.2 STM
RF: RF 50mm f/1.8 STM
RF: RF 50mm f/1.4L VCM
RF: RF 50mm f/1.2L USM
RF: RF 85mm f/2 Macro IS STM
RF: RF 85mm f/1.2L USM
RF: RF 85mm f/1.4L VCM
RF: RF 100mm f/2.8L Macro IS USM
RF: RF 135mm f/1.8L IS USM
RF: RF 600mm f/11 IS STM
RF: RF 800mm f/11 IS STM
RF: *RF-S 18-45mm f/4.5-6.3 IS STM
RF: *RF-S 14-30mm f/4-6.3 IS STM PZ
RF: *RF-S 18-150mm f/3.5-6.3 IS STM
RF: *RF-S 55-210mm f/5-7.1 IS STM
RF: *RF-S 10-18mm f/4.5-6.3 IS STM
EF-M: *EF-M 15-45mm f/3.5-6.3 IS STM
EF-M: *EF-M 18-150mm f/3.5-6.3 IS STM
EF-M: *EF-M 55-200mm f/4.5-6.3 IS STM
EF-M: *EF-M 11-22mm f/4-5.6 IS STM
EF-M: *EF-M 22mm f/2 STM
EF-M: *EF-M 32mm f/1.4 STM
EF: EF 24-105mm f/4L IS USM
EF: EF 24-105mm f/4L IS II USM
EF: EF 24-70mm f/2.8L II USM
EF: EF 24-70mm f/4L IS USM
EF: EF 16-35mm f/2.8L III USM
EF: EF 16-35mm f/4L IS USM
EF: EF 17-40mm f/4L USM
EF: EF 70-200mm f/2.8L IS III USM
EF: EF 70-200mm f/2.8L IS II USM
EF: EF 70-200mm f/4L IS II USM
EF: EF 70-300mm f/4-5.6 IS II USM
EF: EF 75-300mm f/4-5.6 III
EF: EF 100-400mm f/4.5-5.6L IS II USM
EF: EF 35mm f/1.4L II USM
EF: EF 40mm f/2.8 STM
EF: EF 50mm f/1.8 STM
EF: EF 50mm f/1.4 USM
EF: EF 85mm f/1.8 USM
EF: EF 85mm f/1.4L IS USM
EF: EF 100mm f/2.8L Macro IS USM
EF: EF 135mm f/2L USM
EF: *EF-S 18-55mm f/3.5-5.6 IS II
EF: *EF-S 18-55mm f/4-5.6 IS STM
EF: *EF-S 18-135mm f/3.5-5.6 IS USM
EF: *EF-S 55-250mm f/4-5.6 IS STM
EF: *EF-S 10-18mm f/4.5-5.6 IS STM
EF: *EF-S 17-55mm f/2.8 IS USM
EF: *EF-S 24mm f/2.8 STM
EF: *EF-S 60mm f/2.8 Macro USM`,
  Sony: `E: FE 24-70mm f/2.8 GM II
E: FE 24-70mm f/2.8 GM
E: FE 24-105mm f/4 G OSS
E: FE 20-70mm f/4 G
E: FE 24-50mm f/2.8 G
E: FE 28-70mm f/2 GM
E: FE 28-70mm f/3.5-5.6 OSS
E: FE 28-60mm f/4-5.6
E: FE 24-240mm f/3.5-6.3 OSS
E: FE 16-35mm f/2.8 GM II
E: FE 16-35mm f/2.8 GM
E: FE PZ 16-35mm f/4 G
E: FE 16-25mm f/2.8 G
E: FE 12-24mm f/4 G
E: FE 12-24mm f/2.8 GM
E: FE 70-200mm f/2.8 GM OSS II
E: FE 70-200mm f/2.8 GM OSS
E: FE 70-200mm f/4 Macro G OSS II
E: FE 70-200mm f/4 G OSS
E: FE 50-150mm f/2 GM
E: FE 70-300mm f/4.5-5.6 G OSS
E: FE 100-400mm f/4.5-5.6 GM OSS
E: FE 200-600mm f/5.6-6.3 G OSS
E: FE 400-800mm f/6.3-8 G OSS
E: FE 14mm f/1.8 GM
E: FE 16mm f/1.8 G
E: FE 20mm f/1.8 G
E: FE 24mm f/1.4 GM
E: FE 24mm f/2.8 G
E: FE 35mm f/1.4 GM
E: FE 35mm f/1.8
E: FE 40mm f/2.5 G
E: FE 50mm f/1.2 GM
E: FE 50mm f/1.4 GM
E: FE 50mm f/1.8
E: FE 50mm f/2.5 G
E: FE 55mm f/1.8 ZA
E: FE 85mm f/1.4 GM II
E: FE 85mm f/1.4 GM
E: FE 85mm f/1.8
E: FE 90mm f/2.8 Macro G OSS
E: FE 100mm f/2.8 Macro GM OSS
E: FE 135mm f/1.8 GM
E: FE 400mm f/4.5 GM OSS
E: *E PZ 16-50mm f/3.5-5.6 OSS
E: *E 16-55mm f/2.8 G
E: *E 18-135mm f/3.5-5.6 OSS
E: *E PZ 18-105mm f/4 G OSS
E: *E 55-210mm f/4.5-6.3 OSS
E: *E 70-350mm f/4.5-6.3 G OSS
E: *E PZ 10-20mm f/4 G
E: *E 11mm f/1.8
E: *E 15mm f/1.4 G
E: *E 35mm f/1.8 OSS
E: *E 50mm f/1.8 OSS`,
  Nikon: `Z: Z 24-120mm f/4 S
Z: Z 24-105mm f/4-7.1
Z: Z 24-70mm f/2.8 S II
Z: Z 24-70mm f/2.8 S
Z: Z 24-70mm f/4 S
Z: Z 28-75mm f/2.8
Z: Z 24-50mm f/4-6.3
Z: Z 24-200mm f/4-6.3 VR
Z: Z 28-400mm f/4-8 VR
Z: Z 14-24mm f/2.8 S
Z: Z 14-30mm f/4 S
Z: Z 17-28mm f/2.8
Z: Z 70-200mm f/2.8 VR S II
Z: Z 70-200mm f/2.8 VR S
Z: Z 70-180mm f/2.8
Z: Z 100-400mm f/4.5-5.6 VR S
Z: Z 180-600mm f/5.6-6.3 VR
Z: Z 20mm f/1.8 S
Z: Z 24mm f/1.8 S
Z: Z 26mm f/2.8
Z: Z 28mm f/2.8
Z: Z 35mm f/1.4
Z: Z 35mm f/1.2 S
Z: Z 35mm f/1.8 S
Z: Z 40mm f/2
Z: Z 50mm f/1.4
Z: Z 50mm f/1.8 S
Z: Z 50mm f/1.2 S
Z: Z MC 50mm f/2.8
Z: Z 85mm f/1.8 S
Z: Z 85mm f/1.2 S
Z: Z MC 105mm f/2.8 VR S
Z: Z 135mm f/1.8 S Plena
Z: Z 400mm f/4.5 VR S
Z: Z 600mm f/6.3 VR S
Z: Z 800mm f/6.3 VR S
Z: *Z DX 16-50mm f/3.5-6.3 VR
Z: *Z DX 16-50mm f/2.8 VR
Z: *Z DX 50-250mm f/4.5-6.3 VR
Z: *Z DX 18-140mm f/3.5-6.3 VR
Z: *Z DX 12-28mm f/3.5-5.6 PZ VR
Z: *Z DX 24mm f/1.7
Z: *Z DX MC 35mm f/1.7
F: AF-S 24-70mm f/2.8E VR
F: AF-S 24-70mm f/2.8G
F: AF-S 24-85mm f/3.5-4.5G VR
F: AF-S 24-120mm f/4G VR
F: AF-S 14-24mm f/2.8G
F: AF-S 16-35mm f/4G VR
F: AF-S 70-200mm f/2.8E FL VR
F: AF-S 70-200mm f/4G VR
F: AF-P 70-300mm f/4.5-5.6E VR
F: AF-S 200-500mm f/5.6E VR
F: AF-S 35mm f/1.8G
F: AF-S 50mm f/1.8G
F: AF-S 50mm f/1.4G
F: AF-S 85mm f/1.8G
F: AF-S Micro 105mm f/2.8G VR
F: *AF-P DX 18-55mm f/3.5-5.6G VR
F: *AF-S DX 18-140mm f/3.5-5.6G VR
F: *AF-S DX 16-80mm f/2.8-4E VR
F: *AF-P DX 70-300mm f/4.5-6.3G VR
F: *AF-P DX 10-20mm f/4.5-5.6G VR
F: *AF-S DX 35mm f/1.8G
F: *AF-S DX Micro 40mm f/2.8G`,
  Fujifilm: `X: *XF 18-55mm f/2.8-4 R LM OIS
X: *XF 16-50mm f/2.8-4.8 R LM WR
X: *XF 16-55mm f/2.8 R LM WR II
X: *XF 16-55mm f/2.8 R LM WR
X: *XF 18-120mm f/4 LM PZ WR
X: *XF 16-80mm f/4 R OIS WR
X: *XC 15-45mm f/3.5-5.6 OIS PZ
X: *XC 13-33mm f/3.5-6.3 OIS
X: *XF 18-135mm f/3.5-5.6 R LM OIS WR
X: *XF 10-24mm f/4 R OIS WR
X: *XF 8-16mm f/2.8 R LM WR
X: *XF 50-140mm f/2.8 R LM OIS WR II
X: *XF 50-140mm f/2.8 R LM OIS WR
X: *XF 55-200mm f/3.5-4.8 R LM OIS
X: *XF 70-300mm f/4-5.6 R LM OIS WR
X: *XC 50-230mm f/4.5-6.7 OIS II
X: *XF 100-400mm f/4.5-5.6 R LM OIS WR
X: *XF 150-600mm f/5.6-8 R LM OIS WR
X: *XF 8mm f/3.5 R WR
X: *XF 14mm f/2.8 R
X: *XF 16mm f/1.4 R WR
X: *XF 16mm f/2.8 R WR
X: *XF 18mm f/1.4 R LM WR
X: *XF 18mm f/2 R
X: *XF 23mm f/1.4 R LM WR
X: *XF 23mm f/2 R WR
X: *XF 23mm f/2.8 R WR
X: *XF 27mm f/2.8 R WR
X: *XF 33mm f/1.4 R LM WR
X: *XF 35mm f/1.4 R
X: *XF 35mm f/2 R WR
X: *XC 35mm f/2
X: *XF 50mm f/2 R WR
X: *XF 50mm f/1 R WR
X: *XF 56mm f/1.2 R WR
X: *XF 90mm f/2 R LM WR
X: *XF 400mm f/4.5 R LM OIS WR
X: *XF 500mm f/5.6 R LM OIS WR
X: *XF 30mm f/2.8 R LM WR Macro
X: *XF 60mm f/2.4 R Macro
X: *XF 80mm f/2.8 R LM OIS WR Macro`,
  Panasonic: `L: Lumix S 20-60mm f/3.5-5.6
L: Lumix S 18-40mm f/4.5-6.3
L: Lumix S 24-105mm f/4 Macro OIS
L: Lumix S 28-200mm f/4-7.1 Macro OIS
L: Lumix S Pro 24-70mm f/2.8
L: Lumix S 24-60mm f/2.8
L: Lumix S 14-28mm f/4-5.6 Macro
L: Lumix S 70-300mm f/4.5-5.6 Macro OIS
L: Lumix S Pro 70-200mm f/4 OIS
L: Lumix S 20mm f/2.5
L: Lumix S 24mm f/1.8
L: Lumix S 35mm f/1.8
L: Lumix S 40mm f/2
L: Lumix S 50mm f/1.8
L: Lumix S 85mm f/1.8
L: Lumix S 100mm f/2.8 Macro
MFT: *Lumix G 12-32mm f/3.5-5.6 OIS
MFT: *Lumix G 12-60mm f/3.5-5.6 OIS
MFT: *Lumix G 14-140mm f/3.5-5.6 OIS
MFT: *Lumix G X 12-35mm f/2.8 OIS
MFT: *Leica DG 12-60mm f/2.8-4 OIS
MFT: *Leica DG 100-400mm f/4-6.3 OIS
MFT: *Lumix G 100-300mm f/4-5.6 OIS
MFT: *Lumix G 20mm f/1.7
MFT: *Lumix G 25mm f/1.7
MFT: *Leica DG 25mm f/1.4
MFT: *Leica DG 15mm f/1.7
MFT: *Leica DG 9mm f/1.7
MFT: *Lumix G 42.5mm f/1.7 OIS
MFT: *Lumix G Macro 30mm f/2.8 OIS`,
  'OM System and Olympus': `MFT: *M.Zuiko 12-40mm f/2.8 PRO
MFT: *M.Zuiko 12-45mm f/4 PRO
MFT: *M.Zuiko 12-100mm f/4 IS PRO
MFT: *M.Zuiko 14-42mm f/3.5-5.6 EZ
MFT: *M.Zuiko 14-150mm f/4-5.6
MFT: *M.Zuiko 8-25mm f/4 PRO
MFT: *M.Zuiko 7-14mm f/2.8 PRO
MFT: *M.Zuiko 9-18mm f/4-5.6
MFT: *M.Zuiko 40-150mm f/2.8 PRO
MFT: *M.Zuiko 50-200mm f/2.8 IS PRO
MFT: *M.Zuiko 40-150mm f/4 PRO
MFT: *M.Zuiko 40-150mm f/4-5.6 R
MFT: *M.Zuiko 75-300mm f/4.8-6.7
MFT: *M.Zuiko 100-400mm f/5-6.3 IS
MFT: *M.Zuiko 300mm f/4 IS PRO
MFT: *M.Zuiko 17mm f/1.8
MFT: *M.Zuiko 25mm f/1.8
MFT: *M.Zuiko 45mm f/1.8
MFT: *M.Zuiko 75mm f/1.8
MFT: *M.Zuiko 60mm f/2.8 Macro
MFT: *M.Zuiko 90mm f/3.5 Macro IS PRO`,
  Sigma: `E,L: 24-70mm f/2.8 DG DN II Art
E,L: 28-70mm f/2.8 DG DN Contemporary
E,L: 20-200mm f/3.5-6.3 DG Contemporary
E,L: 14-24mm f/2.8 DG DN Art
E,L: 16-28mm f/2.8 DG DN Contemporary
E,L: 28-45mm f/1.8 DG DN Art
E,L: 70-200mm f/2.8 DG DN OS Sports
E,L,X: 100-400mm f/5-6.3 DG DN OS Contemporary
E,L: 150-600mm f/5-6.3 DG DN OS Sports
E,L: 14mm f/1.4 DG DN Art
E,L: 24mm f/1.4 DG DN Art
E,L: 35mm f/1.4 DG DN Art
E,L: 50mm f/1.4 DG DN Art
E,L: 85mm f/1.4 DG DN Art
E,L: 105mm f/2.8 DG DN Macro Art
E,L,X,RF: *18-50mm f/2.8 DC DN Contemporary
E,L,X,RF: *10-18mm f/2.8 DC DN Contemporary
E,L,X,RF: *17-40mm f/1.8 DC Art
E,X,RF: *50-120mm f/2.8 DC OS Contemporary
E,L,X,RF: *23mm f/1.4 DC DN Contemporary
E,L,X,RF,Z: *16-300mm f/3.5-6.7 DC OS Contemporary
E,L,X,RF,Z,MFT,EF-M: *16mm f/1.4 DC DN Contemporary
E,L,X,RF,Z,MFT,EF-M: *30mm f/1.4 DC DN Contemporary
E,L,X,RF,Z,MFT,EF-M: *56mm f/1.4 DC DN Contemporary
EF,F: 24-70mm f/2.8 DG OS HSM Art
EF,F: 24-105mm f/4 DG OS HSM Art
EF,F: 150-600mm f/5-6.3 DG OS HSM Contemporary
EF,F,E,L: 35mm f/1.4 DG HSM Art
EF,F,E,L: 50mm f/1.4 DG HSM Art
EF,F,E,L: 85mm f/1.4 DG HSM Art
EF,F: *18-35mm f/1.8 DC HSM Art
EF,F: *17-50mm f/2.8 EX DC OS HSM`,
  Tamron: `E,Z: 28-75mm f/2.8 Di III VXD G2
E: 28-200mm f/2.8-5.6 Di III RXD
E: 25-200mm f/2.8-5.6 Di III VXD G2
E: 28-300mm f/4-7.1 Di III VC VXD
E: 17-28mm f/2.8 Di III RXD
E,Z: 16-30mm f/2.8 Di III VXD G2
E,Z: 20-40mm f/2.8 Di III VXD
E,Z: 35-100mm f/2.8 Di III VXD
E,Z: 35-150mm f/2-2.8 Di III VXD
E,Z: 70-180mm f/2.8 Di III VC VXD G2
E,Z: 50-400mm f/4.5-6.3 Di III VC VXD
E: 50-300mm f/4.5-6.3 Di III VC VXD
E,Z: 70-300mm f/4.5-6.3 Di III RXD
E,Z,X: 150-500mm f/5-6.7 Di III VC VXD
E,Z: 90mm f/2.8 Di III Macro VXD
E,X,RF,Z: *17-70mm f/2.8 Di III-A VC RXD
E,X,RF,Z: *16-50mm f/2.8 A
E,X,RF: *11-20mm f/2.8 Di III-A RXD
E,X,RF,Z: *18-300mm f/3.5-6.3 Di III-A VC VXD
EF,F: SP 24-70mm f/2.8 Di VC USD G2
EF,F: SP 70-200mm f/2.8 Di VC USD G2
EF,F: SP 150-600mm f/5-6.3 Di VC USD G2
EF,F: SP 90mm f/2.8 Di Macro VC USD`,
  Viltrox: `E,Z,L: AF 16mm f/1.8
E,Z,L: AF 20mm f/2.8
E,Z,L: AF 40mm f/2.5
E,Z,L: AF 50mm f/2
E,Z,X: AF 85mm f/1.8
E,Z,X: *AF 25mm f/1.7
E,Z,X: *AF 27mm f/1.2 Pro
E,Z,X: *AF 56mm f/1.7 Air
E,Z,X: *AF 75mm f/1.2 Pro`,
};

export const MOUNTS = { RF: 'Canon RF', EF: 'Canon EF', 'EF-M': 'Canon EF-M', E: 'Sony E', Z: 'Nikon Z', F: 'Nikon F', X: 'Fujifilm X', L: 'L mount', MFT: 'Micro Four Thirds' };
const ADAPTS = { RF: 'EF', 'EF-M': 'EF', Z: 'F' };

export function parseLens(name) {
  const m = name.match(/([\d.]+)(?:-([\d.]+))?mm f\/([\d.]+)(?:-([\d.]+))?/);
  return { min: +m[1], max: +(m[2] || m[1]), wide: +m[3], tele: +(m[4] || m[3]), stab: /\b(IS|VR|OSS|OIS|VC|OS)\b/.test(name), macro: /\b(Macro|Micro|MC)\b/.test(name) };
}
const lines = (o, f) => Object.entries(o).flatMap(([maker, t]) => t.split('\n').map(l => f(maker, l)));
const short = maker => maker.startsWith('OM') ? '' : maker + ' ';

export const LENSES = lines(LENS_LIST, (maker, l) => {
  const [, mounts, star, name] = l.match(/^(\S+): (\*?)(.+)$/);
  return { id: short(maker) + name, name, maker, mounts: mounts.split(','), small: !!star, ...parseLens(name) };
});
export const CAMERAS = lines(CAMERA_LIST, (maker, l) => {
  const [name, mount, sensor, mp, t, ibis, iso, lens] = l.split('|'), [tFast, tOpen, openTo] = t.split(':').map(Number);
  return { id: short(maker) + name, name, maker, mount, sensor, mp: +mp, tFast, tOpen: tOpen || 0, openTo: openTo || 0, ibis: ibis === '1', isoMin: +iso || 100,
    ...(lens && { lens: { id: 'built in', name: `Built-in ${lens}`, maker, built: true, mounts: [], ...parseLens(lens) } }) };
});
const camBy = Object.fromEntries(CAMERAS.map(c => [c.id, c])), lensBy = Object.fromEntries(LENSES.map(l => [l.id, l]));
export const cameraOf = g => camBy[g.cam];
export const lensOf = g => cameraOf(g)?.lens || lensBy[g.lens];

// 1 fits, 2 fits with the maker's adapter, 0 does not. With no camera chosen, every lens is offered.
export function fits(cam, lens) {
  if (!cam) return 1;
  if (cam.lens || (lens.small && cam.sensor === 'ff')) return 0;
  return lens.mounts.includes(cam.mount) ? 1 : lens.mounts.includes(ADAPTS[cam.mount]) ? 2 : 0;
}
// Cautious real-world allowances, well under the makers' laboratory figures.
const stops = (cam, lens) => lens?.stab ? (cam?.ibis ? 4 : 3) : cam?.ibis ? 3 : 0;

export function pickCamera(g, id) {
  const c = camBy[id], out = { ...g, cam: c ? id : '' };
  if (!c) return Object.assign(out, { isoMin: 100, tOpen: 0, openTo: 0 });
  if (c.lens || (lensBy[g.lens] && !fits(c, lensBy[g.lens]))) out.lens = '';
  return Object.assign(out, { sensor: c.sensor, mp: c.mp, tFast: c.tFast, tOpen: c.tOpen, openTo: c.openTo, isoMin: c.isoMin, stab: stops(c, lensOf(out)) });
}
export function pickLens(g, id) {
  const out = { ...g, lens: lensBy[id] ? id : '' }, c = cameraOf(g);
  if (c || lensBy[id]) out.stab = c ? stops(c, lensOf(out)) : 3;
  return out;
}

// Widest aperture at a focal length. Zooms close down gradually between the two marked figures.
export const widestAt = (l, f) => l.min === l.max ? l.wide : l.wide * (l.tele / l.wide) ** (Math.log(Math.min(l.max, Math.max(l.min, f)) / l.min) / Math.log(l.max / l.min));

const cropOf = g => SENSORS[g.sensor].crop;
// Full-frame equivalent focal length the chosen lens can give, closest to the one wanted.
export function fitEq(g, eq) { const l = lensOf(g), c = cropOf(g); return l ? Math.min(l.max * c, Math.max(l.min * c, eq)) : eq; }
// The gear as one scene should see it: the chosen lens sets the widest aperture.
export function gearFor(g, s, eq) { const l = lensOf(g); return l ? { ...g, [s.l]: widestAt(l, eq / cropOf(g)) } : g; }

const squash = t => t.toLowerCase().replace(/α/g, 'a').replace(/\bmk\b/g, 'mark').replace(/\bmark ?([2-6])\b/g, (_, n) => 'mark' + ['ii', 'iii', 'iv', 'v', 'vi'][n - 2]).replace(/[^a-z0-9 ]/g, '');
export function findKit(list, q) { const w = squash(q.replace(/[-.\/]/g, '')).split(/\s+/).filter(Boolean); return list.filter(x => { const t = squash(x.maker + x.id).replace(/ /g, ''); return w.every(k => t.includes(k)); }); }
