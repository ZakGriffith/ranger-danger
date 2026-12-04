export type RuinKind = 'gatehouse' | 'watchtower' | 'hall' | 'wall';
export type RuinSite = { kind: RuinKind; x: number; y: number; plan: readonly string[] };
export const DEEPWOOD_SECTOR_SIZE = 48;
const GATE: RuinSite = { kind: 'gatehouse', x: -8, y: -6, plan: [
  '  ###       ###  ', ' #####     ##### ', ' #####     ##### ', '  ###       ###  ',
] };
const HALL: RuinSite = { kind: 'hall', x: -14, y: -1, plan: [
  ' ###### ', ' ##....#', ' #.....#', ' #......', ' .......', ' .##..  ',
] };
const TOWER: RuinSite = { kind: 'watchtower', x: 8, y: 1, plan: [
  '  ###  ', ' ##.## ', ' #...# ', ' #.... ', '  ...  ', '   ..  ',
] };
const WEST_WALL: RuinSite = { kind: 'wall', x: -10, y: 8, plan: [' .##### ', ' ##.... ', '  ....  '] };
const EAST_WALL: RuinSite = { kind: 'wall', x: 6, y: 10, plan: [' .##### ', ' ##.... ', '  ....  '] };
export const DEEPWOOD_SITES: readonly RuinSite[] = [GATE, HALL, TOWER, WEST_WALL, EAST_WALL];
const OUTER_SITES: readonly RuinSite[] = [HALL, TOWER, WEST_WALL, EAST_WALL];

export function deepwoodSites(sx: number, sy: number): readonly RuinSite[] {
  return sx === 0 && sy === 0 ? DEEPWOOD_SITES : OUTER_SITES;
}

export function deepwoodSector(x: number, y: number) {
  const sx = Math.floor((x + 24) / DEEPWOOD_SECTOR_SIZE);
  const sy = Math.floor((y + 24) / DEEPWOOD_SECTOR_SIZE);
  return { sx, sy, x: sx * DEEPWOOD_SECTOR_SIZE, y: sy * DEEPWOOD_SECTOR_SIZE };
}

export function deepwoodRoadCenter(y: number): number {
  return Math.sin(y / 430) * 35 + Math.sin(y / 180) * 12;
}

export function deepwoodCrossroadCenter(x: number): number {
  return 105 + Math.sin(x / 265) * 36;
}

export function deepwoodRoadDistance(x: number, y: number): number {
  return Math.min(Math.abs(x - deepwoodRoadCenter(y)) - 112, Math.abs(y - deepwoodCrossroadCenter(x)) - 63);
}

export function deepwoodTile(x: number, y: number): 'forest' | 'floor' | 'wall' {
  const sector = deepwoodSector(x, y);
  const lx = x - sector.x, ly = y - sector.y;
  for (const site of deepwoodSites(sector.sx, sector.sy)) {
    const tile = site.plan[ly - site.y]?.[lx - site.x];
    if (tile === '#') return 'wall';
    if (tile === '.') return 'floor';
    // Keep tree crowns clear of the raised masonry and its narrow side passages.
    if (lx >= site.x - 1 && lx <= site.x + site.plan[0].length
      && ly >= site.y - 2 && ly <= site.y + site.plan.length) return 'floor';
  }
  if (deepwoodRoadDistance((x + .5) * 32, (y + .5) * 32) < 40) return 'floor';
  return 'forest';
}
