/**
 * The part file in the LDraw library for each basic brick that stands for a real part, without ".dat". The box of the
 * part, without its studs, is that of the brick: 20 LDraw units for a cell and 8 for a layer. In the files a brick is
 * mostly longer in x where ours is longer in y, and the origin is elsewhere.
 *
 * The "right" wings of the library have their right angle at the back right, so that they are our left wedges after half
 * a turn. The square wedges are only cut at one corner there.
 */
export const LDRAW_FILES: Readonly<Record<string, string>> = {
  'brick-1x1': '3005', 'brick-1x2': '3004', 'brick-1x3': '3622', 'brick-1x4': '3010', 'brick-1x6': '3009',
  'brick-1x8': '3008', 'brick-2x2': '3003', 'brick-2x3': '3002', 'brick-2x4': '3001', 'brick-2x6': '2456',
  'brick-2x8': '3007',
  'plate-1x1': '3024', 'plate-1x2': '3023b', 'plate-1x3': '3623', 'plate-1x4': '3710', 'plate-1x6': '3666',
  'plate-1x8': '3460', 'plate-2x2': '3022', 'plate-2x3': '3021', 'plate-2x4': '3020', 'plate-2x6': '3795',
  'plate-2x8': '3034', 'plate-4x4': '3031', 'plate-4x6': '3032', 'plate-4x8': '3035', 'plate-6x6': '3958',
  'plate-6x8': '3036', 'plate-8x8': '41539',
  'tile-1x1': '3070b', 'tile-1x2': '3069b', 'tile-1x3': '63864', 'tile-1x4': '2431', 'tile-2x2': '3068b',
  'tile-2x4': '87079',
  'slope-brick-1x2': '3040b', 'slope-brick-2x2': '3039', 'slope-brick-4x2': '3037', 'slope-brick-1x3': '4286',
  'slope-brick-2x3': '3298',
  'slope-brick-down-1x2': '3665a', 'slope-brick-down-2x2': '3660b', 'slope-brick-down-1x3': '4287a',
  'slope-brick-down-2x3': '3747a',
  'round-brick-1x1': '3062b', 'round-brick-2x2': '3941', 'round-brick-4x4': '87081',
  'round-plate-1x1': '6141', 'round-plate-2x2': '4032a', 'round-plate-4x4': '60474',
  'cone-brick-1x1': '4589', 'cone-brick-2x2': '3942c', 'cone-brick-4x4': '3943b',
  'dome-brick-2x2': '30367a', 'dome-brick-4x4': '86500',
  'arch-brick-3x1': '4490', 'arch-brick-4x1': '3659', 'arch-brick-6x1': '3455', 'arch-brick-6x1-high': '3307',
  'wedge-2x2': '26601', 'wedge-4x4': '30503', 'wedge-2x3-left': '43722a', 'wedge-2x3-right': '43723a',
  'wedge-2x4-left': '41769a', 'wedge-2x4-right': '41770a', 'wedge-3x6-left': '54383', 'wedge-3x6-right': '54384',
};
