export function desertHash(x: number, y: number, salt = 0) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
export function desertNoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (desertHash(ix, iy) * (1 - u) + desertHash(ix + 1, iy) * u) * (1 - v)
    + (desertHash(ix, iy + 1) * (1 - u) + desertHash(ix + 1, iy + 1) * u) * v;
}
