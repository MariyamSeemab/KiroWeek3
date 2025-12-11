/**
 * Spatial index types for R-Tree
 */

export interface BoundingBox {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
}

export interface RTreeNode {
  bounds: BoundingBox;
  children: RTreeNode[] | unknown[];
  isLeaf: boolean;
}

export interface SpatialQueryResult {
  densityScore: number;
  meanAltitude: number;
  distance: number; // Distance from query point
}
