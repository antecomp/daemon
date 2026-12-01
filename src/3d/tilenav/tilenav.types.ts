/** Tile coordinate key formatted as "x,z" in grid space. */
export type NavCoord = `${number},${number}`

/** List of all supported movement sound-effect categories. */
export const StepSFXNames = ['carpet', 'dirt', 'floor', 'gravel', 'snow', 'tiles', 'water', 'wood'] as const satisfies string[];

/** Surface categories that can be used for movement sound effects. */
export type StepSFXCategory = (typeof StepSFXNames)[number]

/** Bitmask for blocking movement across tile edges. */
export enum NavTileMask {
  /** Blocks movement through the tile's north edge. */
  EDGE_UP = 1,
  /** Blocks movement through the tile's east edge. */
  EDGE_RIGHT = 2,
  /** Blocks movement through the tile's south edge. */
  EDGE_DOWN = 4,
  /** Blocks movement through the tile's west edge. */
  EDGE_LEFT = 8
}

/** Single tile data: height, activity, occupancy, and edge mask. */
export interface NavTile {
  /** Height of the tile. */
  height: number,
  /** Whether the tile is active and available for navigation. */
  active: boolean,
  /** Bitmask of blocked edges using {@link NavTileMask}. */
  edges: number,
  /** Optional surface category for movement sound effects. */
  stepSfx?: StepSFXCategory;
}

/** Cardinal direction *cc ordering* used by nav movement logic. */
export enum Direction {
  /** North, toward decreasing grid Z. */
  NORTH,
  /** West, toward decreasing grid X. */
  WEST,
  /** South, toward increasing grid Z. */
  SOUTH,
  /** East, toward increasing grid X. */
  EAST
}

/** Full navigation map config plus tile lookup by coord. */
export interface NavMap {
  config: {
    /** Vertical camera offset relative to the tile height. */
    playerHeight: number,
    /** Width and depth of each tile. */
    tileSize: number
    /** offset applied to every tile. */
    offset: {
      x: number,
      y: number
      z: number
    }
    /** Coordinate of the initial player tile. */
    spawn: NavCoord
    /** Direction the player faces at the spawn tile. */
    spawnDirection: Direction
  }
  /** Tile data indexed by grid coordinate. Missing coordinates have no tile. */
  tiles: {
    [coord: NavCoord]: NavTile | undefined
  }
}

export type NavPlayerPosition = {
  /** Coordinate of the player's current tile. */
  tile: NavCoord;
  /** Player's current facing direction. */
  facing: number;
  /** Whether to ease or jump to tile */
  warped?: boolean;
};

export type Occupant = {
  /** Coordinate of the tile occupied by this entity. */
  tile: NavCoord;
  /** Optional callback invoked when movement is blocked by this occupant. */
  onBump?: () => void;
};

/** Actions that can be issued to the navigation controller. */
export enum NavAction {
  StepForward,
  StepBack,
  StrafeLeft,
  StrafeRight,
  TurnLeft,
  TurnRight
}

/** Event emitted when navigation causes a move, fail move (block), or turn. */
export type NavEvent =
  /** A successful move between tiles. */
  | { type: 'move'; from: NavCoord; to: NavCoord }
  /** A move that could not be completed. */
  | { type: 'blocked'; from: NavCoord; to: NavCoord; reason: 'terrain' | 'occupied' }
  /** A change in the player's facing direction. */
  | { type: 'turn'; fromFacing: Direction; toFacing: Direction };
