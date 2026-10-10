import type { Product } from "./demo-data";

/** Warehouse stock is always authoritative in pieces. Packaging is conversion metadata only. */
export const piecesPerSalesUnit = (product: Product) => {
  if (product.unit === "Each") return 1;
  if (product.unit === "Pallet") return product.packaging.piecesPerPallet;
  return product.packaging.piecesPerBox;
};

export const salesUnitsToPieces = (product: Product, units: number) =>
  Math.round(units * piecesPerSalesUnit(product));

export const piecesToSalesUnits = (product: Product, pieces: number) =>
  pieces / piecesPerSalesUnit(product);

export const formatPieces = (pieces: number) => `${pieces.toLocaleString()} pcs`;

export const packagingSummary = (product: Product, pieces: number) => {
  const boxes = pieces / Math.max(1, product.packaging.piecesPerBox);
  const pallets = pieces / Math.max(1, product.packaging.piecesPerPallet);
  if (pallets >= 1 && Number.isInteger(pallets)) return `${formatPieces(pieces)} · ${pallets} pallet${pallets === 1 ? "" : "s"}`;
  if (boxes >= 1 && Number.isInteger(boxes)) return `${formatPieces(pieces)} · ${boxes} ${product.unit.toLowerCase()}${boxes === 1 ? "" : "s"}`;
  return formatPieces(pieces);
};
