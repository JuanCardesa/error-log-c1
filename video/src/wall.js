import { rnd } from './lib';

const wrong = [
  'made research', 'rise awareness', 'arrived a conclusion', 'depend of', 'despite of',
  'informations', 'recieve', 'discuss about', 'explain me', 'loose weight',
  'in the other hand', 'accomodation', 'look forward to meet',
];

export const CELL_W = 1700;
export const CELL_H = 330;
export const END_SCALE = 0.165;

/** Every struck phrase on the wall. Its red stroke later becomes one square in Marks. */
export const cells = [];
for (let row = -10; row <= 10; row++) {
  for (let col = -4; col <= 4; col++) {
    const i = cells.length;
    const ring = Math.max(Math.abs(col), Math.ceil(Math.abs(row) / 2.4));
    const phrase = ring <= 1 || rnd(i) < 0.25 ? wrong[0] : wrong[1 + Math.floor(rnd(i + 50) * 12)];
    cells.push({
      i, row, col, ring, phrase,
      x: col * CELL_W + (row % 2 ? CELL_W / 2 : 0),
      y: row * CELL_H,
    });
  }
}
